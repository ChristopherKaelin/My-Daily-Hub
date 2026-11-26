import { useState, useEffect } from 'react'
import { getQuotes, pickRandomQuote } from '../../services/quotesService'
import { type FavoriteQuote } from '../../types'
import { type Tool } from '../common/Sidebar'
import { RefreshButton } from '../common/RefreshButton'
import styles from './Card.module.css'
import quoteStyles from './QuotesCard.module.css'

interface QuotesCardProps {
  onNavigate?: (tool: Tool) => void
}

export function QuotesCard({ onNavigate }: QuotesCardProps) {
  const [quotes, setQuotes] = useState<FavoriteQuote[]>([])
  const [currentId, setCurrentId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    getQuotes()
      .then(data => {
        if (!mounted) return
        setQuotes(data)
        setCurrentId(pickRandomQuote(data)?.id ?? null)
      })
      .catch(() => { if (mounted) setError('Failed to load quotes.') })
      .finally(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [])

  function handleShuffle() {
    setCurrentId(pickRandomQuote(quotes, currentId ?? undefined)?.id ?? null)
  }

  const quote = quotes.find(q => q.id === currentId) ?? null

  const label = (
    <button className={quoteStyles.quoteLabel} onClick={() => onNavigate?.('quotes')}>
      Favorite Quote
    </button>
  )

  if (loading) {
    return (
      <div className={`${styles.card} zone-reflection`}>
        <div className={quoteStyles.quoteHeader}>{label}</div>
        <p className={styles.cardLoading}>Loading…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`${styles.card} zone-reflection`}>
        <div className={quoteStyles.quoteHeader}>{label}</div>
        <p className={styles.cardError}>{error}</p>
      </div>
    )
  }

  if (!quote) {
    return (
      <div className={`${styles.card} zone-reflection`}>
        <div className={quoteStyles.quoteHeader}>{label}</div>
        <p className={styles.cardEmpty}>No quotes saved yet.</p>
      </div>
    )
  }

  return (
    <div className={`${styles.card} zone-reflection`}>
      <div className={quoteStyles.quoteHeader}>
        {label}
        {quotes.length > 1 && (
          <RefreshButton onClick={handleShuffle} label="Show another quote" />
        )}
      </div>
      <blockquote className={quoteStyles.quoteText}>"{quote.quoteText}"</blockquote>
      {quote.author && <p className={quoteStyles.quoteAuthor}>— {quote.author}</p>}
    </div>
  )
}
