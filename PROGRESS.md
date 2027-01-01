# Progress notes

## Phase 9 (workout logging) — DONE, awaiting your build check
- SQL: `gymapp_workout_sessions.end_time` is now nullable so a session can stay "in progress" until you press End workout; the trigger that enforces set values against the exercise tracking type is unchanged and still guards every insert/update.
- New feature folder `src/features/workouts/`: `Workout.ts` (types, table names, limits, formatting helpers), `useWorkouts.ts` (hook for start/end/edit/delete sessions, add/remove/reorder logged exercises, add/edit/delete sets, remarks editing).
- Exercise reorder uses a three-step move (park on a free temp position → hand over slot → step into the vacated slot) because UNIQUE(workout_session_id, position) would otherwise collide mid-swap.
- Side panels (same pattern as exercises/equipment): SessionFormPanel (start/edit; empty end time keeps session open), SetFormPanel (fields driven by tracking type: reps / seconds + optional weight), ExercisePickerPanel (search the catalog to log an exercise), plus a remarks form for sessions and logged exercises.
- `useExercises` gained `{ withImages: false }` — the picker skips image/tag queries and signed-URL calls since it only needs names.
- New pages: `/workouts` (history list, newest first; start via icon button top-right of card; End workout + delete actions inline) and `/workouts/session/:id` (session log: ordered exercise blocks with chevron reorder buttons, set rows, edit/delete remarks, add sets — all editing through side panels).
- Nav tab and dashboard quick-action now link to /workouts; placeholder "Coming soon" page removed.

## Phase 8 (exercise management) — DONE, awaiting your build check

- New `src/features/exercises/` feature on top of the existing schema (`gymapp_exercises` + junctions
  `gymapp_exercise_secondary_muscle_groups`, `gymapp_exercise_equipment` from Phase 4 — no SQL changes needed):
  - `Exercise.ts` — domain model, `TrackingType` mirror of the enum with labels, bullet-length mirrors.
  - `useExercises.ts` — CRUD hook; fetches exercises and flattens both junction tables + muscle/equipment
    names into `ExerciseWithLinks`; create/update rewrite junction rows after the main write; client-side
    validation (name/description lengths, required primary group, ≤30 bullets, ≤250 chars per bullet) plus
    friendly translations for 23505 duplicate names and RESTRICT-blocked deletes.
  - `ExerciseForm.tsx` — name, description, primary muscle Select, secondary muscle pill chips (primary
    excluded), tracking type Select, three newline-separated textarea bullet lists (Instructions/Key points/
    Avoid), equipment pill chips; opens in the Phase 7 SidePanel, prefilled when editing.
  - `ExerciseList.tsx` — card rows with name, description, tracking-type + muscle pills, two-step delete.

**Exercise images (new this refinement)**

- Private Supabase storage bucket `gymapp-exercise-images` (paths per-user: `userId/...`) with
  read/insert/delete policies in `supabase/setup.sql`; images are tracked in
  `gymapp_exercise_images` + `gymapp_exercise_image_tags`, each image tagged with one or more of:
  `Muscles being worked`, `Start position`, `End position`, `Other`.
- New `ImagePanel.tsx`: slide-in side panel (reuses the SidePanel atom) per exercise, opened via a photo
  icon button on every list row — upload files with tags pre-selected, view/delete existing images,
  empty state with an image icon. Signed URLs (7 days) let thumbnails render from the private bucket.
- `useExercises.ts` gained `uploadImages` (validates tag selection + 10 MB limit, uploads then inserts
  row + tags) and `removeImage`; deleting an exercise also best-effort removes its stored files.
- The list shows inline thumbnails of any image tagged **Muscles being worked** under each exercise.

- Phase 8 refinements (after first build check):
  - The list now shows the **primary muscle group first and highlighted** (solid green pill), followed by
    the tracking type and the secondary groups as neutral chips (`primary_group_name` added to `ExerciseWithLinks`).
- New atoms: `src/ui/atoms/TextArea.tsx`, `Select.tsx` (themed dropdowns matching Input); shared
  `ui/molecules/ChipMultiSelect.tsx` for the pill multi-selects (shared, not feature-specific).
- Route `/exercises` added in `App.tsx`; Dashboard Quick actions now link to it ("Ready").

