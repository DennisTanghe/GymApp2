import { useState } from 'react'
import IconButton, { dangerIconClasses } from '../../ui/atoms/IconButton'
import { PencilIcon, TrashIcon, XIcon } from '../../ui/atoms/icons'
import type { Equipment } from './Equipment'

export interface EquipmentListProps {
  equipment: Equipment[]
  onEdit: (item: Equipment) => void
  onDelete: (item: Equipment) => Promise<{ error: string | null }>
}

/** Table of equipment with edit and two-step delete per row. */
export default function EquipmentList({ equipment, onEdit, onDelete }: EquipmentListProps) {
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  if (equipment.length === 0) {
    return <p className="mt-3 rounded-2xl bg-tile px-4 py-6 text-center text-sm text-muted">No equipment yet — add one with the + button above.</p>
  }

  const handleDelete = async (item: Equipment) => {
    setActionError(null)
    const result = await onDelete(item)
    setPendingDeleteId(null)
    if (result.error) setActionError(result.error)
  }

  return (
    <>
      {actionError ? <p className="mb-3 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{actionError}</p> : null}
      <ul className="mt-3 space-y-2.5">
        {equipment.map((item) => {
          const pendingDelete = pendingDeleteId === item.id
          return (
            <li key={item.id} className="flex items-center justify-between gap-2 rounded-2xl bg-tile p-3.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-strong">{item.name}</p>
                <p className="mt-0.5 text-xs text-muted">Equipment</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {pendingDelete ? (
                  <>
                    <span className="text-xs font-medium text-muted">Delete?</span>
                    <IconButton label={`Confirm delete of ${item.name}`} className={dangerIconClasses} onClick={() => handleDelete(item)}>
                      <TrashIcon className="h-4 w-4" />
                    </IconButton>
                    <IconButton label="Cancel delete" onClick={() => setPendingDeleteId(null)}>
                      <XIcon className="h-4 w-4" />
                    </IconButton>
                  </>
                ) : (
                  <>
                    <IconButton label={`Edit ${item.name}`} onClick={() => onEdit(item)}>
                      <PencilIcon className="h-4 w-4" />
                    </IconButton>
                    <IconButton label={`Delete ${item.name}`} className={dangerIconClasses} onClick={() => setPendingDeleteId(item.id)}>
                      <TrashIcon className="h-4 w-4" />
                    </IconButton>
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
