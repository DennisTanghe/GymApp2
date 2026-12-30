/** Small inline SVG icons (no icon library needed). All inherit currentColor. */

export interface IconProps {
  className?: string
}

const svgProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export function HomeIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5.5 9.8V21h13V9.8" />
    </svg>
  )
}

export function DumbbellIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M4 12h16" />
      <path d="M8.5 8.5v7" />
      <path d="M15.5 8.5v7" />
    </svg>
  )
}

export function UserIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c0-3.7 3-6.5 7.5-6.5s7.5 2.8 7.5 6.5" />
    </svg>
  )
}

export function SunIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5V5" />
      <path d="M12 19v2.5" />
      <path d="M2.5 12H5" />
      <path d="M19 12h2.5" />
      <path d="m4.6 4.6 1.8 1.8" />
      <path d="m17.6 17.6 1.8 1.8" />
      <path d="M4.6 19.4l1.8-1.8" />
      <path d="m17.6 6.4 1.8-1.8" />
    </svg>
  )
}

export function MoonIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}
