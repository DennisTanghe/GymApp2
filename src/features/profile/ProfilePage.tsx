import { useState } from 'react'
import useAuth from '../../hooks/useAuth'
import { supabase } from '../../lib/supabaseClient'
import AppShell from '../../ui/layout/AppShell'
import Card from '../../ui/atoms/Card'
import Button from '../../ui/atoms/Button'

/** Profile screen: account info and sign-out. Theme switching lives in the header. */
export default function ProfilePage() {
  const { user } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    setSigningOut(true)
    await supabase.auth.signOut()
  }

  return (
    <AppShell>
      <header className="mt-2">
        <h1 className="text-2xl font-bold text-strong">Profile</h1>
        <p className="mt-1 text-sm text-muted">Your account and preferences. Use the toggle in the header to switch theme.</p>
      </header>

      <Card className="mt-4 p-5">
        <div className="flex items-center justify-between gap-3 py-2.5 border-b border-line">
          <span className="text-sm text-muted">Email</span>
          <span className="truncate text-sm font-semibold text-strong">{user?.email ?? 'unknown'}</span>
        </div>
      </Card>

      <Button variant="outline" size="lg" disabled={signingOut} onClick={handleSignOut} className="mt-4 w-full">
        {signingOut ? 'Signing out…' : 'Sign out'}
      </Button>
    </AppShell>
  )
}
