import { useState, useRef } from 'react'
import Button from '../../ui/atoms/Button'
import IconButton, { dangerIconClasses } from '../../ui/atoms/IconButton'
import { TrashIcon, XIcon, ImageIcon } from '../../ui/atoms/icons'
import ChipMultiSelect from '../../ui/molecules/ChipMultiSelect'
import SidePanel from '../../ui/layout/SidePanel'
import type { ExerciseImageData, ImageTag } from './Exercise'
import { IMAGE_TAGS, imageTagLabel } from './Exercise'

export interface ImagePanelProps {
  exerciseName: string
  images: ExerciseImageData[]
  onUpload: (files: File[], tags: ImageTag[]) => Promise<{ error: string | null }>
  onDelete: (image: ExerciseImageData) => Promise<{ error: string | null }>
  onClose: () => void
}

/** Slide-in panel to manage an exercise's images: upload, tag, and delete. */
export default function ImagePanel({ exerciseName, images, onUpload, onDelete, onClose }: ImagePanelProps) {
  const [selectedTags, setSelectedTags] = useState<ImageTag[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setActionError(null)
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    const result = await onUpload(files, selectedTags)
    if (result.error) setActionError(result.error)
    // Reset input so the same file can be uploaded again
    e.target.value = ''
  }

  const handleDelete = async (image: ExerciseImageData) => {
    setActionError(null)
    const result = await onDelete(image)
    setPendingDeleteId(null)
    if (result.error) setActionError(result.error)
  }

  return (
    <SidePanel title={`Images for ${exerciseName}`} onClose={onClose}>
      {actionError ? <p className="mb-3 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{actionError}</p> : null}

      {/* Upload section */}
      <div className="mb-5">
        <p className="mb-2 text-sm font-medium text-muted">Upload new images</p>
        <ChipMultiSelect
          label="Tags to apply"
          options={IMAGE_TAGS.map(tag => ({ id: tag, label: imageTagLabel(tag) }))}
          value={selectedTags}
          // ChipMultiSelect works with plain string ids; ImageTag is a literal union of them.
          onChange={(ids) => setSelectedTags(ids as ImageTag[])}
        />
        <div className="mt-3">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={selectedTags.length === 0}
            className="hidden"
          />
          {selectedTags.length === 0 ? (
            <p className="text-xs text-muted">Select at least one tag first.</p>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => fileInputRef.current?.click()}
              disabled={selectedTags.length === 0}
            >
              Choose files & upload
            </Button>
          )}
        </div>
      </div>

      {/* Existing images */}
      {images.length > 0 ? (
        <>
          <p className="mb-2 text-sm font-medium text-muted">Current images</p>
          <ul className="space-y-3">
            {images.map((img) => {
              const pendingDelete = pendingDeleteId === img.id
              return (
                <li key={img.id} className="rounded-2xl bg-tile p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {/* Image preview */}
                      <img src={img.url} alt="Exercise image" className="mb-2 max-h-48 rounded-lg border border-line" />
                      {/* Tags as pills */}
                      <div className="flex flex-wrap gap-1.5">
                        {img.tags.map(tag => (
                          <span key={tag} className="rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-strong border border-line">{imageTagLabel(tag)}</span>
                        ))}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      {pendingDelete ? (
                        <>
                          <span className="text-xs font-medium text-muted text-center">Delete?</span>
                          <IconButton label="Confirm delete" className={dangerIconClasses} onClick={() => handleDelete(img)}>
                            <TrashIcon className="h-4 w-4" />
                          </IconButton>
                          <IconButton label="Cancel delete" onClick={() => setPendingDeleteId(null)}>
                            <XIcon className="h-4 w-4" />
                          </IconButton>
                        </>
                      ) : (
                        <IconButton label="Delete image" className={dangerIconClasses} onClick={() => setPendingDeleteId(img.id)}>
                          <TrashIcon className="h-4 w-4" />
                        </IconButton>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <ImageIcon className="h-10 w-10 text-subtle" />
          <p className="text-sm text-muted">No images yet — upload one above.</p>
        </div>
      )}
    </SidePanel>
  )
}

