import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import useAuth from '../../hooks/useAuth'
import Button from '../../ui/atoms/Button'
import Input from '../../ui/atoms/Input'
import ThemeToggle from '../../ui/atoms/ThemeToggle'
import { DumbbellIcon } from '../../ui/atoms/icons'

type AuthMode = 'signin' | 'signup'

export default function LoginPage() {
  const { user } = useAuth()
  const [mode, setMode] = useState<AuthMode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [needsConfirmation, setNeedsConfirmation] = useState(false)

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  const switchMode = (next: AuthMode) => {
    setMode(next)
    setError(null)
    setNeedsConfirmation(false)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)

    if (mode === 'signin') {
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
      if (signInError) setError(signInError.message)
    } else {
      const { error: signUpError, data } = await supabase.auth.signUp({ email, password })
      if (signUpError) {
        setError(signUpError.message)
      } else if (!data.session) {
        // Email confirmation is required before the account becomes usable.
        setNeedsConfirmation(true)
      }
    }

    setBusy(false)
  }

  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center bg-page px-4 py-10">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>

      <div className="w-full max-w-sm rounded-3xl border border-line bg-card p-6 shadow-md">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-600 text-white">
          <DumbbellIcon className="h-7 w-7" />
        </span>
        <h1 className="mt-3 text-xl font-bold text-strong">Gym App</h1>
        <p className="mt-1 text-sm text-muted">
          {mode === 'signin' ? 'Sign in to manage your workouts.' : 'Create an account to get started.'}
        </p>

        <div className="mt-5 flex rounded-full bg-tile p-1" role="group" aria-label="Authentication mode">
          {(['signin', 'signup'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              className={`flex-1 rounded-full py-2 text-sm font-semibold transition-colors ${
                mode === m ? 'bg-primary-600 text-white' : 'text-muted hover:text-strong'
              }`}
            >
              {m === 'signin' ? 'Sign in' : 'Sign up'}
            </button>
          ))}
        </div>

        <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength={8} />

          {error && <p role="alert" className="rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
          {needsConfirmation && (
            <p className="rounded-2xl bg-primary-100 px-3 py-2 text-sm text-primary-800 dark:bg-primary-900/40 dark:text-primary-200">
              Your account needs email confirmation. Check your inbox, confirm, then sign in.
            </p>
          )}

          <Button type="submit" variant="primary" size="lg" disabled={busy} className="w-full">
            {mode === 'signin' ? (busy ? 'Signing in…' : 'Sign in') : busy ? 'Creating account…' : 'Sign up'}
          </Button>
        </form>
      </div>
    </main>
  )
}
