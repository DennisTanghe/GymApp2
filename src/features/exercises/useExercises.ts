import { useCallback, useEffect, useState } from 'react'
import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabaseClient'
import { MUSCLE_GROUP_TABLE } from '../muscle-groups/MuscleGroup'
import { EQUIPMENT_TABLE } from '../equipment/Equipment'
import {
  EXERCISE_TABLE, SECONDARY_MUSCLE_TABLE, EXERCISE_EQUIPMENT_TABLE,
  IMAGE_TABLE, IMAGE_TAG_TABLE, IMAGE_BUCKET,
  EXERCISE_NAME_MAX_LENGTH, EXERCISE_DESCRIPTION_MAX_LENGTH, BULLET_MAX_LENGTH,
  IMAGE_MAX_BYTES,
} from './Exercise'
import type { Exercise, ExerciseWithLinks, ExerciseFormData, ExerciseImageData, ImageTag } from './Exercise'

export interface ExerciseActionResult { error: string | null }

function translateError(err: PostgrestError | null, action: 'create' | 'update' | 'delete'): string | null {
  if (!err) return null
  if (err.code === '23505') return "You already have an exercise with this name."
  if (err.code === '23503' && action === 'delete') return 'This exercise is still part of a logged workout and cannot be deleted.'
  return err.message
}

function validateData(data: ExerciseFormData): string | null {
  const name = data.name.trim()
  if (name.length < 1) return 'Enter a name for the exercise.'
  if (name.length > EXERCISE_NAME_MAX_LENGTH) return `Name must be at most ${EXERCISE_NAME_MAX_LENGTH} characters.`
  if (data.description.trim().length > EXERCISE_DESCRIPTION_MAX_LENGTH) return `Description must be at most ${EXERCISE_DESCRIPTION_MAX_LENGTH} characters.`
  if (!data.primary_muscle_group_id) return 'Choose a primary muscle group.'
  const bulletFields: [string[], string][] = [
    [data.instructions, 'Instructions'],
    [data.key_points, 'Key points'],
    [data.avoid, 'Avoid'],
  ]
  for (const [bullets, label] of bulletFields) {
    if (bullets.length > 30) return `Too many ${label} — maximum is 30.`
    for (const b of bullets) {
      if (b.trim().length > BULLET_MAX_LENGTH) return `Each bullet in ${label} must be at most ${BULLET_MAX_LENGTH} characters.`
    }
  }
  return null
}

/** Options for the hook; `{ withImages: false }` skips the image, tag and signed-URL queries — handy for list pickers. */
export interface UseExercisesOptions {
  withImages?: boolean
}

/**
 * CRUD operations for exercises. All operations are scoped to the signed-in user by Supabase RLS.
 */
