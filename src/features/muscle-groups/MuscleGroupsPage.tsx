import { useState } from 'react'
import AppShell from '../../ui/layout/AppShell'
import Card from '../../ui/atoms/Card'
import SidePanel from '../../ui/layout/SidePanel'
import IconButton from '../../ui/atoms/IconButton'
import { PlusIcon } from '../../ui/atoms/icons'
import useMuscleGroups from './useMuscleGroups'
import MuscleGroupForm from './MuscleGroupForm'
import MuscleGroupList from './MuscleGroupList'
import type { MuscleGroup } from './MuscleGroup'

/** Page for managing muscle groups: create, update, delete and read. */
export default function MuscleGroupsPage() {
  const { muscleGroups, loading, error, create, update, remove } = useMuscleGroups()
  const [editing, setEditing] = useState<MuscleGroup | null>(null)
  const [panelOpen, setPanelOpen] = useState(false)

  if (loading) {
    return (
      <AppShell>
        <p className="mt-4 text-sm text-muted">Loading muscle groups…</p>
      </AppShell>
    )
  }

  const closePanel = () => {
    setPanelOpen(false)
    setEditing(null)
  }

  const handleCreateOrUpdate = async (name: string): Promise<{ error: string | null }> => {
    if (editing) return update(editing.id, name)
    return create(name)
  }

  const handleDelete = async (muscleGroup: MuscleGroup): Promise<{ error: string | null }> => {
    const result = await remove(muscleGroup.id)
    if (!result.error && editing?.id === muscleGroup.id) closePanel()
    return result
  }

  return (
    <AppShell>
      <header className="flex items-center gap-3">
        <div>
          <h1 className="text-xl font-semibold text-strong">Muscle Groups</h1>
          <p className="mt-0.5 text-sm text-muted">Organize exercises by muscle group.</p>
        </div>
      </header>

      {error ? (
        <p className="mt-4 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{error}</p>
      ) : null}

      <Card className="mt-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-strong">Your muscle groups</h2>
          <IconButton label="Add muscle group" onClick={() => { setEditing(null); setPanelOpen(true) }}>
            <PlusIcon className="h-4 w-4" />
          </IconButton>
        </div>

        <MuscleGroupList muscleGroups={muscleGroups} onEdit={(muscleGroup) => { setEditing(muscleGroup); setPanelOpen(true) }} onDelete={handleDelete} />
      </Card>

      {panelOpen ? (
        <SidePanel title={editing ? `Editing "${editing.name}"` : 'Add muscle group'} onClose={closePanel}>
          <MuscleGroupForm key={editing?.id ?? 'new'} editing={editing} onSubmit={handleCreateOrUpdate} onClose={closePanel} />
        </SidePanel>
      ) : null}
    </AppShell>
  )
}
