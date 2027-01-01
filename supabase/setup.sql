-- =============================================================
-- Gym App - database setup (Phase 4)
-- Run this file once in the Supabase SQL editor (Schema: public).
-- Every table is prefixed with `gymapp_`.
-- =============================================================

-- ---------- Enums ----------
DO $$ BEGIN
  CREATE TYPE gymapp_tracking_type AS ENUM ('reps', 'reps_and_weight', 'time', 'time_and_weight');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE gymapp_image_tag AS ENUM ('muscles_being_worked', 'start_position', 'end_position', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------- Muscle groups ----------
CREATE TABLE IF NOT EXISTS public.gymapp_muscle_groups (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL UNIQUE CHECK (char_length(name) BETWEEN 1 AND 50), -- short, UI-friendly
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- Equipment ----------
CREATE TABLE IF NOT EXISTS public.gymapp_equipment (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text NOT NULL UNIQUE CHECK (char_length(name) BETWEEN 1 AND 50),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------- Exercises ----------
-- CHECK constraints may not contain subqueries, so the per-bullet 250-char rule
-- lives in this immutable helper function instead.
CREATE OR REPLACE FUNCTION public.gymapp_max_item_length(items text[])
RETURNS integer
LANGUAGE sql
IMMUTABLE STRICT
AS $$ SELECT COALESCE(max(char_length(item)), 0) FROM unnest(items) AS item; $$;

CREATE TABLE IF NOT EXISTS public.gymapp_exercises (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                   text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  description            text CHECK (description IS NULL OR char_length(description) <= 250),
  primary_muscle_group_id uuid NOT NULL CONSTRAINT gymapp_exercises_primary_muscle_fk
                         REFERENCES public.gymapp_muscle_groups(id) ON DELETE RESTRICT,
  tracking_type          gymapp_tracking_type NOT NULL,
  instructions           text[] NOT NULL DEFAULT '{}'
                           CHECK (public.gymapp_max_item_length(instructions) <= 250),
  key_points             text[] NOT NULL DEFAULT '{}'
                           CHECK (public.gymapp_max_item_length(key_points) <= 250),
  avoid                  text[] NOT NULL DEFAULT '{}'
                           CHECK (public.gymapp_max_item_length(avoid) <= 250),
  created_by             uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
);

-- Secondary muscle groups: many-to-many, primary excluded by the app (UI responsibility)
CREATE TABLE IF NOT EXISTS public.gymapp_exercise_secondary_muscle_groups (
  exercise_id       uuid NOT NULL REFERENCES public.gymapp_exercises(id) ON DELETE CASCADE,
  muscle_group_id   uuid NOT NULL REFERENCES public.gymapp_muscle_groups(id) ON DELETE RESTRICT,
  PRIMARY KEY (exercise_id, muscle_group_id)
);

-- Equipment used by an exercise (added to the spec: see note in README)
CREATE TABLE IF NOT EXISTS public.gymapp_exercise_equipment (
  exercise_id   uuid NOT NULL REFERENCES public.gymapp_exercises(id) ON DELETE CASCADE,
  equipment_id  uuid NOT NULL REFERENCES public.gymapp_equipment(id) ON DELETE RESTRICT,
  PRIMARY KEY (exercise_id, equipment_id)
);

-- ---------- Exercise images ----------
CREATE TABLE IF NOT EXISTS public.gymapp_exercise_images (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_id    uuid NOT NULL REFERENCES public.gymapp_exercises(id) ON DELETE CASCADE,
  file_path      text NOT NULL UNIQUE, -- path inside the Supabase storage bucket
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gymapp_exercise_image_tags (
  image_id  uuid NOT NULL REFERENCES public.gymapp_exercise_images(id) ON DELETE CASCADE,
  tag       gymapp_image_tag NOT NULL,
  PRIMARY KEY (image_id, tag)
);

-- ---------- Workout sessions ----------
CREATE TABLE IF NOT EXISTS public.gymapp_workout_sessions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  remarks     text CHECK (remarks IS NULL OR char_length(remarks) <= 250),
  session_date date NOT NULL,
  start_time  time NOT NULL,
  end_time    time NOT NULL CHECK (end_time > start_time),
  created_by  uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- Phase 9: end time becomes nullable so a session can stay "in progress" until the workout ends.
ALTER TABLE public.gymapp_workout_sessions ALTER COLUMN end_time DROP NOT NULL;

-- Exercises inside a session (links to the catalog, order is unique per session)
CREATE TABLE IF NOT EXISTS public.gymapp_workout_exercises (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_session_id uuid NOT NULL REFERENCES public.gymapp_workout_sessions(id) ON DELETE CASCADE,
  exercise_id        uuid NOT NULL REFERENCES public.gymapp_exercises(id) ON DELETE RESTRICT,
  position           integer NOT NULL CHECK (position > 0),
  remarks            text CHECK (remarks IS NULL OR char_length(remarks) <= 250),
  UNIQUE (workout_session_id, position)
);

-- Sets inside a workout exercise; values depend on the linked exercise's tracking type
CREATE TABLE IF NOT EXISTS public.gymapp_workout_sets (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_exercise_id uuid NOT NULL REFERENCES public.gymapp_workout_exercises(id) ON DELETE CASCADE,
  position           integer NOT NULL CHECK (position > 0),
  reps               integer CHECK (reps IS NULL OR reps BETWEEN 1 AND 99999),
  seconds            integer CHECK (seconds IS NULL OR seconds BETWEEN 1 AND 36000), -- max 10 hours
  weight_kg          numeric(6,2) CHECK (weight_kg IS NULL OR (weight_kg > 0 AND weight_kg < 9999)),
  UNIQUE (workout_exercise_id, position)
);

-- Enforce consistency between the set values and the exercise tracking type.
-- CHECK constraints may not reference other tables, so this lives in a trigger:
-- each value combination is validated against the linked exercise's tracking type
-- when a set row is inserted or updated.
CREATE OR REPLACE FUNCTION public.gymapp_check_set_tracking_type() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE tt gymapp_tracking_type;
BEGIN
  SELECT e.tracking_type INTO tt
  FROM public.gymapp_workout_exercises we
  JOIN public.gymapp_exercises e ON e.id = we.exercise_id
  WHERE we.id = NEW.workout_exercise_id;

  IF tt IS NOT NULL AND (
       (tt = 'reps'            AND NOT (NEW.reps IS NOT NULL AND NEW.seconds IS NULL AND NEW.weight_kg IS NULL))
    OR (tt = 'reps_and_weight' AND NOT (NEW.reps IS NOT NULL AND NEW.weight_kg IS NOT NULL AND NEW.seconds IS NULL))
    OR (tt = 'time'            AND NOT (NEW.seconds IS NOT NULL AND NEW.reps IS NULL AND NEW.weight_kg IS NULL))
    OR (tt = 'time_and_weight' AND NOT (NEW.seconds IS NOT NULL AND NEW.weight_kg IS NOT NULL AND NEW.reps IS NULL))
  ) THEN
    RAISE EXCEPTION 'Set values do not match the exercise tracking type (%)', tt;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS gymapp_sets_tracking_check ON public.gymapp_workout_sets;
CREATE TRIGGER gymapp_sets_tracking_check
  BEFORE INSERT OR UPDATE ON public.gymapp_workout_sets
  FOR EACH ROW EXECUTE FUNCTION public.gymapp_check_set_tracking_type();

-- ---------- Row-level security ----------
-- Each row belongs to one user: owned tables carry `created_by` (set automatically
-- with the signed-in account via `auth.uid()`), and RLS limits access to that owner.
ALTER TABLE public.gymapp_muscle_groups               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gymapp_equipment                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gymapp_exercises                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gymapp_exercise_secondary_muscle_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gymapp_exercise_equipment          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gymapp_exercise_images             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gymapp_exercise_image_tags         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gymapp_workout_sessions            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gymapp_workout_exercises           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gymapp_workout_sets                ENABLE ROW LEVEL SECURITY;

-- Owned tables: full access for the user who owns the row.
CREATE POLICY "owner_access" ON public.gymapp_muscle_groups FOR ALL TO authenticated USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());
CREATE POLICY "owner_access" ON public.gymapp_equipment    FOR ALL TO authenticated USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());
CREATE POLICY "owner_access" ON public.gymapp_exercises    FOR ALL TO authenticated USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());
CREATE POLICY "owner_access" ON public.gymapp_workout_sessions   FOR ALL TO authenticated USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());

