import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import ThemeToggle from '../atoms/ThemeToggle'
import { DumbbellIcon, HomeIcon, ListIcon, UserIcon } from '../atoms/icons'

export interface AppShellProps {
  children: ReactNode
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Home', Icon: HomeIcon },
  { to: '/workouts', label: 'Workouts', Icon: ListIcon },
  { to: '/muscle-groups', label: 'Muscles', Icon: DumbbellIcon },
  { to: '/profile', label: 'Profile', Icon: UserIcon },
] as const

/** App-like shell: slim header with theme toggle and a fixed bottom tab bar. */
export default function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-svh bg-page">
      <header className="sticky top-0 z-10 border-b border-line bg-card">
        <div className="mx-auto flex max-w-md items-center gap-3 px-4 py-3 landscape:max-w-none">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-primary-600 text-white">
            <DumbbellIcon className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold text-strong">Gym App</span>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* pb-24 leaves room for the fixed bottom navigation on small screens. */}
      <main className="mx-auto w-full max-w-md px-4 pt-4 pb-24 landscape:max-w-none">{children}</main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-card">
        <div className="mx-auto flex max-w-md items-stretch gap-1 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] landscape:max-w-none">
          {NAV_ITEMS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-[0.68rem] font-medium transition-colors ${
                  isActive ? 'bg-tile text-accent' : 'text-muted hover:text-strong'
                }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
