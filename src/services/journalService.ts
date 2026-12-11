import { supabase } from '../lib/supabaseClient'
import { isAuthenticated, getCurrentUserId } from './authService'
import {
  type JournalEntry,
  DEMO_STORAGE_KEYS,
  JOURNAL_TITLE_MAX_LENGTH,
  JOURNAL_CONTENT_MAX_LENGTH,
} from '../types'

// --- Demo Mode ---

function loadDemoEntries(): JournalEntry[] {
  const raw = localStorage.getItem(DEMO_STORAGE_KEYS.JOURNAL_ENTRIES)
  return raw ? JSON.parse(raw) : []
}

function saveDemoEntries(entries: JournalEntry[]): void {
  localStorage.setItem(DEMO_STORAGE_KEYS.JOURNAL_ENTRIES, JSON.stringify(entries))
}

// --- Supabase ---

function rowToEntry(row: Record<string, unknown>): JournalEntry {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    entryDate: row.entry_date as string,
    title: (row.title as string | null) ?? null,
    content: row.content as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }
}

async function loadAuthEntries(userId: string): Promise<JournalEntry[]> {
  const { data, error } = await supabase
    .from('journal_entries')
    .select('*')
    .eq('user_id', userId)
    .order('entry_date', { ascending: false })
    .order('created_at', { ascending: false })

  if (error || !data) return []
  return data.map(rowToEntry)
}

// --- Public API ---

/** Newest entry date first; entries on the same date are newest-created first. */
export async function getEntries(): Promise<JournalEntry[]> {
  if (await isAuthenticated()) {
    const userId = await getCurrentUserId()
    if (!userId) return []
    return loadAuthEntries(userId)
  }
  return loadDemoEntries().sort(
    (a, b) => b.entryDate.localeCompare(a.entryDate) || b.createdAt.localeCompare(a.createdAt),
  )
}

/**
 * Entry date is a date-only string (YYYY-MM-DD). Title is optional and
 * stored as null when blank. Returns null if the input breaks a limit or
 * the save fails.
 */
export async function createEntry(entryDate: string, title: string, content: string): Promise<JournalEntry | null> {
  const titleValue = normalizeTitle(title)
  const text = content.trim()
  if (!isValid(entryDate, titleValue, text)) return null

  if (await isAuthenticated()) {
    const userId = await getCurrentUserId()
    if (!userId) return null

    const { data, error } = await supabase
      .from('journal_entries')
      .insert({ user_id: userId, entry_date: entryDate, title: titleValue, content: text })
      .select()
      .single()

    if (error || !data) return null
    return rowToEntry(data)
  }

  // Demo entries carry their own created timestamp, like the database column
  const timestamp = new Date().toISOString()
  const newEntry: JournalEntry = {
    id: crypto.randomUUID(),
    userId: 'demo',
    entryDate,
    title: titleValue,
    content: text,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
  saveDemoEntries([...loadDemoEntries(), newEntry])
  return newEntry
}

/** created_at never changes on edit, so the dashboard indicator stays put. */
export async function updateEntry(
  id: string,
  entryDate: string,
  title: string,
  content: string,
): Promise<JournalEntry | null> {
  const titleValue = normalizeTitle(title)
  const text = content.trim()
  if (!isValid(entryDate, titleValue, text)) return null

  if (await isAuthenticated()) {
    // updated_at is set by the database trigger
    const { data, error } = await supabase
      .from('journal_entries')
      .update({ entry_date: entryDate, title: titleValue, content: text })
      .eq('id', id)
      .select()
      .single()

    if (error || !data) return null
    return rowToEntry(data)
  }

  const entries = loadDemoEntries()
  const idx = entries.findIndex(e => e.id === id)
  if (idx === -1) return null
  const updated = {
    ...entries[idx],
    entryDate,
    title: titleValue,
    content: text,
    updatedAt: new Date().toISOString(),
  }
  entries[idx] = updated
  saveDemoEntries(entries)
  return updated
}

export async function deleteEntry(id: string): Promise<boolean> {
  if (await isAuthenticated()) {
    const { error } = await supabase.from('journal_entries').delete().eq('id', id)
    return !error
  }

  saveDemoEntries(loadDemoEntries().filter(e => e.id !== id))
  return true
}

function normalizeTitle(title: string): string | null {
  const trimmed = title.trim()
  return trimmed === '' ? null : trimmed
}

function isValid(entryDate: string, title: string | null, content: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entryDate)) return false
  if (title !== null && title.length > JOURNAL_TITLE_MAX_LENGTH) return false
  return content.length > 0 && content.length <= JOURNAL_CONTENT_MAX_LENGTH
}
