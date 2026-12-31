import { useState, type FormEvent } from 'react'
import Button from '../../ui/atoms/Button'
import Input from '../../ui/atoms/Input'
import TextArea from '../../ui/atoms/TextArea'
import Select from '../../ui/atoms/Select'
import ChipMultiSelect from '../../ui/molecules/ChipMultiSelect'
import type { MuscleGroup } from '../muscle-groups/MuscleGroup'
import type { Equipment } from '../equipment/Equipment'
import { TRACKING_TYPES, trackingTypeLabel } from './Exercise'
import type { ExerciseWithLinks, TrackingType, ExerciseFormData } from './Exercise'

export interface ExerciseFormProps {
  editing: ExerciseWithLinks | null
  muscleGroups: MuscleGroup[]
  equipment: Equipment[]
  onSubmit: (data: ExerciseFormData) => Promise<{ error: string | null }>
  onClose?: () => void
}

/** Create/edit form for exercises with full field set. */
export default function ExerciseForm({ editing, muscleGroups, equipment, onSubmit, onClose }: ExerciseFormProps) {
  const onPrimaryChange = (nextId: string) => {
    setPrimaryMuscleId(nextId)
    // The new primary must never linger in the secondary list.
    setSecondaryIds((prev) => prev.filter((id) => id !== nextId))
  }

  const [name, setName] = useState(editing?.name ?? '')
  const [description, setDescription] = useState(editing?.description ?? '')
  const [primaryMuscleId, setPrimaryMuscleId] = useState(editing?.primary_muscle_group_id || '')
  const [trackingType, setTrackingType] = useState<TrackingType>(editing?.tracking_type || 'reps')
  const [instructionsText, setInstructionsText] = useState(editing ? editing.instructions.join('\n') : '')
  const [keyPointsText, setKeyPointsText] = useState(editing ? editing.key_points.join('\n') : '')
  const [avoidText, setAvoidText] = useState(editing ? editing.avoid.join('\n') : '')
  const [secondaryIds, setSecondaryIds] = useState<string[]>(editing?.secondaryMuscleGroupIds || [])
  const [equipmentIds, setEquipmentIds] = useState<string[]>(editing?.equipmentIds || [])
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    const data: ExerciseFormData = {
      name, description,
      primary_muscle_group_id: primaryMuscleId,
      tracking_type: trackingType,
      instructions: instructionsText.split('\n').map(s => s.trim()).filter(Boolean),
      key_points: keyPointsText.split('\n').map(s => s.trim()).filter(Boolean),
      avoid: avoidText.split('\n').map(s => s.trim()).filter(Boolean),
      secondaryMuscleGroupIds: secondaryIds,
      equipmentIds,
    }
    const result = await onSubmit(data)
    setSubmitting(false)
    setError(result.error)
    if (!result.error && onClose) onClose()
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
      <Input label="Name" value={name} maxLength={100} placeholder="e.g. Bench Press" disabled={submitting} onChange={(e) => setName(e.target.value)} autoFocus />

      <TextArea label="Description" value={description} maxLength={250} rows={3} placeholder="Optional description…" disabled={submitting} onChange={(e) => setDescription(e.target.value)} />

      <Select label="Primary muscle group" value={primaryMuscleId} disabled={submitting} onChange={(e) => onPrimaryChange(e.target.value)}>
        <option value="">Choose…</option>
        {muscleGroups.map(mg => <option key={mg.id} value={mg.id}>{mg.name}</option>)}
      </Select>

      <ChipMultiSelect
        label="Secondary muscle groups"
        options={muscleGroups.filter(mg => mg.id !== primaryMuscleId).map(mg => ({ id: mg.id, label: mg.name }))}
        value={secondaryIds}
        onChange={setSecondaryIds}
      />

      <Select label="Tracking type" value={trackingType} disabled={submitting} onChange={(e) => setTrackingType(e.target.value as TrackingType)}>
        {TRACKING_TYPES.map(tt => <option key={tt} value={tt}>{trackingTypeLabel(tt)}</option>)}
      </Select>

      <TextArea label="Instructions (one per line)" value={instructionsText} rows={4} placeholder={'Step 1…\nStep 2…'} disabled={submitting} onChange={(e) => setInstructionsText(e.target.value)} />

      <TextArea label="Key points (one per line)" value={keyPointsText} rows={3} placeholder={'Form cue…\nSafety tip…'} disabled={submitting} onChange={(e) => setKeyPointsText(e.target.value)} />

      <TextArea label="Avoid (one per line)" value={avoidText} rows={3} placeholder={"Don't do this…"} disabled={submitting} onChange={(e) => setAvoidText(e.target.value)} />

      <ChipMultiSelect
        label="Equipment"
        options={equipment.map(eq => ({ id: eq.id, label: eq.name }))}
        value={equipmentIds}
        onChange={setEquipmentIds}
      />

      {error ? <p className="rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{error}</p> : null}

      <div>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
          {editing ? 'Save changes' : 'Add exercise'}
        </Button>
      </div>
    </form>
  )
}
