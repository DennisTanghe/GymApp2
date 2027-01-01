import { useState } from 'react'
import Input from '../../ui/atoms/Input'
import { trackingTypeLabel } from '../exercises/Exercise'
import type { ExerciseWithLinks } from '../exercises/Exercise'
import type { WorkoutActionResult } from './useWorkouts'

export interface ExercisePickerPanelProps {
  exercises: ExerciseWithLinks[]
  onPick: (exercise: ExerciseWithLinks) => Promise<WorkoutActionResult>
  onClose?: () => void
}

/** Search-and-pick catalog exercise to log inside the open session. */
export default function ExercisePickerPanel({ exercises, onPick, onClose }: ExercisePickerPanelProps) {
  const [queryText, setQueryText] = useState('')
  const [error, setError] = useState<string | null>(null)

  const filtered = exercises.filter(ex => ex.name.toLowerCase().includes(queryText.trim().toLowerCase()))

  const handlePick = async (exercise: ExerciseWithLinks) => {
    setError(null)
    const result = await onPick(exercise)
    if (result.error) setError(result.error)
    else if (onClose) onClose()
  }

  return (
    <div className="mt-2">
      <Input label="Search exercises" value={queryText} placeholder="Type to filter…" onChange={(e) => setQueryText(e.target.value)} autoFocus />

      {filtered.length === 0 ? (
        <p className="mt-3 rounded-2xl bg-tile px-4 py-5 text-center text-sm text-muted">
          {exercises.length === 0 ? 'No exercises in your catalog yet — add one on the Exercises page first.' : `No exercises match “${queryText.trim()}”.`}
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {filtered.map(ex => (
            <li key={ex.id}>
              <button type="button" onClick={() => handlePick(ex)} className="w-full rounded-2xl bg-tile p-3 text-left transition-colors hover:bg-primary-100 dark:hover:bg-primary-950/40">
                <p className="text-sm font-semibold text-strong">{ex.name}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-accent border border-primary-200 dark:border-primary-900">{trackingTypeLabel(ex.tracking_type)}</span>
                  <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-strong border border-line">{ex.primaryGroupName}</span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {error ? <p className="mt-3 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{error}</p> : null}
    </div>
  )
}
