import type { ButtonHTMLAttributes } from 'react'

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name; shown as tooltip and read by screen readers. */
  label: string
}

const base = 'inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors disabled:opacity-50 disabled:pointer-events-none text-muted hover:bg-tile hover:text-strong'

/** Tailwind classes for destructive icon buttons; compose with the component via `className`. */
export const dangerIconClasses =
  'text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/40 hover:text-red-500'

/** Round icon-only button; always needs an accessible `label`. */
export default function IconButton({ label, className, type = 'button', ...props }: IconButtonProps) {
  const classes = `${base} ${className ?? ''}`.trim()
  return <button type={type} aria-label={label} title={label} className={classes} {...props} />
}
