import { useCallback, useEffect, useState } from 'react'
import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabaseClient'
import { EXERCISE_TABLE } from '../exercises/Exercise'
import type { TrackingType } from '../exercises/Exercise'
import {
  WORKOUT_SESSION_TABLE, WORKOUT_EXERCISE_TABLE, WORKOUT_SET_TABLE,
  validateSessionData, validateSetValues, currentLocalTime, timeToMinutes,
} from './Workout'
import type { WorkoutSession, LoggedExercise, SessionWithExercises, SetValues, SessionFormData, WorkoutSetRow } from './Workout'

export interface WorkoutActionResult { error: string | null; id?: string }

function translateError(err: PostgrestError | null): string | null {
  if (!err) return null
  if (err.code === '23514') return err.message.includes('end_time') ? 'The end time must be after the start time.' : 'Invalid value — please check your entries.'
  if (err.code === '23505') return 'That position is already taken — refresh and try again.'
  return err.message
}

type RawExerciseRow = { id: string; workout_session_id: string; exercise_id: string; position: number; remarks: string | null }
type RawSetRow = WorkoutSetRow & { workout_exercise_id: string }

/** Pick only the tracking-type-relevant fields for a set insert/update. */
function buildSetPayload(trackingType: TrackingType, values: SetValues) {
  const empty = { reps: null as number | null, seconds: null as number | null, weight_kg: null as number | null }
  if (trackingType === 'reps') return { ...empty, reps: values.reps ?? null }
  if (trackingType === 'reps_and_weight') return { ...empty, reps: values.reps ?? null, weight_kg: values.weight_kg ?? null }
  if (trackingType === 'time') return { ...empty, seconds: values.seconds ?? null }
  return { ...empty, seconds: values.seconds ?? null, weight_kg: values.weight_kg ?? null }
}

/**
 * CRUD hook for workout logging. Reads are scoped by Supabase RLS (the user owns the session,
 * and exercises/sets cascade through it). Writes validate client-side against the same rules
 * as the DB constraints/triggers so bad data never reaches PostgREST.
 */
