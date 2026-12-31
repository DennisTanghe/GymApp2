/**
 * Domain model for a piece of gym equipment.
 * Mirrors the `gymapp_equipment` table defined in `supabase/setup.sql`.
 */
export const EQUIPMENT_TABLE = 'gymapp_equipment'

/** Mirror of the CHECK constraint on `name` (1–50 characters). */
export const EQUIPMENT_NAME_MAX_LENGTH = 50

export interface Equipment {
  id: string
  name: string
  created_by: string
  created_at: string
}
