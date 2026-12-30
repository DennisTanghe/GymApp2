import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()

  if (loading) {
    return <main className="flex min-h-svh items-center justify-center bg-page text-muted">Loading session…</main>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}