export default function useWorkouts() {
  const [sessions, setSessions] = useState<SessionWithExercises[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  /** Load all sessions plus their exercises and sets in three flat queries and assemble client-side. */
  const refresh = useCallback(async () => {
    try {
      const [sessRes, exRes, setRes] = await Promise.all([
        supabase.from(WORKOUT_SESSION_TABLE).select('*'),
        supabase.from(WORKOUT_EXERCISE_TABLE).select('id, workout_session_id, exercise_id, position, remarks'),
        supabase.from(WORKOUT_SET_TABLE).select('id, workout_exercise_id, position, reps, seconds, weight_kg'),
      ])
      const firstError = sessRes.error ?? exRes.error ?? setRes.error
      if (firstError) throw firstError

      // Catalog info (name + tracking type) for every logged exercise in one query.
      const catalogRes = await supabase.from(EXERCISE_TABLE).select('id, name, tracking_type')
      if (catalogRes.error) throw catalogRes.error
      const catalogById = new Map<string, { id: string; name: string; tracking_type: TrackingType }>(
        (catalogRes.data || []).map(ex => [ex.id, ex]),
      )

      const sessRows = (sessRes.data || []) as WorkoutSession[]
      const exRows = (exRes.data || []) as RawExerciseRow[]
      const setRows = (setRes.data || []) as RawSetRow[]

      const setsByExercise = new Map<string, WorkoutSetRow[]>()
      for (const row of setRows) {
        const list = setsByExercise.get(row.workout_exercise_id) ?? []
        list.push({ id: row.id, position: row.position, reps: row.reps, seconds: row.seconds, weight_kg: row.weight_kg })
        setsByExercise.set(row.workout_exercise_id, list)
      }

      const exBySession = new Map<string, LoggedExercise[]>()
      for (const row of exRows) {
        const info = catalogById.get(row.exercise_id)
        const logged: LoggedExercise = {
          id: row.id,
          workout_session_id: row.workout_session_id,
          exercise_id: row.exercise_id,
          position: row.position,
          remarks: row.remarks,
          name: info?.name ?? 'Unknown exercise',
          tracking_type: info?.tracking_type ?? 'reps',
          sets: [...(setsByExercise.get(row.id) ?? [])].sort((a, b) => a.position - b.position),
        }
        const list = exBySession.get(row.workout_session_id) ?? []
        list.push(logged)
        exBySession.set(row.workout_session_id, list)
      }

      // Newest first: session date descending, then start time descending.
      const sortedSessions = sessRows.sort((a, b) => (
        a.session_date === b.session_date ? b.start_time.localeCompare(a.start_time) : b.session_date.localeCompare(a.session_date)
      ))

      setSessions(sortedSessions.map(s => ({ id: s.id, name: s.name, remarks: s.remarks, session_date: s.session_date,
        start_time: s.start_time, end_time: s.end_time, created_by: s.created_by, created_at: s.created_at,
        exercises: [...(exBySession.get(s.id) ?? [])].sort((a, b) => a.position - b.position) })))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load workouts.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  const startSession = useCallback(async (data: SessionFormData): Promise<WorkoutActionResult> => {
    const invalid = validateSessionData(data)
    if (invalid) return { error: invalid }
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'You must be signed in to log workouts.' }

    const { error: insertError } = await supabase.from(WORKOUT_SESSION_TABLE).insert({
      name: data.name.trim(),
      remarks: data.remarks.trim() || null,
      session_date: data.session_date,
      start_time: data.start_time,
      end_time: data.end_time ? data.end_time : null,
      created_by: userData.user.id,
    })
    if (insertError) return { error: translateError(insertError) }
    await refresh()
    return { error: null }
  }, [refresh])

  const updateSession = useCallback(async (id: string, data: SessionFormData): Promise<WorkoutActionResult> => {
    const invalid = validateSessionData(data)
    if (invalid) return { error: invalid }
    const { error: updateError } = await supabase.from(WORKOUT_SESSION_TABLE).update({
      name: data.name.trim(),
      remarks: data.remarks.trim() || null,
      session_date: data.session_date,
      start_time: data.start_time,
      end_time: data.end_time ? data.end_time : null,
    }).eq('id', id)
    if (updateError) return { error: translateError(updateError) }
    await refresh()
    return { error: null }
  }, [refresh])

  /** Stamp the current local time as end time, finishing an in-progress session. */
  const endWorkout = useCallback(async (id: string): Promise<WorkoutActionResult> => {
    const session = sessions.find(s => s.id === id)
    if (!session) return { error: 'Session not found.' }
    const endTime = currentLocalTime()
    if (timeToMinutes(endTime) <= timeToMinutes(session.start_time)) {
      return { error: 'End time must be after the start time — edit the session and fix the start time instead.' }
    }
    const { error: updateError } = await supabase.from(WORKOUT_SESSION_TABLE)
      .update({ end_time: endTime }).eq('id', id)
    if (updateError) return { error: translateError(updateError) }
    await refresh()
    return { error: null }
  }, [sessions, refresh])

  const deleteSession = useCallback(async (id: string): Promise<WorkoutActionResult> => {
    // Logged exercises and their sets cascade away via FK.
    const { error: deleteError } = await supabase.from(WORKOUT_SESSION_TABLE).delete().eq('id', id)
    if (deleteError) return { error: translateError(deleteError) }
    await refresh()
    return { error: null }
  }, [refresh])

  /** Logs a catalog exercise into the session and returns the new row's id so callers can navigate straight to it. */
  const addExerciseToSession = useCallback(async (sessionId: string, exerciseId: string): Promise<WorkoutActionResult> => {
    const session = sessions.find(s => s.id === sessionId)
    if (!session) return { error: 'Session not found.' }
    const nextPosition = session.exercises.reduce((max, ex) => Math.max(max, ex.position), 0) + 1
    const { data: inserted, error: insertError } = await supabase.from(WORKOUT_EXERCISE_TABLE)
      .insert({ workout_session_id: sessionId, exercise_id: exerciseId, position: nextPosition })
      .select('id')
    if (insertError) return { error: translateError(insertError) }
    await refresh()
    return { error: null, id: inserted?.[0]?.id }
  }, [sessions, refresh])

  const removeLoggedExercise = useCallback(async (exerciseId: string): Promise<WorkoutActionResult> => {
    // Its sets cascade away via FK.
    const { error: deleteError } = await supabase.from(WORKOUT_EXERCISE_TABLE).delete().eq('id', exerciseId)
    if (deleteError) return { error: translateError(deleteError) }
    await refresh()
    return { error: null }
  }, [refresh])

  const moveLoggedExercise = useCallback(async (exercise: LoggedExercise, direction: 'up' | 'down'): Promise<WorkoutActionResult> => {
    const session = sessions.find(s => s.id === exercise.workout_session_id)
    if (!session) return { error: 'Session not found.' }
    const neighbor = session.exercises.find(ex => ex.position === exercise.position + (direction === 'up' ? -1 : 1))
    if (!neighbor) return { error: null } // already at the edge

    // UNIQUE(workout_session_id, position) is checked after every statement, so a plain
    // two-row swap would briefly collide. Park my row on a free temporary position first,
    // hand it to the neighbour, then step into the vacated slot.
    const maxPosition = session.exercises.reduce((max, ex) => Math.max(max, ex.position), 0)
    const tmpPosition = maxPosition + 1

    const park = await supabase.from(WORKOUT_EXERCISE_TABLE).update({ position: tmpPosition }).eq('id', exercise.id)
    if (park.error) { await refresh(); return { error: translateError(park.error) } }
    const handOver = await supabase.from(WORKOUT_EXERCISE_TABLE).update({ position: exercise.position }).eq('id', neighbor.id)
    if (handOver.error) { await refresh(); return { error: translateError(handOver.error) } }
    const settle = await supabase.from(WORKOUT_EXERCISE_TABLE).update({ position: neighbor.position }).eq('id', exercise.id)
    if (settle.error) { await refresh(); return { error: translateError(settle.error) } }
    await refresh()
    return { error: null }
  }, [sessions, refresh])

  const updateExerciseRemarks = useCallback(async (exerciseId: string, remarks: string): Promise<WorkoutActionResult> => {
    const { error: updateError } = await supabase.from(WORKOUT_EXERCISE_TABLE)
      .update({ remarks: remarks.trim() || null }).eq('id', exerciseId)
    if (updateError) return { error: translateError(updateError) }
    await refresh()
    return { error: null }
  }, [refresh])

  const addSet = useCallback(async (workoutExerciseId: string, trackingType: TrackingType, values: SetValues): Promise<WorkoutActionResult> => {
    const invalid = validateSetValues(trackingType, values)
    if (invalid) return { error: invalid }
    const allExercises = sessions.flatMap(s => s.exercises)
    const logged = allExercises.find(ex => ex.id === workoutExerciseId)
    if (!logged) return { error: 'Logged exercise not found.' }
    const nextPosition = logged.sets.reduce((max, set) => Math.max(max, set.position), 0) + 1
    const { error: insertError } = await supabase.from(WORKOUT_SET_TABLE).insert({
      workout_exercise_id: workoutExerciseId,
      position: nextPosition,
      ...buildSetPayload(trackingType, values),
    })
    if (insertError) return { error: translateError(insertError) }
    await refresh()
    return { error: null }
  }, [sessions, refresh])

  const updateSet = useCallback(async (setId: string, trackingType: TrackingType, values: SetValues): Promise<WorkoutActionResult> => {
    const invalid = validateSetValues(trackingType, values)
    if (invalid) return { error: invalid }
    const { error: updateError } = await supabase.from(WORKOUT_SET_TABLE).update({
      ...buildSetPayload(trackingType, values),
    }).eq('id', setId)
    if (updateError) return { error: translateError(updateError) }
    await refresh()
    return { error: null }
  }, [refresh])

  const removeSet = useCallback(async (setId: string): Promise<WorkoutActionResult> => {
    const { error: deleteError } = await supabase.from(WORKOUT_SET_TABLE).delete().eq('id', setId)
    if (deleteError) return { error: translateError(deleteError) }
    await refresh()
    return { error: null }
  }, [refresh])

  return {
    sessions, loading, error,
    startSession, updateSession, endWorkout, deleteSession,
    addExerciseToSession, removeLoggedExercise, moveLoggedExercise, updateExerciseRemarks,
    addSet, updateSet, removeSet,
  }
}
