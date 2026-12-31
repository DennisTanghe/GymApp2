import { useState } from 'react'
import IconButton, { dangerIconClasses } from '../../ui/atoms/IconButton'
import { PencilIcon, TrashIcon, XIcon, ImageIcon } from '../../ui/atoms/icons'
import { trackingTypeLabel } from './Exercise'
import type { ExerciseWithLinks } from './Exercise'

/** Small helper: images tagged "Muscles being worked" shown inline in the list. */
function musclesWorkedImages(item: ExerciseWithLinks) {
  return item.images.filter(img => img.tags.includes('muscles_being_worked') && img.url)
}

export interface ExerciseListProps {
  exercises: ExerciseWithLinks[]
  onEdit: (item: ExerciseWithLinks) => void
  onDelete: (item: ExerciseWithLinks) => Promise<{ error: string | null }>
  onImages?: (item: ExerciseWithLinks) => void
}

/** Table of exercises with edit and two-step delete per row. */
export default function ExerciseList({ exercises, onEdit, onDelete, onImages }: ExerciseListProps) {
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  if (exercises.length === 0) {
    return <p className="mt-3 rounded-2xl bg-tile px-4 py-6 text-center text-sm text-muted">No exercises yet — add one with the + button above.</p>
  }

  const handleDelete = async (item: ExerciseWithLinks) => {
    setActionError(null)
    const result = await onDelete(item)
    setPendingDeleteId(null)
    if (result.error) setActionError(result.error)
  }

  return (
    <>
      {actionError ? <p className="mb-3 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{actionError}</p> : null}
      <ul className="mt-3 space-y-2.5">
        {exercises.map((item) => {
          const pendingDelete = pendingDeleteId === item.id
          return (
            <li key={item.id} className="flex items-start justify-between gap-3 rounded-2xl bg-tile p-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-strong">{item.name}</p>
                {item.description ? <p className="mt-0.5 text-xs text-muted truncate line-clamp-2">{item.description}</p> : null}
                {/* Inline thumbnails for "Muscles being worked" images */}
                {(() => {
                  const thumbs = musclesWorkedImages(item)
                  return thumbs.length > 0 ? (
                    <div className="mt-2 flex gap-1.5">
                      {thumbs.map(img => (
                        <img
                          key={img.id}
                          src={img.url}
                          alt={`Muscles being worked for ${item.name}`}
                          title="Muscles being worked"
                          loading="lazy"
                          className="h-12 w-12 rounded-lg border border-line object-cover"
                        />
                      ))}
                    </div>
                  ) : null
                })()}

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {/* Primary muscle group highlighted first */}
                  {item.primaryGroupName ? (
                    <span className="rounded-full bg-primary-500 px-2 py-0.5 text-[11px] font-semibold text-white">{item.primaryGroupName}</span>
                  ) : null}
                  <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-accent border border-primary-200">{trackingTypeLabel(item.tracking_type)}</span>
                  {item.secondaryGroupNames.map((name, idx) => (
                    <span key={idx} className="rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-strong border border-line">{name}</span>
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                {/* Dedicated icon button for the image side panel (always available, even with zero images) */}
                {onImages ? (
                  <IconButton label={`Manage images for ${item.name}`} onClick={() => onImages(item)}>
                    <ImageIcon className="h-4 w-4" />
                  </IconButton>
                ) : null}
                {pendingDelete ? (
                  <>
                    <span className="text-xs font-medium text-muted text-center">Delete?</span>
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
