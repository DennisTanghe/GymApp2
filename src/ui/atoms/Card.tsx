import type { ReactNode } from 'react'

export interface CardProps {
  className?: string
  children: ReactNode
}

/** Rounded card surface shared by all screens; theme colors come from tokens. */
export default function Card({ className, children }: CardProps) {
  return (
    <section className={`rounded-3xl border border-line bg-card shadow-sm ${className ?? ''}`.trim()}>
      {children}
    </section>
  )
}
