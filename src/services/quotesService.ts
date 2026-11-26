import { supabase } from '../lib/supabaseClient'
import { isAuthenticated, getCurrentUserId } from './authService'
import { type FavoriteQuote, DEMO_STORAGE_KEYS } from '../types'

export const MAX_QUOTES = 100
export const MAX_DEMO_QUOTES = 20
export const MAX_QUOTE_LENGTH = 500
export const MAX_AUTHOR_LENGTH = 100

// --- Demo Mode ---

function loadDemoQuotes(): FavoriteQuote[] {
  const raw = localStorage.getItem(DEMO_STORAGE_KEYS.FAVORITE_QUOTES)
  return raw ? JSON.parse(raw) : []
}

function saveDemoQuotes(quotes: FavoriteQuote[]): void {
  localStorage.setItem(DEMO_STORAGE_KEYS.FAVORITE_QUOTES, JSON.stringify(quotes))
}

// --- Supabase ---

function rowToQuote(row: Record<string, unknown>): FavoriteQuote {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    quoteText: row.quote_text as string,
    author: (row.author as string | null) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  }
}

async function loadAuthQuotes(userId: string): Promise<FavoriteQuote[]> {
  const { data, error } = await supabase
    .from('favorite_quotes')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error || !data) return []
  return data.map(rowToQuote)
}

// --- Public API ---

/** Quote limit for the current mode: 100 when signed in, 20 in demo mode. */
export async function getQuoteLimit(): Promise<number> {
  return (await isAuthenticated()) ? MAX_QUOTES : MAX_DEMO_QUOTES
}

/** Newest first. */
export async function getQuotes(): Promise<FavoriteQuote[]> {
  if (await isAuthenticated()) {
    const userId = await getCurrentUserId()
    if (!userId) return []
    return loadAuthQuotes(userId)
  }
  return loadDemoQuotes().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function createQuote(quoteText: string, author: string): Promise<FavoriteQuote | null> {
  const text = quoteText.trim()
  const authorValue = normalizeAuthor(author)

  if (await isAuthenticated()) {
    const userId = await getCurrentUserId()
    if (!userId) return null

    const { data, error } = await supabase
      .from('favorite_quotes')
      .insert({ user_id: userId, quote_text: text, author: authorValue })
      .select()
      .single()

    if (error || !data) return null
    return rowToQuote(data)
  }

  const quotes = loadDemoQuotes()
  if (quotes.length >= MAX_DEMO_QUOTES) return null

  const timestamp = new Date().toISOString()
  const newQuote: FavoriteQuote = {
    id: crypto.randomUUID(),
    userId: 'demo',
    quoteText: text,
    author: authorValue,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
  saveDemoQuotes([...quotes, newQuote])
  return newQuote
}

export async function updateQuote(id: string, quoteText: string, author: string): Promise<FavoriteQuote | null> {
  const text = quoteText.trim()
  const authorValue = normalizeAuthor(author)

  if (await isAuthenticated()) {
    // updated_at is set by the database trigger
    const { data, error } = await supabase
      .from('favorite_quotes')
      .update({ quote_text: text, author: authorValue })
      .eq('id', id)
      .select()
      .single()

    if (error || !data) return null
    return rowToQuote(data)
  }

  const quotes = loadDemoQuotes()
  const idx = quotes.findIndex(q => q.id === id)
  if (idx === -1) return null
  const updated = { ...quotes[idx], quoteText: text, author: authorValue, updatedAt: new Date().toISOString() }
  quotes[idx] = updated
  saveDemoQuotes(quotes)
  return updated
}

export async function deleteQuote(id: string): Promise<boolean> {
  if (await isAuthenticated()) {
    const { error } = await supabase.from('favorite_quotes').delete().eq('id', id)
    return !error
  }

  saveDemoQuotes(loadDemoQuotes().filter(q => q.id !== id))
  return true
}

/**
 * Picks a random quote. When there is more than one quote, avoids returning
 * the one with `excludeId` so a refresh always shows something new.
 */
export function pickRandomQuote(quotes: FavoriteQuote[], excludeId?: string): FavoriteQuote | null {
  if (quotes.length === 0) return null
  const pool = quotes.length > 1 && excludeId ? quotes.filter(q => q.id !== excludeId) : quotes
  return pool[Math.floor(Math.random() * pool.length)]
}

function normalizeAuthor(author: string): string | null {
  const trimmed = author.trim()
  return trimmed === '' ? null : trimmed
}
