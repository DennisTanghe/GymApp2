# Progress notes

## Phase 6 (mobile redesign + theme switching) — DONE, awaiting your build check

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

**Remaining roadmap** (unchanged): Phase 7 equipment management, Phase 8 exercises, Phase 9 workout logging, Phase 10 history/reporting.
