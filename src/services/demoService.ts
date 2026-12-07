import { supabase } from '../lib/supabaseClient'
import { DEMO_STORAGE_KEYS } from '../types'
import { toDateString } from '../utils/dateFormatter'

export async function isDemoMode(): Promise<boolean> {
  const { data: { session } } = await supabase.auth.getSession()
  return session === null
}

export function clearDemoData(): void {
  Object.values(DEMO_STORAGE_KEYS).forEach(key => {
    localStorage.removeItem(key)
  })
}

export function initializeDemoData(): void {
  // Only initialize if no demo data exists yet
  if (localStorage.getItem(DEMO_STORAGE_KEYS.USER_SETTINGS)) return

  // Sample user settings
  localStorage.setItem(DEMO_STORAGE_KEYS.USER_SETTINGS, JSON.stringify({
    id: crypto.randomUUID(),
    userId: 'demo',
    displayName: 'Demo User',
    city: 'Lexington, KY',
    weatherUnit: 'fahrenheit',
    theme: 'default',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }))

  // Sample tasks
  const today = new Date()
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  const nextWeek = new Date(today)
  nextWeek.setDate(nextWeek.getDate() + 7)

  const sampleTasks = [
    {
      id: crypto.randomUUID(),
      userId: 'demo',
      title: 'Review project proposal',
      description: 'Review the Q4 project proposal and provide feedback',
      dueDate: toDateString(tomorrow),
      priority: 'high',
      isComplete: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      userId: 'demo',
      title: 'Follow up with client',
      description: 'Send status update email to acme corp',
      dueDate: toDateString(tomorrow),
      priority: 'medium',
      isComplete: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      userId: 'demo',
      title: 'Update documentation',
      description: 'Add API endpoint docs to wiki',
      dueDate: toDateString(nextWeek),
      priority: 'low',
      isComplete: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      userId: 'demo',
      title: 'Team standup notes',
      description: 'Compile notes from this week\'s standups',
      dueDate: null,
      priority: 'medium',
      isComplete: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      userId: 'demo',
      title: 'Code review pending PRs',
      description: null,
      dueDate: null,
      priority: 'high',
      isComplete: false,
      completedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ]

  localStorage.setItem(DEMO_STORAGE_KEYS.TASKS, JSON.stringify(sampleTasks))

  // Sample habits, goals, and progress
  const readHabitId = crypto.randomUUID()
  const walkHabitId = crypto.randomUUID()
  const ztmHabitId = crypto.randomUUID()
  const migraineHabitId = crypto.randomUUID()

  const sampleHabits = [
    {
      id: readHabitId,
      userId: 'demo',
      name: 'Read 15 minutes',
      trackingMode: 'boolean',
      unit: null,
      incrementAmount: null,
      archivedAt: null,
      createdAt: new Date().toISOString(),
    },
    {
      id: walkHabitId,
      userId: 'demo',
      name: 'Walk 1/2 mile',
      trackingMode: 'cumulative',
      unit: 'miles',
      incrementAmount: 0.5,
      archivedAt: null,
      createdAt: new Date().toISOString(),
    },
    {
      id: ztmHabitId,
      userId: 'demo',
      name: 'Study ZTM course',
      trackingMode: 'frequency',
      unit: null,
      incrementAmount: null,
      archivedAt: null,
      createdAt: new Date().toISOString(),
    },
    {
      id: migraineHabitId,
      userId: 'demo',
      name: 'Migraine',
      trackingMode: 'event',
      unit: null,
      incrementAmount: null,
      archivedAt: null,
      createdAt: new Date().toISOString(),
    },
  ]

  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
  const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0)
  const startOfWeek = new Date(today)
  startOfWeek.setDate(today.getDate() - ((today.getDay() + 6) % 7)) // Monday

  const readGoalId = crypto.randomUUID()
  const walkGoalId = crypto.randomUUID()
  const ztmGoalId = crypto.randomUUID()

  const sampleGoals = [
    {
      id: readGoalId,
      habitId: readHabitId,
      iconKey: 'books',
      period: 'day',
      targetValue: 1,
      startDate: toDateString(startOfMonth),
      endDate: null,
      createdAt: new Date().toISOString(),
    },
    {
      id: walkGoalId,
      habitId: walkHabitId,
      iconKey: 'footprints',
      period: 'month',
      targetValue: 30,
      startDate: toDateString(startOfMonth),
      endDate: toDateString(endOfMonth),
      createdAt: new Date().toISOString(),
    },
    {
      id: ztmGoalId,
      habitId: ztmHabitId,
      iconKey: 'graduation-cap',
      period: 'week',
      targetValue: 3,
      startDate: toDateString(startOfWeek),
      endDate: null,
      createdAt: new Date().toISOString(),
    },
  ]

  const sampleProgressEntries = [
    {
      id: crypto.randomUUID(),
      goalId: readGoalId,
      entryDate: toDateString(today),
      count: 1,
      createdAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      goalId: walkGoalId,
      entryDate: toDateString(new Date(today.getFullYear(), today.getMonth(), Math.max(1, today.getDate() - 2))),
      count: 2,
      createdAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      goalId: walkGoalId,
      entryDate: toDateString(new Date(today.getFullYear(), today.getMonth(), Math.max(1, today.getDate() - 1))),
      count: 1,
      createdAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      goalId: ztmGoalId,
      entryDate: toDateString(startOfWeek),
      count: 1,
      createdAt: new Date().toISOString(),
    },
  ]

  localStorage.setItem(DEMO_STORAGE_KEYS.HABITS, JSON.stringify(sampleHabits))
  localStorage.setItem(DEMO_STORAGE_KEYS.GOALS, JSON.stringify(sampleGoals))
  localStorage.setItem(DEMO_STORAGE_KEYS.PROGRESS_ENTRIES, JSON.stringify(sampleProgressEntries))

  // Sample event occurrences, including a day with two entries
  const eventDaysAgo = (days: number) =>
    toDateString(new Date(today.getFullYear(), today.getMonth(), today.getDate() - days))
  const sampleEventSeeds = [
    { daysAgo: 12, note: 'After a long day at the screen' },
    { daysAgo: 9, note: 'Woke up with it' },
    { daysAgo: 9, note: 'Came back in the evening' },
    { daysAgo: 5, note: null },
    { daysAgo: 0, note: 'Skipped lunch' },
  ]
  const sampleEvents = sampleEventSeeds.map((seed, index) => ({
    id: crypto.randomUUID(),
    habitId: migraineHabitId,
    eventDate: eventDaysAgo(seed.daysAgo),
    note: seed.note,
    // Spaced apart so entries on the same day keep their order
    createdAt: new Date(Date.now() + index * 1000).toISOString(),
  }))
  localStorage.setItem(DEMO_STORAGE_KEYS.EVENT_OCCURRENCES, JSON.stringify(sampleEvents))

  // Sample favorite links
  const sampleLinks = [
    {
      id: crypto.randomUUID(),
      userId: 'demo',
      title: 'GitHub',
      url: 'https://github.com',
      displayOrder: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      userId: 'demo',
      title: 'MDN Web Docs',
      url: 'https://developer.mozilla.org',
      displayOrder: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: crypto.randomUUID(),
      userId: 'demo',
      title: 'Stack Overflow',
      url: 'https://stackoverflow.com',
      displayOrder: 2,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ]
  localStorage.setItem(DEMO_STORAGE_KEYS.FAVORITE_LINKS, JSON.stringify(sampleLinks))

  // Sample favorite quotes (newest first, so stagger createdAt)
  const sampleQuoteSeeds = [
    { quoteText: 'The only thing we have to fear is fear itself.', author: 'Franklin D. Roosevelt' },
    { quoteText: 'Well done is better than well said.', author: 'Benjamin Franklin' },
    { quoteText: 'The unexamined life is not worth living.', author: 'Socrates' },
    { quoteText: 'A journey of a thousand miles begins with a single step.', author: 'Lao Tzu' },
    { quoteText: 'Lost time is never found again.', author: 'Benjamin Franklin' },
  ]
  const now = Date.now()
  const sampleQuotes = sampleQuoteSeeds.map((seed, index) => {
    const timestamp = new Date(now - index * 60_000).toISOString()
    return {
      id: crypto.randomUUID(),
      userId: 'demo',
      quoteText: seed.quoteText,
      author: seed.author,
      createdAt: timestamp,
      updatedAt: timestamp,
    }
  })
  localStorage.setItem(DEMO_STORAGE_KEYS.FAVORITE_QUOTES, JSON.stringify(sampleQuotes))
  localStorage.setItem(DEMO_STORAGE_KEYS.KEY_DATES, JSON.stringify([]))
  localStorage.setItem(DEMO_STORAGE_KEYS.JOURNAL_ENTRIES, JSON.stringify([]))
}

export function resetDemoData(): void {
  clearDemoData()
  initializeDemoData()
}
