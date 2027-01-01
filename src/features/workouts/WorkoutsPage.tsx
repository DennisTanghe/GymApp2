import { useState } from 'react'
import { Link } from 'react-router-dom'
import AppShell from '../../ui/layout/AppShell'
import Card from '../../ui/atoms/Card'
import SidePanel from '../../ui/layout/SidePanel'
import IconButton, { dangerIconClasses } from '../../ui/atoms/IconButton'
import { PlusIcon, TrashIcon, XIcon } from '../../ui/atoms/icons'
import useWorkouts from './useWorkouts'
import SessionFormPanel from './SessionFormPanel'
import type { WorkoutSession } from './Workout'
import { formatDuration, formatSessionDate, formatWeight, isSessionOngoing, totalWeight } from './Workout'

/** History list of logged sessions; newest first. Starting and finishing happens here too. */
export default function WorkoutsPage() {
  const { sessions, loading, error, startSession, endWorkout, deleteSession } = useWorkouts()
  const [panelOpen, setPanelOpen] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  if (loading) {
    return <AppShell><p className="mt-3 text-sm text-muted">Loading workouts…</p></AppShell>
  }

  const handleDelete = async (session: WorkoutSession) => {
    setActionError(null)
    const result = await deleteSession(session.id)
    setPendingDeleteId(null)
    if (result.error) setActionError(result.error)
  }

  const handleEnd = async (session: WorkoutSession) => {
    setActionError(null)
    const result = await endWorkout(session.id)
    if (result.error) setActionError(result.error)
  }

  return (
    <AppShell>
      <header className="mt-2 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-strong">Workouts</h1>
          <p className="mt-1 text-sm text-muted">Your logged sessions, newest first.</p>
        </div>
      </header>

      {error ? <p className="mt-3 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{error}</p> : null}
      {actionError ? <p className="mt-3 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{actionError}</p> : null}

      <Card className="mt-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-strong">Your sessions</h2>
          {/* Dedicated icon button to start a new session from the top-right of the card */}
          <IconButton label="Start a new workout" onClick={() => setPanelOpen(true)}>
            <PlusIcon className="h-4 w-4" />
          </IconButton>
        </div>

        {sessions.length === 0 ? (
          <p className="mt-3 rounded-2xl bg-tile px-4 py-6 text-center text-sm text-muted">No workouts yet — start one with the + button above.</p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {sessions.map(session => {
              const pendingDelete = pendingDeleteId === session.id
              const setCount = session.exercises.reduce((sum, ex) => sum + ex.sets.length, 0)
              const totalKg = totalWeight(session.exercises.flatMap(ex => ex.sets))
              return (
                <li key={session.id} className="flex items-start justify-between gap-3 rounded-2xl bg-tile p-3.5">
                  <Link to={`/workouts/session/${session.id}`} className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-strong">{session.name}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-strong border border-line">{formatSessionDate(session.session_date)}</span>
                      {isSessionOngoing(session) ? (
                        <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-semibold text-accent border border-primary-200 dark:border-primary-900">In progress</span>
                      ) : (
                        <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-strong border border-line">{formatDuration(session.start_time, session.end_time!)}</span>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs text-muted">{session.exercises.length} exercises · {setCount} sets{totalKg > 0 ? ` · Σ ${formatWeight(totalKg)} kg` : ''}</p>
                    {session.remarks ? <p className="mt-1 truncate text-xs italic text-muted">{session.remarks}</p> : null}
                  </Link>
                  <div className="flex shrink-0 flex-col gap-1">
                    {pendingDelete ? (
                      <>
                        <span className="text-xs font-medium text-muted text-center">Delete?</span>
                        <IconButton label={`Confirm delete of ${session.name}`} className={dangerIconClasses} onClick={() => handleDelete(session)}>
                          <TrashIcon className="h-4 w-4" />
                        </IconButton>
                        <IconButton label="Cancel delete" onClick={() => setPendingDeleteId(null)}>
                          <XIcon className="h-4 w-4" />
                        </IconButton>
                      </>
                    ) : (
                      <>
                        {isSessionOngoing(session) ? (
                          <IconButton label={`End workout ${session.name}`} onClick={() => handleEnd(session)}>
                            <span className="h-3.5 w-3.5 rounded-[4px] border-2 border-current" />
                          </IconButton>
                        ) : null}
                        <IconButton label={`Delete ${session.name}`} className={dangerIconClasses} onClick={() => setPendingDeleteId(session.id)}>
                          <TrashIcon className="h-4 w-4" />
                        </IconButton>
                      </>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      {panelOpen ? (
        <SidePanel title="Start a workout" onClose={() => setPanelOpen(false)}>
          <SessionFormPanel onSubmit={startSession} onClose={() => setPanelOpen(false)} />
        </SidePanel>
      ) : null}
    </AppShell>
  )
}
