// User Settings
export interface UserSettings {
  id: string
  userId: string
  displayName: string | null
  city: string | null
  weatherUnit: 'fahrenheit' | 'celsius'
  theme: string
  createdAt: string
  updatedAt: string
}

// Tasks
export interface Task {
  id: string
  userId: string
  title: string
  description: string | null
  dueDate: string | null
  priority: 'low' | 'medium' | 'high'
  isComplete: boolean
  completedAt: string | null
  createdAt: string
  updatedAt: string
}

// Habits
export interface Habit {
  id: string
  userId: string
  name: string
  trackingMode: 'boolean' | 'frequency' | 'cumulative' | 'event'
  unit: string | null
  incrementAmount: number | null
  archivedAt: string | null
  createdAt: string
}

// Goals
export interface Goal {
  id: string
  habitId: string
  iconKey: string
  period: 'day' | 'week' | 'month'
  targetValue: number
  startDate: string
  endDate: string | null
  createdAt: string
}

// Progress Entries
export interface ProgressEntry {
  id: string
  goalId: string
  entryDate: string
  count: number
  createdAt: string
}

// Event Occurrences (event habits have no goal; each row is one occurrence)
export interface EventOccurrence {
  id: string
  habitId: string
  eventDate: string
  note: string | null
  createdAt: string
}

export const EVENT_NOTE_MAX_LENGTH = 100

// Favorite Links
export interface FavoriteLink {
  id: string
  userId: string
  title: string
  url: string
  displayOrder: number
  createdAt: string
  updatedAt: string
}

// Favorite Quotes
export interface FavoriteQuote {
  id: string
  userId: string
  quoteText: string
  author: string | null
  createdAt: string
  updatedAt: string
}

// Journal Entries (plain text)
export interface JournalEntry {
  id: string
  userId: string
  entryDate: string
  title: string | null
  content: string
  createdAt: string
  updatedAt: string
}

export const JOURNAL_TITLE_MAX_LENGTH = 100
export const JOURNAL_CONTENT_MAX_LENGTH = 2000

// Demo mode storage keys
export const DEMO_STORAGE_KEYS = {
  USER_SETTINGS: 'mdh_demo_user_settings',
  FAVORITE_LINKS: 'mdh_demo_favorite_links',
  FAVORITE_QUOTES: 'mdh_demo_favorite_quotes',
  KEY_DATES: 'mdh_demo_key_dates',
  HABITS: 'mdh_demo_habits',
  GOALS: 'mdh_demo_goals',
  PROGRESS_ENTRIES: 'mdh_demo_progress_entries',
  EVENT_OCCURRENCES: 'mdh_demo_event_occurrences',
  JOURNAL_ENTRIES: 'mdh_demo_journal_entries',
  TASKS: 'mdh_demo_tasks',
} as const
