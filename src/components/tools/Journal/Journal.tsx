import { useState, useEffect } from 'react'
import { ArrowFatLineLeftIcon, ArrowFatLineRightIcon } from '@phosphor-icons/react'
import { getEntries, createEntry, updateEntry, deleteEntry } from '../../../services/journalService'
import {
  type JournalEntry,
  JOURNAL_TITLE_MAX_LENGTH,
  JOURNAL_CONTENT_MAX_LENGTH,
} from '../../../types'
import { formatUserDate, getTodayString } from '../../../utils/dateFormatter'
import ConfirmModal from '../../common/ConfirmModal'
import { EditButton } from '../../common/EditButton'
import { DeleteButton } from '../../common/DeleteButton'
import { AddButton } from '../../common/AddButton'
import { CancelButton } from '../../common/CancelButton'
import styles from './Journal.module.css'

type View =
  | { mode: 'list' }
  | { mode: 'entry'; id: string }
  | { mode: 'form'; editingId: string | null }

type FormData = { entryDate: string; title: string; content: string }

function validateForm(data: FormData, today: string): string | null {
  if (!data.entryDate) return 'Date is required.'
  if (data.entryDate > today) return "Date can't be in the future."
  if (!data.content.trim()) return 'Entry is required.'
  if (data.content.trim().length > JOURNAL_CONTENT_MAX_LENGTH) {
    return `Entry must be ${JOURNAL_CONTENT_MAX_LENGTH} characters or fewer.`
  }
  if (data.title.trim().length > JOURNAL_TITLE_MAX_LENGTH) {
    return `Title must be ${JOURNAL_TITLE_MAX_LENGTH} characters or fewer.`
  }
  return null
}

function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleString(undefined, { month: 'long', year: 'numeric' })
}

