import type { ReactNode, SelectHTMLAttributes } from 'react'

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  children: ReactNode
}

/** Themed select dropdown matching the Input atom's look and feel. */
export default function Select({ label, children, ...props }: SelectProps) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-muted">{label}</span>
      <div className="relative">
        <select
          {...props}
          className="w-full appearance-none rounded-xl border border-line bg-tile px-3 py-2.5 pr-8 text-sm text-strong outline-none transition-colors focus:border-primary-500"
        >
          {children}
        </select>
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted">
          <path d="M5 8l5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </label>
  )
}