export default function useExercises({ withImages = true }: UseExercisesOptions = {}) {
  const [exercises, setExercises] = useState<ExerciseWithLinks[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const { data: exData, error: exError } = await supabase
        .from(EXERCISE_TABLE)
        .select('*')
        .order('name', { ascending: true })
      if (exError) throw exError

      const [secRows, eqRows, mgRows, eqAll] = await Promise.all([
        supabase.from(SECONDARY_MUSCLE_TABLE).select('exercise_id, muscle_group_id'),
        supabase.from(EXERCISE_EQUIPMENT_TABLE).select('exercise_id, equipment_id'),
        supabase.from(MUSCLE_GROUP_TABLE).select('id, name'),
        supabase.from(EQUIPMENT_TABLE).select('id, name'),
      ])

      // Pages that only need names (e.g. the workout exercise picker) opt out of image work entirely.
      const imgRows = withImages
        ? await supabase.from(IMAGE_TABLE).select('id, exercise_id, file_path').order('created_at', { ascending: true })
        : { data: [] as { id: string; exercise_id: string; file_path: string }[], error: null }

      const mgMap = new Map((mgRows.data || []).map(r => [r.id, r.name]))
      const eqMap = new Map((eqAll.data || []).map(r => [r.id, r.name]))
      const secByEx = new Map<string, string[]>()
      for (const row of (secRows.data || [])) {
        if (!secByEx.has(row.exercise_id)) secByEx.set(row.exercise_id, [])
        secByEx.get(row.exercise_id)!.push(row.muscle_group_id)
      }
      const eqByEx = new Map<string, string[]>()
      for (const row of (eqRows.data || [])) {
        if (!eqByEx.has(row.exercise_id)) eqByEx.set(row.exercise_id, [])
        eqByEx.get(row.exercise_id)!.push(row.equipment_id)
      }

      // Resolve tags for every image, then sign one URL per private-bucket object.
      const tagRows = imgRows.data?.length
        ? await supabase.from(IMAGE_TAG_TABLE).select('image_id, tag')
        : { data: [], error: null }
      if (tagRows.error) throw tagRows.error
      const tagsByImage = new Map<string, ImageTag[]>()
      for (const row of (tagRows.data || [])) {
        if (!tagsByImage.has(row.image_id)) tagsByImage.set(row.image_id, [])
        tagsByImage.get(row.image_id)!.push(row.tag)
      }

      const signedUrls = new Map<string, string>()
      for (const img of (imgRows.data || [])) {
        try {
          const { data: signed } = await supabase.storage.from(IMAGE_BUCKET)
            // Signed URLs valid for 7 days (expiresIn is in seconds).
            .createSignedUrl(img.file_path, 60 * 60 * 24 * 7)
          if (signed) signedUrls.set(img.file_path, signed.signedUrl)
        } catch {
          // A URL we can't sign simply won't be rendered; the row stays intact.
        }
      }

      const enriched: ExerciseWithLinks[] = ((exData as Exercise[]) || []).map(ex => ({
        ...ex,
        primaryGroupName: mgMap.get(ex.primary_muscle_group_id) ?? '',
        secondaryMuscleGroupIds: secByEx.get(ex.id) || [],
        secondaryGroupNames: (secByEx.get(ex.id) || []).map(id => mgMap.get(id) ?? ''),
        equipmentIds: eqByEx.get(ex.id) || [],
        equipmentNames: (eqByEx.get(ex.id) || []).map(id => eqMap.get(id) ?? ''),
        images: ((imgRows.data || []).filter(img => img.exercise_id === ex.id)).map(img => ({
          id: img.id,
          file_path: img.file_path,
          tags: tagsByImage.get(img.id) || [],
          url: signedUrls.get(img.file_path) ?? '',
        })),
      }))

      setExercises(enriched)
      setError(null)
    } catch (err: any) {
      setError(err.message || 'Failed to load exercises.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  const writeJunctions = async (exerciseId: string, data: ExerciseFormData) => {
    await supabase.from(SECONDARY_MUSCLE_TABLE).delete().eq('exercise_id', exerciseId)
    if (data.secondaryMuscleGroupIds.length > 0) {
      await supabase.from(SECONDARY_MUSCLE_TABLE).insert(data.secondaryMuscleGroupIds.map(mgId => ({
        exercise_id: exerciseId, muscle_group_id: mgId,
      })))
    }
    await supabase.from(EXERCISE_EQUIPMENT_TABLE).delete().eq('exercise_id', exerciseId)
    if (data.equipmentIds.length > 0) {
      await supabase.from(EXERCISE_EQUIPMENT_TABLE).insert(data.equipmentIds.map(eqId => ({
        exercise_id: exerciseId, equipment_id: eqId,
      })))
    }
  }

  const create = useCallback(async (data: ExerciseFormData): Promise<ExerciseActionResult> => {
    const invalid = validateData(data)
    if (invalid) return { error: invalid }
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'You must be signed in to add exercises.' }

    const { data: inserted, error: insertError } = await supabase
      .from(EXERCISE_TABLE).insert({
        name: data.name.trim(),
        description: data.description.trim() || null,
        primary_muscle_group_id: data.primary_muscle_group_id,
        tracking_type: data.tracking_type,
        instructions: data.instructions,
        key_points: data.key_points,
        avoid: data.avoid,
        created_by: userData.user.id,
      }).select('id').single()
    if (insertError) return { error: translateError(insertError, 'create') }

    await writeJunctions(inserted.id, data)
    await refresh()
    return { error: null }
  }, [refresh])

  const update = useCallback(async (id: string, data: ExerciseFormData): Promise<ExerciseActionResult> => {
    const invalid = validateData(data)
    if (invalid) return { error: invalid }
    const { error: updateError } = await supabase
      .from(EXERCISE_TABLE).update({
        name: data.name.trim(),
        description: data.description.trim() || null,
        primary_muscle_group_id: data.primary_muscle_group_id,
        tracking_type: data.tracking_type,
        instructions: data.instructions,
        key_points: data.key_points,
        avoid: data.avoid,
      }).eq('id', id)
    if (updateError) return { error: translateError(updateError, 'update') }

    await writeJunctions(id, data)
    await refresh()
    return { error: null }
  }, [refresh])

  const remove = useCallback(async (id: string): Promise<ExerciseActionResult> => {
    // Remove the exercise's image files from storage first; deleting the row
    // cascades the DB rows but would otherwise orphan the files.
    const images = exercises.find(ex => ex.id === id)?.images ?? []
    if (images.length > 0) {
      // Storage cleanup is best-effort; deleting the row cascades DB rows but
      // would otherwise orphan files, so we try to remove them first.
      await supabase.storage.from(IMAGE_BUCKET).remove(images.map(img => img.file_path))
    }
    const { error: deleteError } = await supabase.from(EXERCISE_TABLE).delete().eq('id', id)
    if (deleteError) return { error: translateError(deleteError, 'delete') }
    await refresh()
    return { error: null }
  }, [exercises, refresh])

  /** Upload files into the private bucket (path: userId/...) and tag each row. */
  const uploadImages = useCallback(async (exerciseId: string, files: File[], tags: ImageTag[]): Promise<ExerciseActionResult> => {
    if (tags.length === 0) return { error: 'Select at least one tag for the images.' }
    for (const file of files) {
      if (file.size > IMAGE_MAX_BYTES) return { error: `"${file.name}" is larger than 10 MB.` }
    }

    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return { error: 'You must be signed in to upload images.' }

    for (const file of files) {
      const extMatch = file.name.match(/\.(jpe?g|png|webp)$/i)
      const ext = extMatch ? extMatch[1].toLowerCase().replace('jpeg', 'jpg') : 'jpg'
      const contentType = file.type || `image/${ext}`
      const path = `${userData.user.id}/${Date.now()}-${crypto.randomUUID()}.${ext}`

      const { error: uploadError } = await supabase.storage.from(IMAGE_BUCKET)
        .upload(path, file, { contentType })
      if (uploadError) return { error: `Upload of "${file.name}" failed: ${uploadError.message}` }

      const { data: inserted, error: insertError } = await supabase
        .from(IMAGE_TABLE).insert({ exercise_id: exerciseId, file_path: path }).select('id').single()
      if (insertError) {
        await supabase.storage.from(IMAGE_BUCKET).remove([path])
        return { error: `Could not record "${file.name}": ${insertError.message}` }
      }

      const { error: tagError } = await supabase
        .from(IMAGE_TAG_TABLE).insert(tags.map(tag => ({ image_id: inserted.id, tag })))
      if (tagError) {
        await supabase.storage.from(IMAGE_BUCKET).remove([path])
        await supabase.from(IMAGE_TABLE).delete().eq('id', inserted.id)
        return { error: `Could not tag "${file.name}": ${tagError.message}` }
      }
    }

    await refresh()
    return { error: null }
  }, [refresh])

  const removeImage = useCallback(async (image: ExerciseImageData): Promise<ExerciseActionResult> => {
    // Tag rows cascade when the image row is deleted; the file is removed first.
    const { error: storageError } = await supabase.storage.from(IMAGE_BUCKET).remove([image.file_path])
    if (storageError) {
      return { error: `Could not remove the image file from storage: ${storageError.message}` }
    }
    const { error: deleteError } = await supabase.from(IMAGE_TABLE).delete().eq('id', image.id)
    if (deleteError) {
      return { error: translateError(deleteError, 'update') || 'Could not remove the image.' }
    }
    await refresh()
    return { error: null }
  }, [refresh])

  return { exercises, loading, error, refresh, create, update, remove, uploadImages, removeImage }
}