## Phase 7 (equipment management) — DONE, awaiting your build check

- New `src/features/equipment/` feature mirroring the muscle-groups pattern:
  - `Equipment.ts` — domain model for `gymapp_equipment` (unique 1–50 char name).
  - `useEquipment.ts` — CRUD hook; translates duplicate names (23505) and blocked deletes (23503, RESTRICT FK from `gymapp_exercise_equipment`) into friendly messages.
  - `EquipmentForm.tsx`, `EquipmentList.tsx` (two-step delete), `EquipmentPage.tsx` — same card/pill layout, theme-token based so both themes work.
- Route `/equipment` added in `App.tsx`; Dashboard Quick actions now link to it ("Ready").
- Form UX redesign (applies to muscle groups + equipment): the inline form under the list is gone.
  Shared pieces: `src/ui/atoms/IconButton.tsx` (+ `dangerIconClasses`), new icons `Plus/Pencil/Trash/X`
  in `src/ui/atoms/icons.tsx`, and `src/ui/layout/SidePanel.tsx` (slide-in panel, closes on Escape or
  backdrop click). New form opens via a + icon button top-right of the list card; editing opens the
  same panel prefilled via a pencil icon per row. Forms auto-close after a successful save (`onClose`
  prop), errors stay inside the panel. Delete is two-step with an inline "Delete?" chip per row.

- Landscape responsiveness: `@custom-variant landscape (@media (orientation: landscape))` in index.css;
  AppShell header/main/nav switch from the narrow centered column to full width when held sideways
  (replaces the old lg:max-w-xl desktop cap); dashboard quick actions go 2→4 columns via `landscape:grid-cols-4`.

## Phase 6 (mobile redesign + theme switching)  DONE, awaiting your build check



**Theme engine**

- `src/index.css`: semantic design tokens (`bg-page`, `text-strong`, `text-muted`, `bg-card`, `border-line`, `bg-tile`) defined for light mode and fully overridden under `[data-theme="dark"]` on the root element. Emerald primary kept in both themes (adjusted shades so text stays readable).

- `ThemeToggle` (sun/moon button) lives in the AppShell header on every logged-in screen; choice saved to `localStorage["gymapp-theme"]`. Light is the default when nothing is stored.

- Inline script in `index.html` applies the stored theme before first paint, so dark users never see a light flash.



**Mobile app shell**

- AppShell redesigned: sticky header + fixed bottom navigation with 4 tabs (Home, Workouts, Progress, Profile), active-tab accent color, small screens supported.

- New routes: `/profile` (real page), `/workouts` and `/progress` (placeholder "Coming soon" pages tied to Phase 9 / reporting).

- Hash routing preserved.



**Screens redesigned mobile-first**

- LoginPage: logo tile, segmented Sign in/Sign up pill switch, card layout, ThemeToggle reachable pre-login.

- DashboardPage: greeting from email, hero banner card, Quick-actions grid (Muscle groups live; Equipment Phase 7, Exercises Phase 8, Workouts Phase 9).

- MuscleGroupsPage/List/Form: card sections, rounded pill rows with inline Edit/Delete (two-step confirm), themed alert boxes.

- New ProfilePage: account email row + full-width Sign out button.



**Remaining roadmap** (unchanged): ~~Phase 7~~ ~~Phase 8~~ ~~Phase 9~~ done — next: Phase 10 history & reporting (progress charts, PR-style summaries, streaks).

## Phase 9 UX revamp — DONE (total weight + dedicated exercise page)
- **Total weight**: every session in the Workouts list shows `Σ x kg` alongside its date/duration chips; SessionLogPage also shows a per-exercise `Σ` under each logged exercise.
- **Session screen slimmed down**: no more side panels for sets or remarks — each exercise row is clickable and opens the new full-page exercise view (row still shows name, remarks, set labels, delete + reorder buttons). "Add exercise" picker now navigates straight to the new page once a catalog exercise is picked.
- **New `SessionExercisePage`** at `/workouts/session/:sessionId/exercise/:loggedExerciseId`: single image carousel + tabbed Instructions/Key points/Avoid in portrait; images side by side in landscape (3 columns) with the info in 3 columns. Remarks and each fully filled set row save on focus loss — no submit buttons. New rows are created inline: fill every field, leave the row, the set is added.

