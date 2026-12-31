import { useState, type FormEvent } from 'react'
import Button from '../../ui/atoms/Button'
import Input from '../../ui/atoms/Input'
import type { MuscleGroup } from './MuscleGroup'
import { MUSCLE_GROUP_NAME_MAX_LENGTH } from './MuscleGroup'

export interface MuscleGroupFormProps {
  /** When set, the form edits this muscle group instead of creating a new one. */
  editing: MuscleGroup | null
  onSubmit: (name: string) => Promise<{ error: string | null }>
  /** Called after a successful submit; closes the surrounding side panel. */
  onClose?: () => void
}

/** Create/edit form for a single muscle group name. */
export default function MuscleGroupForm({ editing, onSubmit, onClose }: MuscleGroupFormProps) {
  const [name, setName] = useState(editing?.name ?? '')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    const result = await onSubmit(name)
    setSubmitting(false)
    setError(result.error)
    if (!result.error && onClose) onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3">
      <Input
        label="Name"
        value={name}
        maxLength={MUSCLE_GROUP_NAME_MAX_LENGTH}
        placeholder="e.g. Chest"
        disabled={submitting}
        onChange={(event) => setName(event.target.value)}
        autoFocus
      />

      {error ? <p className="rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{error}</p> : null}

      <div>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
          {editing ? 'Save changes' : 'Add muscle group'}
        </Button>
      </div>
    </form>
  )
}
