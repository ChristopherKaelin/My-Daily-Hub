import { useState, useEffect } from 'react'
import {
  getQuotes,
  createQuote,
  updateQuote,
  deleteQuote,
  getQuoteLimit,
  pickRandomQuote,
  MAX_QUOTES,
  MAX_QUOTE_LENGTH,
  MAX_AUTHOR_LENGTH,
} from '../../../services/quotesService'
import { type FavoriteQuote } from '../../../types'
import ConfirmModal from '../../common/ConfirmModal'
import { EditButton } from '../../common/EditButton'
import { DeleteButton } from '../../common/DeleteButton'
import { AddButton } from '../../common/AddButton'
import { RefreshButton } from '../../common/RefreshButton'
import { CancelButton } from '../../common/CancelButton'
import styles from './FavoriteQuotes.module.css'

function validateForm(quoteText: string, author: string): string | null {
  if (!quoteText.trim()) return 'Quote is required.'
  if (quoteText.trim().length > MAX_QUOTE_LENGTH) return `Quote must be ${MAX_QUOTE_LENGTH} characters or fewer.`
  if (author.trim().length > MAX_AUTHOR_LENGTH) return `Author must be ${MAX_AUTHOR_LENGTH} characters or fewer.`
  return null
}

export function FavoriteQuotes() {
  const [quotes, setQuotes] = useState<FavoriteQuote[]>([])
  const [quoteLimit, setQuoteLimit] = useState(MAX_QUOTES)
  const [featuredId, setFeaturedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [formData, setFormData] = useState({ quoteText: '', author: '' })

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        setLoading(true)
        setError(null)
        const [data, limit] = await Promise.all([getQuotes(), getQuoteLimit()])
        if (!mounted) return
        setQuotes(data)
        setQuoteLimit(limit)
        setFeaturedId(pickRandomQuote(data)?.id ?? null)
      } catch {
        if (mounted) setError('Failed to load quotes.')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    if (!formError) return
    const t = setTimeout(() => setFormError(null), 4000)
    return () => clearTimeout(t)
  }, [formError])

  async function handleRefresh() {
    setIsRefreshing(true)
    setError(null)
    try {
      const data = await getQuotes()
      setQuotes(data)
      setFeaturedId(prev => (data.some(q => q.id === prev) ? prev : pickRandomQuote(data)?.id ?? null))
    } catch {
      setError('Failed to refresh quotes.')
    } finally {
      setIsRefreshing(false)
    }
  }

  function handleShuffle() {
    setFeaturedId(pickRandomQuote(quotes, featuredId ?? undefined)?.id ?? null)
  }

  function openAddForm() {
    setEditingId(null)
    setFormData({ quoteText: '', author: '' })
    setFormError(null)
    setIsFormOpen(true)
  }

  function openEditForm(quote: FavoriteQuote) {
    setEditingId(quote.id)
    setFormData({ quoteText: quote.quoteText, author: quote.author ?? '' })
    setFormError(null)
    setIsFormOpen(true)
  }

  function cancelForm() {
    setIsFormOpen(false)
    setEditingId(null)
    setFormData({ quoteText: '', author: '' })
    setFormError(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const validationError = validateForm(formData.quoteText, formData.author)
    if (validationError) {
      setFormError(validationError)
      return
    }

    if (!editingId && quotes.length >= quoteLimit) {
      setFormError(`You've reached the ${quoteLimit}-quote limit.`)
      return
    }

    try {
      if (editingId) {
        const updated = await updateQuote(editingId, formData.quoteText, formData.author)
        if (!updated) {
          setFormError('Failed to save quote.')
          return
        }
        setQuotes(prev => prev.map(q => (q.id === editingId ? updated : q)))
      } else {
        const created = await createQuote(formData.quoteText, formData.author)
        if (!created) {
          setFormError('Failed to save quote.')
          return
        }
        setQuotes(prev => [created, ...prev])
        setFeaturedId(prev => prev ?? created.id)
      }
      cancelForm()
    } catch {
      setFormError('Failed to save quote.')
    }
  }

  async function handleDelete(id: string) {
    const ok = await deleteQuote(id)
    if (ok) {
      const remaining = quotes.filter(q => q.id !== id)
      setQuotes(remaining)
      if (featuredId === id) setFeaturedId(pickRandomQuote(remaining)?.id ?? null)
    } else {
      setError('Failed to delete quote.')
    }
    setConfirmDeleteId(null)
  }

  const featuredQuote = quotes.find(q => q.id === featuredId) ?? null
  const confirmDeleteQuote = quotes.find(q => q.id === confirmDeleteId)
  const atLimit = quotes.length >= quoteLimit

  return (
    <div className={`${styles.quotesPage} zone-reflection`}>
      <div className={styles.pageHeader}>
        <h2>Favorite Quotes</h2>
        <div className={styles.headerActions}>
          <RefreshButton onClick={handleRefresh} isRefreshing={isRefreshing} label="Refresh quotes" />
          {isFormOpen
            ? <CancelButton onClick={cancelForm} />
            : !atLimit && <AddButton onClick={openAddForm} label="Add quote" />
          }
        </div>
      </div>

      {error && <p className={styles.errorMsg}>{error}</p>}

      {isFormOpen && (
        <form className={styles.quoteForm} onSubmit={handleSubmit} noValidate>
          <h3 className={styles.formTitle}>{editingId ? 'Edit Quote' : 'Add Quote'}</h3>
          {formError && <p className={styles.formError}>{formError}</p>}
          <div className={styles.formField}>
            <label htmlFor="quote-text">Quote</label>
            <textarea
              id="quote-text"
              value={formData.quoteText}
              onChange={e => setFormData(prev => ({ ...prev, quoteText: e.target.value }))}
              placeholder="Type or paste a quote"
              maxLength={MAX_QUOTE_LENGTH}
              rows={4}
              autoFocus
            />
            <span className={styles.charCount}>
              {formData.quoteText.length}/{MAX_QUOTE_LENGTH}
            </span>
          </div>
          <div className={styles.formField}>
            <label htmlFor="quote-author">Author (optional)</label>
            <input
              id="quote-author"
              type="text"
              value={formData.author}
              onChange={e => setFormData(prev => ({ ...prev, author: e.target.value }))}
              placeholder="e.g. Benjamin Franklin"
              maxLength={MAX_AUTHOR_LENGTH}
            />
          </div>
          <div className={styles.formActions}>
            <button type="submit" className="btn btn-save">
              {editingId ? 'Save Changes' : 'Add Quote'}
            </button>
            <button type="button" className="btn btn-cancel" onClick={cancelForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className={styles.stateMsg}>Loading…</p>
      ) : quotes.length === 0 ? (
        <div className={styles.emptyState}>
          <p>No quotes yet. Add your first favorite quote!</p>
        </div>
      ) : (
        <>
          {featuredQuote && (
            <section className={styles.featured} aria-label="Random quote">
              <div className={styles.featuredHeader}>
                <span className={styles.featuredLabel}>Random Quote</span>
                {quotes.length > 1 && (
                  <span className={styles.shuffleButton}>
                    <RefreshButton onClick={handleShuffle} label="Show another quote" />
                  </span>
                )}
              </div>
              <blockquote className={styles.featuredText}>"{featuredQuote.quoteText}"</blockquote>
              {featuredQuote.author && (
                <p className={styles.featuredAuthor}>— {featuredQuote.author}</p>
              )}
            </section>
          )}

          <ul className={styles.quoteList}>
            {quotes.map(quote => (
              <li key={quote.id} className={styles.quoteItem}>
                <div className={styles.quoteBody}>
                  <p className={styles.quoteText}>"{quote.quoteText}"</p>
                  {quote.author && <p className={styles.quoteAuthor}>— {quote.author}</p>}
                </div>
                <div className={styles.quoteActions}>
                  <EditButton onClick={() => openEditForm(quote)} label="Edit quote" />
                  <DeleteButton onClick={() => setConfirmDeleteId(quote.id)} label="Delete quote" />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {!loading && quotes.length > 0 && (
        <p className={styles.limitNote}>
          {atLimit && !isFormOpen
            ? `${quoteLimit}-quote limit reached. Delete a quote to add another.`
            : `${quotes.length} of ${quoteLimit} quotes`}
        </p>
      )}

      {confirmDeleteId && confirmDeleteQuote && (
        <ConfirmModal
          title="Delete Quote"
          message="Delete this quote? This cannot be undone."
          confirmLabel="Delete"
          danger
          onConfirm={() => handleDelete(confirmDeleteId)}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
    </div>
  )
}
