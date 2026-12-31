import { useEffect } from 'react'
import type { ReactNode } from 'react'
import IconButton from '../atoms/IconButton'
import { XIcon } from '../atoms/icons'

export interface SidePanelProps {
  title: string
  onClose: () => void
  children: ReactNode
}

/** Slide-in panel docked to the right; full-width sheet on small screens. */
export default function SidePanel({ title, onClose, children }: SidePanelProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" onClick={onClose} aria-label="Close panel" className="absolute inset-0 bg-black/40" />
      <aside className="relative z-10 h-full w-full overflow-y-auto border-line bg-card p-5 shadow-xl sm:rounded-l-3xl">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-strong">{title}</h2>
          <IconButton label="Close" onClick={onClose}>
            <XIcon className="h-4 w-4" />
          </IconButton>
        </div>
        {children}
      </aside>
    </div>
  )
}
