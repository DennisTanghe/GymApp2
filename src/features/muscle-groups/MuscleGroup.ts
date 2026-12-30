/**
 * Domain model for a muscle group.
 * Mirrors the `gymapp_muscle_groups` table defined in `supabase/setup.sql`.
 */
export const MUSCLE_GROUP_TABLE = 'gymapp_muscle_groups'

/** Mirror of the CHECK constraint on `name` (1–50 characters). */
export const MUSCLE_GROUP_NAME_MAX_LENGTH = 50

export interface MuscleGroup {
  id: string
  name: string
  created_by: string
  created_at: string
}
