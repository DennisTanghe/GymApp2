import { useState } from 'react'
import AppShell from '../../ui/layout/AppShell'
import Card from '../../ui/atoms/Card'
import useMuscleGroups from './useMuscleGroups'
import MuscleGroupForm from './MuscleGroupForm'
import MuscleGroupList from './MuscleGroupList'
import type { MuscleGroup } from './MuscleGroup'

/** Page for managing muscle groups: create, update, delete and read. */
export default function MuscleGroupsPage() {
  const { muscleGroups, loading, error, create, update, remove } = useMuscleGroups()
  const [editing, setEditing] = useState<MuscleGroup | null>(null)

  if (loading) {
    return <AppShell><p className="mt-4 text-sm text-muted">Loading muscle groups…</p></AppShell>
  }

  const handleCreateOrUpdate = async (name: string): Promise<{ error: string | null }> => {
    if (editing) {
      return update(editing.id, name)
    }
    return create(name)
  }

  const handleDelete = async (muscleGroup: MuscleGroup): Promise<{ error: string | null }> => {
    const result = await remove(muscleGroup.id)
    if (!result.error && editing?.id === muscleGroup.id) setEditing(null)
    return result
  }

  return (
    <AppShell>
      <header className="mt-2">
        <h1 className="text-2xl font-bold text-strong">Muscle groups</h1>
        <p className="mt-1 text-sm text-muted">Manage the muscle groups that exercises target.</p>
      </header>

      {error ? <p className="mt-4 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{error}</p> : null}

      <Card className="mt-4 p-5">
        <h2 className="text-lg font-semibold text-strong">Your muscle groups</h2>
        <MuscleGroupList
          muscleGroups={muscleGroups}
          onEdit={(muscleGroup) => setEditing(muscleGroup)}
          onDelete={handleDelete}
        />
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="text-lg font-semibold text-strong">
          {editing ? `Editing “${editing.name}”` : 'Add a muscle group'}
        </h2>
        <MuscleGroupForm
          key={editing?.id ?? 'new'}
          editing={editing}
          onSubmit={handleCreateOrUpdate}
          onCancelEdit={() => setEditing(null)}
        />
      </Card>
    </AppShell>
  )
}