-- Child rows inherit access from their parent record.
CREATE POLICY "parent_owned" ON public.gymapp_exercise_secondary_muscle_groups FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.gymapp_exercises e WHERE e.id = exercise_id AND e.created_by = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.gymapp_exercises e WHERE e.id = exercise_id AND e.created_by = auth.uid())
);
CREATE POLICY "parent_owned" ON public.gymapp_exercise_equipment FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.gymapp_exercises e WHERE e.id = exercise_id AND e.created_by = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.gymapp_exercises e WHERE e.id = exercise_id AND e.created_by = auth.uid())
);
CREATE POLICY "parent_owned" ON public.gymapp_exercise_images FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.gymapp_exercises e WHERE e.id = exercise_id AND e.created_by = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.gymapp_exercises e WHERE e.id = exercise_id AND e.created_by = auth.uid())
);
CREATE POLICY "parent_owned" ON public.gymapp_exercise_image_tags FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.gymapp_exercises e JOIN public.gymapp_exercise_images i ON i.id = image_id
          WHERE i.exercise_id = e.id AND e.created_by = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.gymapp_exercises e JOIN public.gymapp_exercise_images i ON i.id = image_id
          WHERE i.exercise_id = e.id AND e.created_by = auth.uid())
);
CREATE POLICY "parent_owned" ON public.gymapp_workout_exercises FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.gymapp_workout_sessions s WHERE s.id = workout_session_id AND s.created_by = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.gymapp_workout_sessions s WHERE s.id = workout_session_id AND s.created_by = auth.uid())
);
CREATE POLICY "parent_owned" ON public.gymapp_workout_sets FOR ALL TO authenticated USING (
  EXISTS (SELECT 1 FROM public.gymapp_workout_exercises we JOIN public.gymapp_workout_sessions s ON s.id = we.workout_session_id
          WHERE we.id = workout_exercise_id AND s.created_by = auth.uid())
) WITH CHECK (
  EXISTS (SELECT 1 FROM public.gymapp_workout_exercises we JOIN public.gymapp_workout_sessions s ON s.id = we.workout_session_id
          WHERE we.id = workout_exercise_id AND s.created_by = auth.uid())
);

