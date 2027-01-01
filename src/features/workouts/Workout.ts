/**
 * Domain model for workout logging (Phase 9).
 * Mirrors the `gymapp_workout_sessions`, `gymapp_workout_exercises` and
 * `gymapp_workout_sets` tables from `supabase/setup.sql`. A session without an
 * end time stays "in progress" until the user ends it (end_time is nullable).
 */
import type { TrackingType } from '../exercises/Exercise'

export const WORKOUT_SESSION_TABLE = 'gymapp_workout_sessions'
export const WORKOUT_EXERCISE_TABLE = 'gymapp_workout_exercises'
export const WORKOUT_SET_TABLE = 'gymapp_workout_sets'

/** Mirror of the CHECK constraints on sessions. */
export const SESSION_NAME_MAX_LENGTH = 100
export const REMARKS_MAX_LENGTH = 250

/** Mirror of the column ranges enforced on `gymapp_workout_sets`. */
export const SET_REPS_MAX = 99999
export const SET_SECONDS_MAX = 36000
export const SET_WEIGHT_LIMIT = 9999 // numeric(6,2): weight must be > 0 and below this

/** A workout session. `end_time` stays null while the workout is in progress. */
export interface WorkoutSession {
  id: string
  name: string
  remarks: string | null
  session_date: string // "YYYY-MM-DD"
  start_time: string   // "HH:mm" (may arrive with seconds from the DB)
  end_time: string | null
  created_by: string
  created_at: string
}

/** A set logged inside a workout exercise; only the fields matching its tracking type are used. */
export interface WorkoutSetRow {
  id: string
  position: number
  reps: number | null
  seconds: number | null
  weight_kg: number | null
}

/** A logged exercise, flattened with catalog info and its sets ordered by position. */
export interface LoggedExercise {
  id: string
  workout_session_id: string
  exercise_id: string
  position: number
  remarks: string | null
  name: string
  tracking_type: TrackingType
  sets: WorkoutSetRow[]
}

/** A session with its exercises sorted by position. */
export interface SessionWithExercises extends WorkoutSession {
  exercises: LoggedExercise[]
}

/** Set values accepted when logging a set; only the fields relevant to the tracking type matter. */
export interface SetValues {
  reps?: number | null
  seconds?: number | null
  weight_kg?: number | null
}

/** Session form data for starting and editing a session. */
export interface SessionFormData {
  name: string
  remarks: string
  session_date: string
  start_time: string
  end_time: string
}

/** A session is ongoing while it has no end time yet. */
export function isSessionOngoing(session: WorkoutSession): boolean {
  return session.end_time === null || session.end_time === ''
}

/** Today's local date as "YYYY-MM-DD" (the format date inputs use). */
export function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Current local time as "HH:mm", used when ending a workout. */
export function currentLocalTime(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** Minutes since midnight for "HH:mm" / "HH:mm:ss". */
export function timeToMinutes(time: string): number {
  const parts = time.split(':')
  return Number(parts[0]) * 60 + Number(parts[1] ?? 0)
}

/** Human duration between two times, e.g. "1h 25m" or "40 min". */
export function formatDuration(startTime: string, endTime: string): string {
  const minutes = timeToMinutes(endTime) - timeToMinutes(startTime)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`
}

/** Session date as e.g. "Sat, 27 Dec 2026", built from local parts to avoid timezone drift. */
export function formatSessionDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

/** Trim a numeric weight for display (80.00 -> "80", 82.5 -> "82.5"). */
export function formatWeight(weight: number): string {
  return Number.isFinite(weight) ? String(Number(weight.toFixed(2))) : ''
}

/** Sum of all logged weights across the given sets (sets without weight contribute 0). */
export function totalWeight(sets: WorkoutSetRow[]): number {
  return Math.round(sets.reduce((sum, s) => sum + (s.weight_kg ?? 0), 0) * 100) / 100
}

/** Compact label for a set, e.g. "12 reps · 80 kg" or "45 s · 80 kg". */
export function formatSetLabel(set: WorkoutSetRow, trackingType: TrackingType): string {
  if (trackingType === 'time') return `${set.seconds ?? ''} s`
  if (trackingType === 'time_and_weight') return `${set.seconds ?? ''} s · ${formatWeight(set.weight_kg ?? 0)} kg`
  if (trackingType === 'reps_and_weight') return `${set.reps ?? ''} reps · ${formatWeight(set.weight_kg ?? 0)} kg`
  return `${set.reps ?? ''} reps`
}

/** Validate session data against the DB CHECK constraints before sending it. */
export function validateSessionData(data: SessionFormData): string | null {
  const name = data.name.trim()
  if (!name) return 'Enter a name for the workout.'
  if (name.length > SESSION_NAME_MAX_LENGTH) return `Name must be at most ${SESSION_NAME_MAX_LENGTH} characters.`
  if (data.remarks.trim().length > REMARKS_MAX_LENGTH) return `Remarks must be at most ${REMARKS_MAX_LENGTH} characters.`
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.session_date)) return 'Pick a valid date.'
  if (!/^\d{2}:\d{2}/.test(data.start_time)) return 'Pick a valid start time.'
  if (data.end_time && timeToMinutes(data.end_time) <= timeToMinutes(data.start_time)) {
    return 'The end time must be after the start time.'
  }
  return null
}

/** Validate set values against the DB trigger rules before sending them. */
export function validateSetValues(trackingType: TrackingType, values: SetValues): string | null {
  const validReps = (n: number | null) => n !== null && Number.isInteger(n) && n >= 1 && n <= SET_REPS_MAX
  const validSeconds = (n: number | null) => n !== null && Number.isInteger(n) && n > 0 && n <= SET_SECONDS_MAX
  const validWeight = (n: number | null) => n !== null && n > 0 && n < SET_WEIGHT_LIMIT

  if (trackingType === 'reps' || trackingType === 'reps_and_weight') {
    if (!validReps(values.reps ?? null)) return `Enter a number of reps between 1 and ${SET_REPS_MAX.toLocaleString()}.`
    if (trackingType === 'reps_and_weight' && !validWeight(values.weight_kg ?? null)) return 'Enter a weight in kg greater than 0.'
  } else {
    if (!validSeconds(values.seconds ?? null)) return `Enter seconds between 1 and ${SET_SECONDS_MAX.toLocaleString()}.`
    if (trackingType === 'time_and_weight' && !validWeight(values.weight_kg ?? null)) return 'Enter a weight in kg greater than 0.'
  }
  return null
}
