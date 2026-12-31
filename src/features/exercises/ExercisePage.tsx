import { useState } from 'react'
import AppShell from '../../ui/layout/AppShell'
import Card from '../../ui/atoms/Card'
import SidePanel from '../../ui/layout/SidePanel'
import IconButton from '../../ui/atoms/IconButton'
import { PlusIcon } from '../../ui/atoms/icons'
import useExercises from './useExercises'
import ExerciseForm from './ExerciseForm'
import ExerciseList from './ExerciseList'
import ImagePanel from './ImagePanel'
import type { ExerciseWithLinks, ExerciseFormData } from './Exercise'
import useMuscleGroups from '../muscle-groups/useMuscleGroups'
import useEquipment from '../equipment/useEquipment'

/** Page for managing exercises: create, update, delete and read. */
export default function ExercisesPage() {
  const { exercises, loading: exLoading, error, create, update, remove, uploadImages, removeImage } = useExercises()
  const { muscleGroups, loading: mgLoading } = useMuscleGroups()
  const { equipment, loading: eqLoading } = useEquipment()
  const [editing, setEditing] = useState<ExerciseWithLinks | null>(null)
  const [panelOpen, setPanelOpen] = useState(false)
  // Which exercise's image panel is open (tracked by id so it follows refreshes).
  const [imageTargetId, setImageTargetId] = useState<string | null>(null)

  if (exLoading || mgLoading || eqLoading) {
    return (
      <AppShell>
        <p className="mt-4 text-sm text-muted">Loading exercises…</p>
      </AppShell>
    )
  }

  const closePanel = () => { setPanelOpen(false); setEditing(null) }

  const handleCreateOrUpdate = async (data: ExerciseFormData): Promise<{ error: string | null }> => {
    if (editing) return update(editing.id, data)
    return create(data)
  }

  const handleDelete = async (item: ExerciseWithLinks): Promise<{ error: string | null }> => {
    const result = await remove(item.id)
    if (!result.error && editing?.id === item.id) closePanel()
    return result
  }

  return (
    <AppShell>
      <header className="flex items-center gap-3">
        <div>
          <h1 className="text-xl font-semibold text-strong">Exercises</h1>
          <p className="mt-0.5 text-sm text-muted">Build your exercise catalog.</p>
        </div>
      </header>

      {error ? (
        <p className="mt-4 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{error}</p>
      ) : null}

      <Card className="mt-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-strong">Your exercises</h2>
          <IconButton label="Add exercise" onClick={() => { setEditing(null); setPanelOpen(true) }}>
            <PlusIcon className="h-4 w-4" />
          </IconButton>
        </div>

        <ExerciseList
          exercises={exercises}
          onEdit={(item) => { setImageTargetId(null); setEditing(item); setPanelOpen(true) }}
          onDelete={handleDelete}
          onImages={(item) => { setPanelOpen(false); setEditing(null); setImageTargetId(item.id) }}
        />
      </Card>

      {panelOpen ? (
        <SidePanel title={editing ? `Editing "${editing.name}"` : 'Add exercise'} onClose={closePanel}>
          <ExerciseForm key={editing?.id ?? 'new'} editing={editing} muscleGroups={muscleGroups} equipment={equipment} onSubmit={handleCreateOrUpdate} onClose={closePanel} />
        </SidePanel>
      ) : null}

      {imageTargetId ? (() => {
        // Re-resolved every render so the panel shows fresh images after each upload/delete.
        const target = exercises.find(ex => ex.id === imageTargetId)
        if (!target) return null
        return (
          <ImagePanel
            exerciseName={target.name}
            images={target.images}
            onUpload={(files, tags) => uploadImages(target.id, files, tags)}
            onDelete={(image) => removeImage(image)}
            onClose={() => setImageTargetId(null)}
          />
        )
      })() : null}
    </AppShell>
  )
}