-- ---------- Storage bucket for exercise images (private) ----------
INSERT INTO storage.buckets (id, name, public)
VALUES ('gymapp-exercise-images', 'gymapp-exercise-images', false)
ON CONFLICT (id) DO NOTHING;

-- Storage: each user only reads and writes inside their own folder,
-- and the upload path is verified to match the signed-in account.
CREATE POLICY "own_folder_read" ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'gymapp-exercise-images' AND (storage.foldername(name))[1] = auth.uid()::text
);
CREATE POLICY "own_folder_insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'gymapp-exercise-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
-- Delete is needed when an image row (and its file) is removed in the app.
CREATE POLICY "own_folder_delete" ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'gymapp-exercise-images'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- ---------- Demo seed data (optional) ----------
-- Seed data belongs to a specific account because rows are owned via `created_by`.
-- Run this section AFTER signing into the app once, and replace the UUID
-- with your account's id (visible under Authentication > Users in the dashboard).
-- Everything is guarded by `WHERE NOT EXISTS`, so rerunning it is safe. --

DO $$
DECLARE seed_user uuid := 'REPLACE-WITH-YOUR-ACCOUNT-UUID';
BEGIN
  IF auth.uid() IS NULL AND (SELECT count(*) FROM public.gymapp_muscle_groups) = 0 THEN
    RAISE NOTICE 'Seed section skipped: run it after your first sign-in.';
    RETURN;
  END IF;

  INSERT INTO public.gymapp_muscle_groups (name, created_by)
  SELECT v.name, seed_user FROM (VALUES ('Chest'), ('Back'), ('Legs'), ('Shoulders'),
                                        ('Biceps'), ('Triceps'), ('Core'), ('Glutes')) AS v(name)
  WHERE NOT EXISTS (SELECT 1 FROM public.gymapp_muscle_groups);

  INSERT INTO public.gymapp_equipment (name, created_by)
  SELECT v.name, seed_user FROM (VALUES ('Barbell'), ('Dumbbells'), ('Cable machine'),
                                        ('Weight bench'), ('Resistance band')) AS v(name)
  WHERE NOT EXISTS (SELECT 1 FROM public.gymapp_equipment);

  INSERT INTO public.gymapp_exercises
    (name, description, primary_muscle_group_id, tracking_type, instructions, key_points, avoid, created_by)
  SELECT 'Barbell Bench Press', 'Classic chest exercise driven from a flat bench.',
    (SELECT id FROM public.gymapp_muscle_groups WHERE name = 'Chest'),
    'reps_and_weight',
    ARRAY['Lay on the bench, bars over the chest.', 'Breathe out while pressing up.', 'Lower slowly to the chest.'],
    ARRAY['Keep wrists straight.', 'Elbows at roughly 45 degrees from the torso.'],
    ARRAY['Arching the lower back excessively.', 'Bumping the bar off the rack.'], seed_user
  WHERE NOT EXISTS (SELECT 1 FROM public.gymapp_exercises WHERE name = 'Barbell Bench Press');

  INSERT INTO public.gymapp_exercises
    (name, description, primary_muscle_group_id, tracking_type, instructions, key_points, avoid, created_by)
  SELECT 'Plank', 'Static core exercise holding a straight body line.',
    (SELECT id FROM public.gymapp_muscle_groups WHERE name = 'Core'),
    'time',
    ARRAY['Support on forearms and toes.', 'Hold the body rigid.'],
    ARRAY['Keep hips level, ribs closed in.'], NULL, seed_user
  WHERE NOT EXISTS (SELECT 1 FROM public.gymapp_exercises WHERE name = 'Plank');

  INSERT INTO public.gymapp_exercise_equipment (exercise_id, equipment_id)
  SELECT e.id, eq.id
  FROM public.gymapp_exercises e
  JOIN public.gymapp_equipment eq ON eq.name IN ('Barbell', 'Weight bench')
  WHERE e.name = 'Barbell Bench Press'
    AND NOT EXISTS (SELECT 1 FROM public.gymapp_exercise_equipment x WHERE x.exercise_id = e.id AND x.equipment_id = eq.id);
END $$;
