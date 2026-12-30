import { useCallback, useEffect, useState } from 'react'
import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabaseClient'
import type { MuscleGroup } from './MuscleGroup'
import { MUSCLE_GROUP_TABLE, MUSCLE_GROUP_NAME_MAX_LENGTH } from './MuscleGroup'

export interface MuscleGroupActionResult {
  /** Set when the mutation failed; already translated to something user-friendly. */
  error: string | null
}

function translateError(err: PostgrestError | null, action: 'create' | 'update' | 'delete'): string | null {
  if (!err) return null
  if (err.code === '23505') {
    return `A muscle group with this name already exists.`
  }
  if (err.code === '23503' && action === 'delete') {
    return 'This muscle group is still referenced by one or more exercises and cannot be deleted.'
  }
  return err.message
}

/**
 * Reads, creates, updates and deletes muscle groups for the signed-in user.
 * All operations are scoped to the current account by Supabase RLS (`owner_access` policy).
 */
export default function useMuscleGroups() {
  const [muscleGroups, setMuscleGroups] = useState<MuscleGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    const { data, error: fetchError } = await supabase
      .from(MUSCLE_GROUP_TABLE)
      .select('id, name, created_by, created_at')
      .order('name', { ascending: true })

    if (fetchError) {
      setError(fetchError.message)
    } else {
      setMuscleGroups(data as MuscleGroup[])
      setError(null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const validateName = (rawName: string): string | null => {
    const name = rawName.trim()
    if (name.length < 1) return 'Enter a name for the muscle group.'
    if (name.length > MUSCLE_GROUP_NAME_MAX_LENGTH) {
      return `Names may be at most ${MUSCLE_GROUP_NAME_MAX_LENGTH} characters.`
    }
    return null
  }

  const create = useCallback(async (rawName: string): Promise<MuscleGroupActionResult> => {
    const invalid = validateName(rawName)
    if (invalid) return { error: invalid }

    const name = rawName.trim()
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'You must be signed in to create muscle groups.' }

    const { error: insertError } = await supabase.from(MUSCLE_GROUP_TABLE).insert({
      name,
      created_by: userData.user.id,
    })
    if (insertError) return { error: translateError(insertError, 'create') }

    await refresh()
    return { error: null }
  }, [refresh])

  const update = useCallback(async (id: string, rawName: string): Promise<MuscleGroupActionResult> => {
    const invalid = validateName(rawName)
    if (invalid) return { error: invalid }

    const name = rawName.trim()
    const { error: updateError } = await supabase
      .from(MUSCLE_GROUP_TABLE)
      .update({ name })
      .eq('id', id)

    if (updateError) return { error: translateError(updateError, 'update') }

    await refresh()
    return { error: null }
  }, [refresh])

  const remove = useCallback(async (id: string): Promise<MuscleGroupActionResult> => {
    const { error: deleteError } = await supabase.from(MUSCLE_GROUP_TABLE).delete().eq('id', id)
    if (deleteError) return { error: translateError(deleteError, 'delete') }

    await refresh()
    return { error: null }
  }, [refresh])

  return { muscleGroups, loading, error, refresh, create, update, remove }
}
