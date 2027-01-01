import { useState } from 'react'
import type { FormEvent } from 'react'
import Input from '../../ui/atoms/Input'
import Button from '../../ui/atoms/Button'
import { todayISO, currentLocalTime, REMARKS_MAX_LENGTH } from './Workout'
import type { WorkoutSession, SessionFormData } from './Workout'
import type { WorkoutActionResult } from './useWorkouts'

export interface SessionFormPanelProps {
  editing?: WorkoutSession | null
  onSubmit: (data: SessionFormData) => Promise<WorkoutActionResult>
  onClose?: () => void
}

/**
 * Start/edit form for workout sessions. The end time is optional in the form:
 * submitting without it keeps the session "in progress" until End workout.
 */
export default function SessionFormPanel({ editing, onSubmit, onClose }: SessionFormPanelProps) {
  const [name, setName] = useState(editing?.name ?? '')
  const [remarksText, setRemarksText] = useState(editing?.remarks ?? '')
  const [sessionDate, setSessionDate] = useState(editing ? editing.session_date : todayISO())
  // The DB may return "HH:mm:ss"; time inputs want plain "HH:mm".
  const [startTime, setStartTime] = useState(editing ? editing.start_time.slice(0, 5) : currentLocalTime())
  const [endTime, setEndTime] = useState(editing?.end_time ? editing.end_time.slice(0, 5) : '')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Only hint about finishing while logging a fresh or ongoing session.
  const inProgress = editing ? !editing.end_time : true

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    const result = await onSubmit({ name, remarks: remarksText, session_date: sessionDate, start_time: startTime, end_time: endTime })
    setSubmitting(false)
    setError(result.error)
    if (!result.error && onClose) onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
      <Input label="Workout name" value={name} maxLength={100} placeholder="e.g. Push day" disabled={submitting} onChange={(e) => setName(e.target.value)} autoFocus />

      <div>
        <Input label="Date" type="date" value={sessionDate} disabled={submitting} onChange={(e) => setSessionDate(e.target.value)} />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Input label="Start time" type="time" value={startTime} disabled={submitting} onChange={(e) => setStartTime(e.target.value)} />
          <Input label="End time" type="time" value={endTime} disabled={submitting} onChange={(e) => setEndTime(e.target.value)} placeholder="--:--" />
        </div>
      </div>

      <p className="text-xs text-muted">
        {inProgress
          ? 'Leave the end time empty to keep the workout in progress — you can finish it from the session page.'
          : endTime === '' ? 'This session is in progress — fill in the end time to finish it, or leave everything as-is.'
          : undefined}
      </p>

      <Input label="Remarks" value={remarksText} maxLength={REMARKS_MAX_LENGTH} placeholder={`Optional notes (max ${REMARKS_MAX_LENGTH} characters)…`} disabled={submitting} onChange={(e) => setRemarksText(e.target.value)} />

      {error ? <p className="rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{error}</p> : null}

      <div>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
          {editing ? 'Save changes' : 'Start workout'}
        </Button>
      </div>
    </form>
  )
}
