import { useState } from 'react'
import IconButton, { dangerIconClasses } from '../../ui/atoms/IconButton'
import { PencilIcon, TrashIcon, XIcon } from '../../ui/atoms/icons'
import type { MuscleGroup } from './MuscleGroup'

export interface MuscleGroupListProps {
  muscleGroups: MuscleGroup[]
  onEdit: (muscleGroup: MuscleGroup) => void
  onDelete: (muscleGroup: MuscleGroup) => Promise<{ error: string | null }>
}

/** Table of muscle groups with edit and two-step delete per row. */
export default function MuscleGroupList({ muscleGroups, onEdit, onDelete }: MuscleGroupListProps) {
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  if (muscleGroups.length === 0) {
    return <p className="mt-3 rounded-2xl bg-tile px-4 py-6 text-center text-sm text-muted">No muscle groups yet — add one with the + button above.</p>
  }

  const handleDelete = async (muscleGroup: MuscleGroup) => {
    setActionError(null)
    const result = await onDelete(muscleGroup)
    setPendingDeleteId(null)
    if (result.error) setActionError(result.error)
  }

  return (
    <>
      {actionError ? <p className="mb-3 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{actionError}</p> : null}
      <ul className="mt-3 space-y-2.5">
        {muscleGroups.map((muscleGroup) => {
          const pendingDelete = pendingDeleteId === muscleGroup.id
          return (
            <li key={muscleGroup.id} className="flex items-center justify-between gap-2 rounded-2xl bg-tile p-3.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-strong">{muscleGroup.name}</p>
                <p className="mt-0.5 text-xs text-muted">Muscle group</p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {pendingDelete ? (
                  <>
                    <span className="text-xs font-medium text-muted">Delete?</span>
                    <IconButton label={`Confirm delete of ${muscleGroup.name}`} className={dangerIconClasses} onClick={() => handleDelete(muscleGroup)}>
                      <TrashIcon className="h-4 w-4" />
                    </IconButton>
                    <IconButton label="Cancel delete" onClick={() => setPendingDeleteId(null)}>
                      <XIcon className="h-4 w-4" />
                    </IconButton>
                  </>
                ) : (
                  <>
                    <IconButton label={`Edit ${muscleGroup.name}`} onClick={() => onEdit(muscleGroup)}>
                      <PencilIcon className="h-4 w-4" />
                    </IconButton>
                    <IconButton label={`Delete ${muscleGroup.name}`} className={dangerIconClasses} onClick={() => setPendingDeleteId(muscleGroup.id)}>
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