function shiftMonthString(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function entryHeading(entry: JournalEntry): string {
  const date = formatUserDate(entry.entryDate)
  return entry.title ? `${date} · ${entry.title}` : date
}

export function Journal() {
  const today = getTodayString()
  const currentMonth = today.slice(0, 7)

  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [month, setMonth] = useState(currentMonth)
  const [view, setView] = useState<View>({ mode: 'list' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [formData, setFormData] = useState<FormData>({ entryDate: today, title: '', content: '' })

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        setLoading(true)
        setError(null)
        const data = await getEntries()
        if (mounted) setEntries(data)
      } catch {
        if (mounted) setError('Failed to load entries.')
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

  function sortEntries(list: JournalEntry[]): JournalEntry[] {
    return [...list].sort(
      (a, b) => b.entryDate.localeCompare(a.entryDate) || b.createdAt.localeCompare(a.createdAt),
    )
  }

  function openNewForm() {
    // New entries default to today, or the last day of the month being browsed
    const defaultDate = month === currentMonth ? today : `${month}-01`
    setFormData({ entryDate: defaultDate, title: '', content: '' })
    setFormError(null)
    setView({ mode: 'form', editingId: null })
  }

  function openEditForm(entry: JournalEntry) {
    setFormData({ entryDate: entry.entryDate, title: entry.title ?? '', content: entry.content })
    setFormError(null)
    setView({ mode: 'form', editingId: entry.id })
  }

  function cancelForm() {
    setFormError(null)
    setView(prev => (prev.mode === 'form' && prev.editingId ? { mode: 'entry', id: prev.editingId } : { mode: 'list' }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (view.mode !== 'form') return

    const validationError = validateForm(formData, today)
    if (validationError) {
      setFormError(validationError)
      return
    }

    setIsSaving(true)
    try {
      const saved = view.editingId
        ? await updateEntry(view.editingId, formData.entryDate, formData.title, formData.content)
        : await createEntry(formData.entryDate, formData.title, formData.content)

      if (!saved) {
        setFormError('Failed to save entry.')
        return
      }

      setEntries(prev => sortEntries([...prev.filter(en => en.id !== saved.id), saved]))
      setMonth(saved.entryDate.slice(0, 7))
      setView({ mode: 'entry', id: saved.id })
    } catch {
      setFormError('Failed to save entry.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete(id: string) {
    const ok = await deleteEntry(id)
    if (ok) {
      setEntries(prev => prev.filter(en => en.id !== id))
      setView({ mode: 'list' })
    } else {
      setError('Failed to delete entry.')
    }
    setConfirmDeleteId(null)
  }

  const monthEntries = entries.filter(en => en.entryDate.startsWith(month))
  const isCurrentMonth = month === currentMonth
  const selectedEntry = view.mode === 'entry' ? entries.find(en => en.id === view.id) ?? null : null
  const contentLength = formData.content.length

  return (
    <div className={`${styles.journalPage} zone-reflection`}>
      <div className={styles.pageHeader}>
        <h2>Journal</h2>
        <div className={styles.headerActions}>
          {view.mode === 'list' && <AddButton onClick={openNewForm} label="New entry" />}
          {view.mode === 'form' && <CancelButton onClick={cancelForm} />}
        </div>
      </div>

      {error && <p className={styles.errorMsg}>{error}</p>}

      {view.mode === 'form' && (
        <form className={styles.entryForm} onSubmit={handleSubmit} noValidate>
          <h3 className={styles.formTitle}>{view.editingId ? 'Edit Entry' : 'New Entry'}</h3>
          {formError && <p className={styles.formError}>{formError}</p>}
          <div className={styles.formField}>
            <label htmlFor="journal-date">Date</label>
            <input
              id="journal-date"
              type="date"
              value={formData.entryDate}
              max={today}
              onChange={e => setFormData(prev => ({ ...prev, entryDate: e.target.value }))}
            />
          </div>
          <div className={styles.formField}>
            <label htmlFor="journal-title">Title (optional)</label>
            <input
              id="journal-title"
              type="text"
              value={formData.title}
              onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
              maxLength={JOURNAL_TITLE_MAX_LENGTH}
            />
          </div>
          <div className={styles.formField}>
            <label htmlFor="journal-content">Entry</label>
            <textarea
              id="journal-content"
              value={formData.content}
              onChange={e => setFormData(prev => ({ ...prev, content: e.target.value }))}
              maxLength={JOURNAL_CONTENT_MAX_LENGTH}
              rows={10}
              autoFocus
            />
            <span className={styles.charCount}>
              {contentLength}/{JOURNAL_CONTENT_MAX_LENGTH}
            </span>
          </div>
          <div className={styles.formActions}>
            <button type="submit" className="btn btn-save" disabled={isSaving}>
              {view.editingId ? 'Save Changes' : 'Save Entry'}
            </button>
            <button type="button" className="btn btn-cancel" onClick={cancelForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {view.mode === 'entry' && (
        <div className={styles.entryView}>
          <button type="button" className={`btn ${styles.backBtn}`} onClick={() => setView({ mode: 'list' })}>
            <ArrowFatLineLeftIcon size={16} weight="bold" />
            Back
          </button>
          {selectedEntry ? (
            <article className={styles.entryCard}>
              <div className={styles.entryCardHeader}>
                <h3 className={styles.entryHeading}>{entryHeading(selectedEntry)}</h3>
                <div className={styles.entryActions}>
                  <EditButton onClick={() => openEditForm(selectedEntry)} label="Edit entry" />
                  <DeleteButton onClick={() => setConfirmDeleteId(selectedEntry.id)} label="Delete entry" />
                </div>
              </div>
              <p className={styles.entryContent}>{selectedEntry.content}</p>
            </article>
          ) : (
            <p className={styles.stateMsg}>That entry no longer exists.</p>
          )}
        </div>
      )}

      {view.mode === 'list' && (
        <>
          <div className={styles.monthNav}>
            <button
              type="button"
              className={styles.monthBtn}
              onClick={() => setMonth(prev => shiftMonthString(prev, -1))}
              aria-label="Previous month"
            ><ArrowFatLineLeftIcon size={20} weight="bold" /></button>
            <span className={styles.monthLabel}>{monthLabel(month)}</span>
            <button
              type="button"
              className={styles.monthBtn}
              onClick={() => setMonth(prev => shiftMonthString(prev, 1))}
              disabled={isCurrentMonth}
              aria-label="Next month"
            ><ArrowFatLineRightIcon size={20} weight="bold" /></button>
            {!isCurrentMonth && (
              <button type="button" className={styles.thisMonthBtn} onClick={() => setMonth(currentMonth)}>
                This month
              </button>
            )}
          </div>

          {loading ? (
            <p className={styles.stateMsg}>Loading…</p>
          ) : monthEntries.length === 0 ? (
            <div className={styles.emptyState}>
              <p>No entries in {monthLabel(month)}.</p>
            </div>
          ) : (
            <ul className={styles.entryList}>
              {monthEntries.map(entry => (
                <li key={entry.id}>
                  <button
                    type="button"
                    className={styles.entryItem}
                    onClick={() => setView({ mode: 'entry', id: entry.id })}
                  >
                    <span className={styles.itemHeading}>{entryHeading(entry)}</span>
                    <span className={styles.itemPreview}>{entry.content}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {confirmDeleteId && (
        <ConfirmModal
          title="Delete Entry"
          message="Delete this entry? This cannot be undone."
          confirmLabel="Delete"
          danger
          onConfirm={() => handleDelete(confirmDeleteId)}
          onCancel={() => setConfirmDeleteId(null)}
        />
      )}
    </div>
  )
}
