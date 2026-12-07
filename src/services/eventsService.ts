import { supabase } from '../lib/supabaseClient'
import { isAuthenticated } from './authService'
import { type EventOccurrence, EVENT_NOTE_MAX_LENGTH, DEMO_STORAGE_KEYS } from '../types'

interface EventRow {
  id: string
  habit_id: string
  event_date: string
  note: string | null
  created_at: string
}

function fromRow(row: EventRow): EventOccurrence {
  return {
    id: row.id,
    habitId: row.habit_id,
    eventDate: row.event_date,
    note: row.note,
    createdAt: row.created_at,
  }
}

/** Trims a note and stores a blank one as null, matching the database check. */
function cleanNote(note: string | null | undefined): string | null {
  const trimmed = (note ?? '').trim().slice(0, EVENT_NOTE_MAX_LENGTH)
  return trimmed === '' ? null : trimmed
}

// --- Demo Mode ---

function loadDemoEvents(): EventOccurrence[] {
  const raw = localStorage.getItem(DEMO_STORAGE_KEYS.EVENT_OCCURRENCES)
  return raw ? JSON.parse(raw) : []
}

function saveDemoEvents(events: EventOccurrence[]): void {
  localStorage.setItem(DEMO_STORAGE_KEYS.EVENT_OCCURRENCES, JSON.stringify(events))
}

// --- Public API ---

/** Whether a habit has any logged occurrence; used to lock editing and deleting it. */
export async function hasEventOccurrences(habitId: string): Promise<boolean> {
  if (await isAuthenticated()) {
    const { count, error } = await supabase
      .from('event_occurrences')
      .select('id', { count: 'exact', head: true })
      .eq('habit_id', habitId)

    return !error && (count ?? 0) > 0
  }

  return loadDemoEvents().some((e) => e.habitId === habitId)
}

/** All occurrences between two dates (inclusive), oldest first. */
export async function getEventsInRange(fromDate: string, toDate: string): Promise<EventOccurrence[]> {
  if (await isAuthenticated()) {
    const { data, error } = await supabase
      .from('event_occurrences')
      .select('*')
      .gte('event_date', fromDate)
      .lte('event_date', toDate)
      .order('created_at', { ascending: true })

    if (error || !data) throw new Error('Failed to load events')
    return data.map(fromRow)
  }

  return loadDemoEvents()
    .filter((e) => e.eventDate >= fromDate && e.eventDate <= toDate)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export async function createEvent(habitId: string, eventDate: string, note?: string): Promise<EventOccurrence | null> {
  if (await isAuthenticated()) {
    const { data, error } = await supabase
      .from('event_occurrences')
      .insert({ habit_id: habitId, event_date: eventDate, note: cleanNote(note) })
      .select()
      .single()

    if (error || !data) return null
    return fromRow(data)
  }

  const created: EventOccurrence = {
    id: crypto.randomUUID(),
    habitId,
    eventDate,
    note: cleanNote(note),
    createdAt: new Date().toISOString(),
  }
  saveDemoEvents([...loadDemoEvents(), created])
  return created
}

/** The note is the only part of an occurrence that can change. */
export async function updateEventNote(eventId: string, note: string): Promise<EventOccurrence | null> {
  if (await isAuthenticated()) {
    const { data, error } = await supabase
      .from('event_occurrences')
      .update({ note: cleanNote(note) })
      .eq('id', eventId)
      .select()
      .single()

    if (error || !data) return null
    return fromRow(data)
  }

  const events = loadDemoEvents()
  const existing = events.find((e) => e.id === eventId)
  if (!existing) return null

  const updated: EventOccurrence = { ...existing, note: cleanNote(note) }
  saveDemoEvents(events.map((e) => (e.id === eventId ? updated : e)))
  return updated
}

export async function deleteEvent(eventId: string): Promise<boolean> {
  if (await isAuthenticated()) {
    const { error } = await supabase.from('event_occurrences').delete().eq('id', eventId)
    return !error
  }

  saveDemoEvents(loadDemoEvents().filter((e) => e.id !== eventId))
  return true
}
