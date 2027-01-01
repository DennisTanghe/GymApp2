import { useState } from 'react'
import type { FormEvent } from 'react'
import Input from '../../ui/atoms/Input'
import Button from '../../ui/atoms/Button'
import { trackingTypeLabel } from '../exercises/Exercise'
import type { TrackingType } from '../exercises/Exercise'
import { SET_REPS_MAX, SET_SECONDS_MAX, SET_WEIGHT_LIMIT, formatWeight } from './Workout'
import type { WorkoutSetRow, SetValues } from './Workout'
import type { WorkoutActionResult } from './useWorkouts'

export interface SetFormPanelProps {
  trackingType: TrackingType
  setNumber: number
  initial?: WorkoutSetRow | null
  onSubmit: (values: SetValues) => Promise<WorkoutActionResult>
  onClose?: () => void
}

const parseNum = (raw: string): number | null => {
  const n = parseFloat(raw)
  return Number.isFinite(n) ? n : null
}

/**
 * Add/edit one logged set. The fields depend on the exercise's tracking type:
 * reps-based exercises ask for reps (+ optional weight), time-based ones ask for seconds.
 */
export default function SetFormPanel({ trackingType, setNumber, initial, onSubmit, onClose }: SetFormPanelProps) {
  const needsWeight = trackingType === 'reps_and_weight' || trackingType === 'time_and_weight'
  const [repsText, setRepsText] = useState(initial?.reps != null ? String(initial.reps) : '')
  const [secondsText, setSecondsText] = useState(initial?.seconds != null ? String(initial.seconds) : '')
  const [weightText, setWeightText] = useState(initial?.weight_kg != null ? formatWeight(Number(initial.weight_kg)) : '')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    const values: SetValues = trackingType === 'reps' || trackingType === 'reps_and_weight'
      ? { reps: parseNum(repsText), ...(needsWeight ? { weight_kg: parseNum(weightText) } : {}) }
      : { seconds: parseNum(secondsText), ...(trackingType === 'time_and_weight' ? { weight_kg: parseNum(weightText) } : {}) }
    const result = await onSubmit(values)
    setSubmitting(false)
    setError(result.error)
    if (!result.error && onClose) onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
      <p className="rounded-2xl bg-tile px-3 py-2 text-xs font-medium text-muted">Tracking type: {trackingTypeLabel(trackingType)}</p>

      {trackingType === 'reps' || trackingType === 'reps_and_weight' ? (
        <Input label="Reps" type="number" min={1} max={SET_REPS_MAX} value={repsText} disabled={submitting} onChange={(e) => setRepsText(e.target.value)} autoFocus />
      ) : (
        <Input label="Seconds" type="number" min={1} max={SET_SECONDS_MAX} value={secondsText} disabled={submitting} onChange={(e) => setSecondsText(e.target.value)} autoFocus />
      )}

      {needsWeight ? (
        <Input label="Weight (kg)" type="number" step="0.5" min={0.5} max={SET_WEIGHT_LIMIT} value={weightText} disabled={submitting} onChange={(e) => setWeightText(e.target.value)} />
      ) : null}

      {error ? <p className="rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{error}</p> : null}

      <div>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
          {initial ? 'Save set' : `Log set #${setNumber}`}
        </Button>
      </div>
    </form>
  )
}
