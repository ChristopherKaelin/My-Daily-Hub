import { useState, useEffect } from 'react'
import { PlusCircleIcon, CheckCircleIcon } from '@phosphor-icons/react'
import { getHabits } from '../../../services/habitsService'
import { getEventsInRange, createEvent, updateEventNote, deleteEvent } from '../../../services/eventsService'
import { type Habit, type EventOccurrence, EVENT_NOTE_MAX_LENGTH } from '../../../types'
import ConfirmModal from '../../common/ConfirmModal'
import { EditButton } from '../../common/EditButton'
import { DeleteButton } from '../../common/DeleteButton'
import { CancelButton } from '../../common/CancelButton'
import styles from './Tracker.module.css'

interface EventsSectionProps {
  /** The day being viewed. Give the component a key of this date so drafts reset. */
  date: string
  /** True once goals have loaded and there are none for this date. */
  noGoals: boolean
}

export function EventsSection({ date, noGoals }: EventsSectionProps) {
  const [habits, setHabits] = useState<Habit[]>([])
  const [events, setEvents] = useState<EventOccurrence[]>([])
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [editing, setEditing] = useState<{ id: string; note: string } | null>(null)
  const [confirmRemove, setConfirmRemove] = useState<EventOccurrence | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    async function load() {
      try {
        const [allHabits, dayEvents] = await Promise.all([getHabits(), getEventsInRange(date, date)])
        if (!isMounted) return
        setHabits(allHabits.filter((h) => h.trackingMode === 'event'))
        setEvents(dayEvents)
      } catch (err) {
        if (isMounted) setError('Failed to load events')
        console.error(err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    load()
    return () => {
      isMounted = false
    }
  }, [date])

  /** Runs one write at a time and reports failures. */
  async function run(action: () => Promise<boolean>, failureMessage: string) {
    setBusy(true)
    setError(null)
    try {
      if (!(await action())) setError(failureMessage)
    } catch (err) {
      setError(failureMessage)
      console.error(err)
    } finally {
      setBusy(false)
    }
  }

  function handleLog(e: React.FormEvent, habitId: string) {
    e.preventDefault()
    run(async () => {
      const created = await createEvent(habitId, date, drafts[habitId])
      if (!created) return false
      setEvents((prev) => [...prev, created])
      setDrafts((prev) => ({ ...prev, [habitId]: '' }))
      return true
    }, 'Failed to log event')
  }

  function handleSaveNote(e: React.FormEvent) {
    e.preventDefault()
    if (!editing) return
    run(async () => {
      const updated = await updateEventNote(editing.id, editing.note)
      if (!updated) return false
      setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)))
      setEditing(null)
      return true
    }, 'Failed to save note')
  }

  function handleRemove(event: EventOccurrence) {
    run(async () => {
      if (!(await deleteEvent(event.id))) return false
      setEvents((prev) => prev.filter((ev) => ev.id !== event.id))
      return true
    }, 'Failed to remove event')
  }

  // Archived habits only appear on days where they already have entries
  const cards = habits
    .map((habit) => ({ habit, entries: events.filter((ev) => ev.habitId === habit.id) }))
    .filter(({ habit, entries }) => !habit.archivedAt || entries.length > 0)

  if (loading) return null

  return (
    <>
      {error && <p className={`${styles.stateMsg} ${styles.stateMsgError}`}>{error}</p>}
      {noGoals && cards.length === 0 && <p className={styles.stateMsg}>No active goals for this date.</p>}

      {cards.length > 0 && (
        <section>
          <h3 className={styles.eventsHeading}>Events</h3>

          {cards.map(({ habit, entries }) => (
            <div key={habit.id} className={styles.goalCard}>
              <p className={styles.habitName}>{habit.name}</p>

              {!habit.archivedAt && (
                <form className={styles.eventForm} onSubmit={(e) => handleLog(e, habit.id)}>
                  <input
                    className={styles.eventInput}
                    type="text"
                    placeholder="Note (optional)"
                    aria-label={`Note for ${habit.name}`}
                    maxLength={EVENT_NOTE_MAX_LENGTH}
                    value={drafts[habit.id] ?? ''}
                    onChange={(e) => setDrafts({ ...drafts, [habit.id]: e.target.value })}
                  />
                  <button type="submit" className={styles.btnMark} disabled={busy}>
                    <PlusCircleIcon size={20} weight="bold" /> Log
                  </button>
                </form>
              )}

              {entries.length > 0 && (
                <ul className={styles.eventList}>
                  {entries.map((entry, index) => (
                    <li key={entry.id} className={styles.eventEntry}>
                      {editing?.id === entry.id ? (
                        <form className={styles.eventForm} onSubmit={handleSaveNote}>
                          <input
                            className={styles.eventInput}
                            type="text"
                            aria-label="Edit note"
                            maxLength={EVENT_NOTE_MAX_LENGTH}
                            value={editing.note}
                            onChange={(e) => setEditing({ id: entry.id, note: e.target.value })}
                            autoFocus
                          />
                          <button type="submit" className="btn btn-primary" disabled={busy} title="Save note" aria-label="Save note">
                            <CheckCircleIcon size={16} weight="bold" />
                          </button>
                          <span onClickCapture={(e) => { e.preventDefault(); setEditing(null) }}>
                            {/* CancelButton has no type, so the wrapper stops it submitting the form */}
                            <CancelButton onClick={() => setEditing(null)} />
                          </span>
                        </form>
                      ) : (
                        <>
                          <span className={styles.eventNote}>
                            <span className={styles.eventNumber}>{index + 1}.</span>
                            {entry.note ?? <em className={styles.eventNoNote}>No note</em>}
                          </span>
                          <span className={styles.eventActions}>
                            <EditButton
                              onClick={() => setEditing({ id: entry.id, note: entry.note ?? '' })}
                              label={`Edit note ${index + 1} for ${habit.name}`}
                              disabled={busy}
                            />
                            <DeleteButton
                              onClick={() => setConfirmRemove(entry)}
                              label={`Remove entry ${index + 1} for ${habit.name}`}
                              disabled={busy}
                            />
                          </span>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      )}

      {confirmRemove && (
        <ConfirmModal
          title="Remove Entry"
          message="Remove this entry? This can't be undone."
          confirmLabel="Remove"
          danger
          onConfirm={() => {
            handleRemove(confirmRemove)
            setConfirmRemove(null)
          }}
          onCancel={() => setConfirmRemove(null)}
        />
      )}
    </>
  )
}
