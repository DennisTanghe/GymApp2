import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import AppShell from '../../ui/layout/AppShell'
import Card from '../../ui/atoms/Card'
import SidePanel from '../../ui/layout/SidePanel'
import Button from '../../ui/atoms/Button'
import IconButton, { dangerIconClasses } from '../../ui/atoms/IconButton'
import { ArrowLeftIcon, PencilIcon, TrashIcon, ChevronUpIcon, ChevronDownIcon } from '../../ui/atoms/icons'
import useWorkouts from './useWorkouts'
import useExercises from '../exercises/useExercises'
import SessionFormPanel from './SessionFormPanel'
import ExercisePickerPanel from './ExercisePickerPanel'
import { formatDuration, formatSessionDate, formatSetLabel, formatWeight, isSessionOngoing, totalWeight } from './Workout'

/** Which side panel is currently open on the session log page. */
type PanelState = 'session' | 'picker' | null

export default function SessionLogPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { sessions, loading, error: loadError, updateSession, endWorkout, addExerciseToSession,
          removeLoggedExercise, moveLoggedExercise } = useWorkouts()
  // Only names are needed in the picker — skip images and their signing round-trips.
  const { exercises: catalog, loading: catalogLoading } = useExercises({ withImages: false })

  const [panelState, setPanelState] = useState<PanelState>(null)
  const [pendingExerciseDelete, setPendingExerciseDelete] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  if (loading) {
    return <AppShell><p className="mt-3 text-sm text-muted">Loading session…</p></AppShell>
  }

  const session = sessions.find(s => s.id === id)

  if (!session || !id) {
    return (
      <AppShell>
        <header className="mt-2"><h1 className="text-xl font-bold text-strong">Session not found</h1></header>
        <p className="mt-3 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">
          {loadError ?? 'This workout session does not exist (or was deleted).'}
        </p>
        <Link to="/workouts" className="mt-3 inline-block text-sm font-medium text-accent underline">Back to workouts</Link>
      </AppShell>
    )
  }

  const closePanel = () => setPanelState(null)
  const failOrClear = async (result: Promise<{ error: string | null; id?: string }>) => {
    setActionError(null)
    const result2 = await result
    if (result2.error) setActionError(result2.error)
    return result2
  }

  const handleEnd = async () => {
    setActionError(null)
    const result = await endWorkout(session.id)
    if (result.error) setActionError(result.error)
  }

  const ongoing = isSessionOngoing(session)
  // Σ across every logged exercise of the session.
  const sessionWeight = totalWeight(session.exercises.flatMap(ex => ex.sets))

  return (
    <AppShell>
      <header className="mt-2 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-strong">{session.name}</h1>
          <p className="mt-1 text-sm text-muted">{formatSessionDate(session.session_date)} · starts {session.start_time.slice(0, 5)}</p>
        </div>
        <IconButton label="Back to workouts" onClick={() => navigate('/workouts')}>
          <ArrowLeftIcon className="h-4 w-4" />
        </IconButton>
      </header>

      {loadError ? <p className="mt-3 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{loadError}</p> : null}
      {actionError ? <p className="mt-3 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{actionError}</p> : null}

      <Card className="mt-4 p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {ongoing ? (
                <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-semibold text-accent border border-primary-200 dark:border-primary-900">In progress</span>
              ) : (
                <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-strong border border-line">{formatDuration(session.start_time, session.end_time!)}</span>
              )}
              {sessionWeight > 0 ? (
                <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-semibold text-accent border border-primary-200 dark:border-primary-900">Σ {formatWeight(sessionWeight)} kg</span>
              ) : null}
            </div>
            {session.remarks ? <p className="mt-1.5 text-xs italic text-muted">{session.remarks}</p> : null}
          </div>
          <div className="flex shrink-0 flex-col gap-1">
            <IconButton label="Edit session" onClick={() => setPanelState('session')}>
              <PencilIcon className="h-4 w-4" />
            </IconButton>
            {!ongoing ? null : (
              <Button variant="secondary" size="sm" onClick={handleEnd}>End workout</Button>
            )}
          </div>
        </div>

        {session.exercises.length === 0 ? (
          <p className="mt-3 rounded-2xl bg-tile px-4 py-6 text-center text-sm text-muted">No exercises yet — add one with the button below.</p>
        ) : (
          <ol className="mt-4 space-y-3">
            {session.exercises.map(ex => {
              const exPendingDelete = pendingExerciseDelete === ex.id
              const exWeight = totalWeight(ex.sets)
              return (
                <li key={ex.id} className="rounded-2xl bg-tile p-3.5">
                  <div className="flex items-start gap-2">
                    {/* Left column: name, remarks and sets; icon buttons stay on the right. */}
                    <div className="min-w-0 flex-1">
                      {/* Clicking the row opens the full exercise page for this logged exercise. */}
                      <button type="button" onClick={() => navigate(`/workouts/session/${session.id}/exercise/${ex.id}`)}
                        className="w-full cursor-pointer rounded-lg text-left transition-colors hover:bg-primary-50 dark:hover:bg-primary-950/40">
                        <p className="text-sm font-semibold text-strong">{ex.name}</p>
                        {ex.remarks ? <p className="mt-1 text-xs italic text-muted">{ex.remarks}</p> : null}
                      </button>

                      {ex.sets.length > 0 ? (
                        <ul className="mt-2 space-y-1.5">
                          {ex.sets.map(set => (
                            <li key={set.id} className="rounded-xl bg-card px-2.5 py-1.5 text-sm font-medium text-strong">{formatSetLabel(set, ex.tracking_type)}</li>
                          ))}
                        </ul>
                      ) : null}

                      {exWeight > 0 ? <p className="mt-2 text-[11px] font-semibold text-accent">Σ {formatWeight(exWeight)} kg</p> : null}
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      {/* Move buttons disabled at the edges of the list */}
                      <IconButton label={`Move ${ex.name} up`} disabled={ex.position === 1 || !session.exercises.some(other => other.position === ex.position - 1)}
                        onClick={() => failOrClear(moveLoggedExercise(ex, 'up'))}>
                        <ChevronUpIcon className="h-4 w-4" />
                      </IconButton>
                      <IconButton label={`Move ${ex.name} down`} disabled={ex.position === session.exercises[session.exercises.length - 1].position}
                        onClick={() => failOrClear(moveLoggedExercise(ex, 'down'))}>
                        <ChevronDownIcon className="h-4 w-4" />
                      </IconButton>
                      {exPendingDelete ? (
                        <>
                          <span className="text-xs font-medium text-muted text-center">Delete?</span>
                          <IconButton label={`Confirm delete of ${ex.name}`} className={dangerIconClasses}
                            onClick={() => failOrClear(removeLoggedExercise(ex.id)).then(() => setPendingExerciseDelete(null))}>
                            <TrashIcon className="h-4 w-4" />
                          </IconButton>
                        </>
                      ) : (
                        <IconButton label={`Remove ${ex.name}`} className={dangerIconClasses} onClick={() => setPendingExerciseDelete(ex.id)}>
                          <TrashIcon className="h-4 w-4" />
                        </IconButton>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        )}

        <div className="mt-3">
          <Button variant="primary" size="md" onClick={() => setPanelState('picker')}>Add exercise</Button>
        </div>
      </Card>

      {/* Session edit panel */}
      {panelState === 'session' ? (
        <SidePanel title={`Editing “${session.name}”`} onClose={closePanel}>
          <SessionFormPanel editing={session} onSubmit={(data) => failOrClear(updateSession(session.id, data))} onClose={closePanel} />
        </SidePanel>
      ) : null}

      {/* Exercise picker panel — picking a catalog exercise opens its full page straight away */}
      {panelState === 'picker' ? (
        <SidePanel title="Add exercise" onClose={closePanel}>
          {catalogLoading ? (
            <p className="mt-3 text-sm text-muted">Loading exercises…</p>
          ) : (
            <ExercisePickerPanel exercises={catalog}
              onPick={async (ex) => {
                const result = await addExerciseToSession(session.id, ex.id)
                setActionError(null)
                if (!result.error && result.id) navigate(`/workouts/session/${session.id}/exercise/${result.id}`)
                else if (result.error) setActionError(result.error)
                return result
              }}
              onClose={closePanel} />
          )}
        </SidePanel>
      ) : null}
    </AppShell>
  )
}
