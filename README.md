# Gym App

A single-page web application to manage exercises and log workout sessions.
The app runs entirely in the browser and is deployed as static files on GitHub Pages.
All backend services (database, file storage, authentication) are provided by [Supabase](https://supabase.com).

## Tech stack

| Concern | Choice |
| --- | --- |
| Framework | React 19 with TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS (primary: Emerald, secondary: Slate) |
| Data fetching | TanStack Query (client-side only, no backend server) |
| Forms & validation | react-hook-form + Zod |
| Database / Storage / Auth | Supabase |
| Hosting | GitHub Pages (static build output) |

## Project structure

- `src/ui` - atomic design system: atoms, molecules, organisms, templates and pages.
  Components are built to be reusable and contain no business logic.
- `src/features` - domain-driven feature folders (`muscles`, `equipment`, `exercises`,
  `workouts`, `auth`) with domain-specific components, hooks, models and API code.
- `src/lib` - shared infrastructure: Supabase client, environment variables and constants.
- `supabase/setup.sql` - the database script for Phase 4 (tables, RLS policies, storage bucket, seed data).

Each component, model and hook lives in its own file.

## Domain model

### Muscle groups & equipment

Managed independently (create / read / update / delete).

### Exercise

- name (max 100 characters)
- description (max 250 characters)
- 1 primary muscle group and 1 or more secondary muscle groups
- tracking type: `reps`, `reps and weight`, `time`, `time and weight`
- instructions, key points and avoid-lists: bullet point lists of text,
  max 250 characters per bullet point
- linked images with an optional tag:
  `Muscles being worked`, `Start position`, `End position`, `Other`

### Workout session (parent)

- name (max 100 characters), remarks (max 250 characters), date, start time, end time

### Workout exercise (child of a session)

Links to an existing exercise; has its own order and remarks.

### Workout set (child of a workout exercise)

Has its own order and measurements depending on the tracking type:
reps and/or seconds plus **one numeric weight value**
(e.g. `12 reps x 60 kg` or `60 seconds x 5 kg`).

Deleted muscle groups / equipment are never silently orphaned:
foreign keys use `ON DELETE RESTRICT`, so referenced rows cannot be deleted.

## Roadmap (phases)

1. **Project setup** - Vite + React + TypeScript scaffold, README *(done)*
2. **App design and theming** - Tailwind CSS v4 with Emerald primary / Slate secondary *(done)*
3. **Authentication via Supabase** - email/password login with session guard *(done)*
4. **Supabase database** - tables with `gymapp_` prefix, per-user ownership + RLS policies, storage bucket and demo seed data *(done)*
5. Management of muscle groups *(done)*
6. **Mobile app redesign + light/dark theming** *(next up, moved before equipment)* - mobile-first redesign of all screens with theme switching; see design direction below
7. Management of equipment
8. Management of exercises
9. Logging workouts: start a session, add exercises, add sets
10. Workout history / reporting + reuse an existing workout as a new session

## Design direction: mobile first

The app is primarily used on a smartphone and on a tablet, so every screen must be designed
mobile-first and should look more like a mobile app than a website. The current pages are already
clickable on phones, but this redesign will give the whole app an app-like feel, inspired by modern
fitness UI kits (dashboard home screen with greeting + progress ring, workout detail screens with a
large "Start Workout" button, card-based lists), while keeping the project's colors:
**Emerald as primary / Slate as secondary**.

Key elements to build:

- Light theme is the default; additionally a dark theme with a toggle button, and the choice is stored in localStorage so it survives refreshes
- Theming uses semantic color tokens (CSS variables) that change per theme, instead of hard-coded colors on every component

Then the app-like shell:

- Bottom tab navigation (e.g. Home / Workouts / History / Profile) instead of top nav, with the active tab highlighted
- Card-based layouts, big touch-friendly buttons and pill-style segmented tabs
- A greeting dashboard screen: weekly progress ring, stat cards, quick actions
- Screen stack feel: detail screens pushed on top with a back button; modals/sheets for forms
- Tablet gets a two-column / larger-card layout of the same design rather than a separate design

Phase 10 is scheduled as phase 6 (before equipment management) so every later screen is built
directly in its final form instead of being reworked afterwards - only three screens exist today.

## Authentication (Phase 3, done)

Login uses Supabase Auth with email/password. Sessions are kept by the Supabase client
in browser storage, so refreshes and revisits stay signed in until the user signs out.

| Route | Purpose |
| --- | --- |
| `#/login` | Sign-in / sign-up page (protected routes redirect here) |
| `#/dashboard` | Placeholder landing page after login; shows the signed-in email with a *Sign out* button |

Routing uses React Router's hash routing so deep links keep working on GitHub Pages
without any server-side rewrites.

### Environment variables

The Supabase project URL and publishable (anon) key are supplied via `.env`:

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_your-key
```

- `.env` is git-ignored; copy `.env.example` to `.env` and fill in real values.
- A local `.env` file is already configured for this machine.
- Because the publishable key is designed for client-side use, baking it into the build
  bundle does not expose private data — row-level security (Phase 4) protects rows,
  and RLS policies will deny access without an authenticated user.
- When deploying via GitHub Actions later, pass `VITE_SUPABASE_URL` /
  `VITE_SUPABASE_ANON_KEY` as workflow environment variables or repository secrets
  (the `.env` file is not committed, so the CI build needs them there).


## Database (Phase 4, done)

All tables are prefixed with `gymapp_` and are created by [`supabase/setup.sql`](supabase/setup.sql),
which you run once in the Supabase dashboard under **SQL Query → New query → Run**:

| Table | Purpose |
| --- | --- |
| `gymapp_muscle_groups`, `gymapp_equipment` | Look-up lists (owned per user) |
| `gymapp_exercises` (+ secondary muscle groups and equipment joins, images + image tags) | Exercise library |
| `gymapp_workout_sessions` (+ exercises, sets) | Logged workout sessions |

Ownership model: the four top-level tables (`gymapp_muscle_groups`, `gymapp_equipment`,
`gymapp_exercises`, `gymapp_workout_sessions`) carry a `created_by uuid` column that references
`auth.users`. Child tables inherit access from their parent. Row-level security on every table
limits each signed-in user to their own rows only - the app is single-owner today, but no data
would leak if a second account ever existed.

Images live in the private `gymapp-exercise-images` storage bucket; uploads go to
`<user-id>/...` paths so the storage policy keeps every user's files isolated from each other.

The optional seed section at the bottom of the script inserts a few muscle groups,
equipment and exercises. Replace `REPLACE-WITH-YOUR-ACCOUNT-UUID` with your account id
(visible under **Authentication → Users**) before running it, or skip that part if you
prefer an empty database.

### Setting up weights later (60 kg per set)
Workout sets store `weight_kg numeric(6,2)` - one number per set, so a logged set is
like *60 kg × 12 reps*. If plate math or fractional plates become relevant in the UI,
no schema change is needed; only the form validation would change.

## Deployment

The app is built with `npm run build`; the contents of `dist/` are published to GitHub Pages at
https://dennistanghe.github.io/GymApp.
The Vite `base` option points to `/GymApp/`; adjust it in `vite.config.ts` if the repository is renamed.
Since `.env` is not committed, provide `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
via CI environment variables when building on GitHub Actions (see Authentication above).

## Development notes

- Requires Node.js LTS (installed as v26.x). Run `npm install` first, then
  `npm run dev` for the dev server or `npm run build` for a production build.
