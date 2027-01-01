import { Link } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'
import AppShell from '../../ui/layout/AppShell'
import Card from '../../ui/atoms/Card'

interface QuickAction {
  id: string
  label: string
  status: string
  to?: string
}

const QUICK_ACTIONS: QuickAction[] = [
  { id: 'MG', label: 'Muscle groups', status: 'Ready', to: '/muscle-groups' },
  { id: 'EQ', label: 'Equipment', status: 'Ready', to: '/equipment' },
  { id: 'EX', label: 'Exercises', status: 'Ready', to: '/exercises' },
  { id: 'WK', label: 'Workouts', status: 'Ready', to: '/workouts' },
]

export default function DashboardPage() {
  const { user } = useAuth()
  const firstName = (user?.email ?? '').split('@')[0] || 'there'

  return (
    <AppShell>
      <header className="mt-2">
        <h1 className="text-2xl font-bold text-strong">Hello, {firstName} 👋</h1>
        <p className="mt-1 text-sm text-muted">Ready to crush your goals?</p>
      </header>

      <section className="mt-4 rounded-3xl bg-primary-600 p-5 text-white shadow-md">
        <h2 className="text-lg font-semibold">Let's get moving 💪</h2>
        <p className="mt-1 text-sm opacity-80">Log your workouts as you go — sets are saved instantly. Progress rings and stats come with reporting.</p>
      </section>

      <Card className="mt-4 p-5">
        <h2 className="text-lg font-semibold text-strong">Quick actions</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 landscape:grid-cols-4">
          {QUICK_ACTIONS.map((action) => {
            const tile = (
              <div key={action.id} className="rounded-2xl bg-tile p-4 transition-colors hover:border-line">
                <p className="text-sm font-semibold text-strong">{action.label}</p>
                <p className={`mt-1 text-xs ${action.to ? 'text-accent' : 'text-muted'}`}>{action.status}</p>
              </div>
            )
            return action.to
              ? <Link key={action.label} to={action.to} className="block transition-opacity hover:opacity-80">{tile}</Link>
              : tile
          })}
        </div>
      </Card>

      <p className="mt-4 text-xs text-muted">Signed in as {user?.email ?? 'unknown'}</p>
    </AppShell>
  )
}
