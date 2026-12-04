import { bibleVerses } from '../data/bibleVerses'
import { getTodayString } from '../utils/dateFormatter'

const API_KEY = import.meta.env.VITE_BIBLE_API_KEY
const BIBLE_ID = 'de4e12af7f28f599-01' // KJV
const CACHE_KEY_PREFIX = 'mdh_bible_verse_'

export interface BibleVerse {
  reference: string
  text: string
}

function getTodayKey(): string {
  return getTodayString()
}

function getDayOfYear(): number {
  const now = new Date()
  const start = new Date(now.getFullYear(), 0, 0)
  const diff = now.getTime() - start.getTime()
  const oneDay = 1000 * 60 * 60 * 24
  return Math.floor(diff / oneDay)
}

function loadCache(): BibleVerse | null {
  const key = CACHE_KEY_PREFIX + getTodayKey()
  const raw = localStorage.getItem(key)
  return raw ? JSON.parse(raw) : null
}

function saveCache(verse: BibleVerse): void {
  // Clear any old cache keys
  Object.keys(localStorage)
    .filter(k => k.startsWith(CACHE_KEY_PREFIX))
    .forEach(k => localStorage.removeItem(k))

  const key = CACHE_KEY_PREFIX + getTodayKey()
  localStorage.setItem(key, JSON.stringify(verse))
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// API.Bible marks Psalm superscriptions ("To the chief Musician...") and
// section headings with these paragraph classes. They are not verse text.
const HEADING_SELECTOR = '.d, .s, .s1, .s2, .ms, .mr, .r, .sp'

function extractVerseText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll(HEADING_SELECTOR).forEach(el => el.remove())
  const text = (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim()
  // If filtering removed everything, fall back to the unfiltered text
  return text || stripHtml(html)
}

export async function getDailyVerse(): Promise<BibleVerse> {
  const cached = loadCache()
  if (cached) return cached

  const dayOfYear = getDayOfYear()
  const verseRef = bibleVerses[dayOfYear % bibleVerses.length]

  const url = `https://api.scripture.api.bible/v1/bibles/${BIBLE_ID}/verses/${verseRef.reference}?content-type=html&include-verse-numbers=false`

  const response = await fetch(url, {
    headers: {
      'api-key': API_KEY,
    },
  })

  if (!response.ok) {
    throw new Error('Unable to load verse. Please try again later.')
  }

  const json = await response.json()
  const text = extractVerseText(json.data.content)

  const verse: BibleVerse = {
    reference: verseRef.display,
    text,
  }

  saveCache(verse)
  return verse
}
