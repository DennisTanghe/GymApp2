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
export function PlusIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  )
}

export function PencilIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M4.5 19.5h3L20 7l-3-3L4.5 16.5z" />
      <path d="m14 10 3 3" />
    </svg>
  )
}

export function TrashIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M10 11v5" />
      <path d="M14 11v5" />
    </svg>
  )
}

export function XIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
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

/** Three stacked lines; used as the Workouts tab icon. */
export function ListIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
    </svg>
  )
}

export function ChevronUpIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="m6 15 6-6 6 6" />
    </svg>
  )
}

export function ChevronDownIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="m6 9l6 6 6-6" />
    </svg>
  )
}

/** Left arrow used for back navigation. */
export function ArrowLeftIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </svg>
  )
}

export function ImageIcon({ className }: IconProps) {
  return (
    <svg {...svgProps} className={className}>
      <rect x="3" y="5" width="18" height="14" rx="2" ry="2" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="M7 18l2.5-2.5 2 1.5 3-3.5L16 15l4 3" />
    </svg>
  )
}
