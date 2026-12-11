import { useState, useEffect } from 'react'
import { getEntries } from '../../services/journalService'
import { formatUserDate } from '../../utils/dateFormatter'
import { type Tool } from '../common/Sidebar'
import styles from './Card.module.css'
import journalStyles from './JournalCard.module.css'

const CARD_LIMIT = 2

interface JournalCardProps {
  onNavigate?: (tool: Tool) => void
}

/** The dates of the most recent entries. Two entries on one day show that day once. */
function recentEntryDates(entryDates: string[]): string[] {
  return [...new Set(entryDates)].sort().reverse().slice(0, CARD_LIMIT)
}

export function JournalCard({ onNavigate }: JournalCardProps) {
  const [dates, setDates] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    getEntries()
      .then(data => { if (mounted) setDates(recentEntryDates(data.map(e => e.entryDate))) })
      .catch(() => { if (mounted) setError('Failed to load journal.') })
      .finally(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [])

  const title = (
    <button className={styles.cardTitleButton} onClick={() => onNavigate?.('journal')}>
      <h3 className={styles.cardTitle}>Journal</h3>
    </button>
  )

  if (loading) {
    return (
      <div className={`${styles.card} zone-reflection`}>
        {title}
        <p className={styles.cardLoading}>Loading…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`${styles.card} zone-reflection`}>
        {title}
        <p className={styles.cardError}>{error}</p>
      </div>
    )
  }

  if (dates.length === 0) {
    return (
      <div className={`${styles.card} zone-reflection`}>
        {title}
        <p className={styles.cardEmpty}>No entries yet.</p>
      </div>
    )
  }

  return (
    <div className={`${styles.card} zone-reflection`}>
      {title}
      <p className={journalStyles.label}>Latest entries</p>
      <ul className={journalStyles.dateList}>
        {dates.map(date => (
          <li key={date} className={journalStyles.dateItem}>{formatUserDate(date)}</li>
        ))}
      </ul>
    </div>
  )
}
