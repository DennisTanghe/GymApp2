/**
 * Domain model for an exercise.
 * Mirrors the `gymapp_exercises` table defined in `supabase/setup.sql`.
 */
export const EXERCISE_TABLE = 'gymapp_exercises'
export const SECONDARY_MUSCLE_TABLE = 'gymapp_exercise_secondary_muscle_groups'
export const EXERCISE_EQUIPMENT_TABLE = 'gymapp_exercise_equipment'
export const IMAGE_TABLE = 'gymapp_exercise_images'
export const IMAGE_TAG_TABLE = 'gymapp_exercise_image_tags'

/** Private Supabase storage bucket for exercise images (see setup.sql). */
export const IMAGE_BUCKET = 'gymapp-exercise-images'

/** Mirror of the gymapp_image_tag enum. */
export type ImageTag = 'muscles_being_worked' | 'start_position' | 'end_position' | 'other'

export const IMAGE_TAGS: ImageTag[] = ['muscles_being_worked', 'start_position', 'end_position', 'other']

/** Human-readable label for each image tag. */
export function imageTagLabel(tag: ImageTag): string {
  switch (tag) {
    case 'muscles_being_worked': return 'Muscles being worked'
    case 'start_position': return 'Start position'
    case 'end_position': return 'End position'
    case 'other': return 'Other'
  }
}

/** Max upload size per image (10 MB). */
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024

/** Mirror of the CHECK constraint on `name`. */
export const EXERCISE_NAME_MAX_LENGTH = 100

/** Mirror of the CHECK constraint on `description` (nullable). */
export const EXERCISE_DESCRIPTION_MAX_LENGTH = 250

/** Mirror of gymapp_max_item_length(): max characters per bullet point. */
export const BULLET_MAX_LENGTH = 250

/** Mirror of the gymapp_tracking_type enum. */
export type TrackingType = 'reps' | 'reps_and_weight' | 'time' | 'time_and_weight'

export const TRACKING_TYPES: TrackingType[] = ['reps', 'reps_and_weight', 'time', 'time_and_weight']

/** Human-readable label for each tracking type. */
export function trackingTypeLabel(trackingType: TrackingType): string {
  switch (trackingType) {
    case 'reps': return 'Reps'
    case 'reps_and_weight': return 'Reps & weight'
    case 'time': return 'Time'
    case 'time_and_weight': return 'Time & weight'
  }
}

export interface Exercise {
  id: string
  name: string
  description: string | null
  primary_muscle_group_id: string
  tracking_type: TrackingType
  instructions: string[]
  key_points: string[]
  avoid: string[]
  created_by: string
  created_at: string
}

/**
 * An exercise enriched with resolved links for display and editing.
 * Junction rows live in separate tables, so the hook flattens them here.
 */
/** A stored exercise image with its resolved tags and signed URL. */
export interface ExerciseImageData {
  id: string
  file_path: string
  tags: ImageTag[]
  /** Signed URL of the private-bucket object; empty string if resolution failed. */
  url: string
}

export interface ExerciseWithLinks extends Exercise {
  primaryGroupName: string
  secondaryMuscleGroupIds: string[]
  secondaryGroupNames: string[]
  equipmentIds: string[]
  equipmentNames: string[]
  images: ExerciseImageData[]
}

/** Payload accepted by the CRUD hook; bullet lists are one entry per line in the form. */
export interface ExerciseFormData {
  name: string
  description: string
  primary_muscle_group_id: string
  tracking_type: TrackingType
  instructions: string[]
  key_points: string[]
  avoid: string[]
  secondaryMuscleGroupIds: string[]
  equipmentIds: string[]
}
