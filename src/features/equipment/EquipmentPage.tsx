import { useState } from 'react'
import AppShell from '../../ui/layout/AppShell'
import Card from '../../ui/atoms/Card'
import SidePanel from '../../ui/layout/SidePanel'
import IconButton from '../../ui/atoms/IconButton'
import { PlusIcon } from '../../ui/atoms/icons'
import useEquipment from './useEquipment'
import EquipmentForm from './EquipmentForm'
import EquipmentList from './EquipmentList'
import type { Equipment } from './Equipment'

/** Page for managing equipment: create, update, delete and read. */
export default function EquipmentPage() {
  const { equipment, loading, error, create, update, remove } = useEquipment()
  const [editing, setEditing] = useState<Equipment | null>(null)
  const [panelOpen, setPanelOpen] = useState(false)

  if (loading) {
    return (
      <AppShell>
        <p className="mt-4 text-sm text-muted">Loading equipment…</p>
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

  const handleDelete = async (item: Equipment): Promise<{ error: string | null }> => {
    const result = await remove(item.id)
    if (!result.error && editing?.id === item.id) closePanel()
    return result
  }

  return (
    <AppShell>
      <header className="flex items-center gap-3">
        <div>
          <h1 className="text-xl font-semibold text-strong">Equipment</h1>
          <p className="mt-0.5 text-sm text-muted">Manage the gear you train with.</p>
        </div>
      </header>

      {error ? (
        <p className="mt-4 rounded-2xl bg-red-100 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{error}</p>
      ) : null}

      <Card className="mt-4 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-strong">Your equipment</h2>
          <IconButton label="Add equipment" onClick={() => { setEditing(null); setPanelOpen(true) }}>
            <PlusIcon className="h-4 w-4" />
          </IconButton>
        </div>

        <EquipmentList equipment={equipment} onEdit={(item) => { setEditing(item); setPanelOpen(true) }} onDelete={handleDelete} />
      </Card>

      {panelOpen ? (
        <SidePanel title={editing ? `Editing "${editing.name}"` : 'Add equipment'} onClose={closePanel}>
          <EquipmentForm key={editing?.id ?? 'new'} editing={editing} onSubmit={handleCreateOrUpdate} onClose={closePanel} />
        </SidePanel>
      ) : null}
    </AppShell>
  )
}
