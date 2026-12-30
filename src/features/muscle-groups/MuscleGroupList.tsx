import { useState } from 'react'
import Button from '../../ui/atoms/Button'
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
    return <p className="mt-3 rounded-2xl bg-tile px-4 py-6 text-center text-sm text-muted">No muscle groups yet — add one with the button below.</p>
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
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" size="sm" onClick={() => onEdit(muscleGroup)}>
                  Edit
                </Button>
                {pendingDelete ? (
                  <Button variant="danger" size="sm" onClick={() => handleDelete(muscleGroup)}>
                    Confirm delete?
                  </Button>
                ) : (
                  <Button variant="danger" size="sm" onClick={() => setPendingDeleteId(muscleGroup.id)}>
                    Delete
                  </Button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </>
  )
}
