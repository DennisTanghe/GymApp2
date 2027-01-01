/**
 * Full-page view for one logged exercise inside a session (Phase 9 UX revamp).
 * Portrait orientation shows a single image carousel with tabbed info beneath;
 * landscape orientation shows three images side by side with the info in three columns.
 * Remarks and each fully filled set row save on focus loss - no submit button needed.
 */
import { useRef, useState } from 'react'
import TextArea from '../../ui/atoms/TextArea'
import { Link, useNavigate, useParams } from 'react-router-dom'
import AppShell from '../../ui/layout/AppShell'
import Card from '../../ui/atoms/Card'
import IconButton, { dangerIconClasses } from '../../ui/atoms/IconButton'
import { ArrowLeftIcon, PlusIcon, TrashIcon } from '../../ui/atoms/icons'
import useWorkouts from './useWorkouts'
import { validateSetValues, REMARKS_MAX_LENGTH, SET_REPS_MAX, SET_SECONDS_MAX, SET_WEIGHT_LIMIT } from './Workout'
import type { SetValues } from './Workout'
import useExercises from '../exercises/useExercises'
import { imageTagLabel, trackingTypeLabel } from '../exercises/Exercise'

const CELL_CLASS = 'w-full rounded-xl border border-line bg-tile px-2 py-1.5 text-sm text-strong outline-none transition-colors focus:border-primary-500'

const parseNum = (raw: string): number | null => {
  const n = parseFloat(raw)
  return Number.isFinite(n) ? n : null
}

/** Sort catalog images: muscles first, then start/end position, untagged last. */
const TAG_ORDER: Record<string, number> = { muscles_being_worked: 0, start_position: 1, end_position: 2, other: 3 }

/** Bulleted info block shared by the landscape 3-column grid and the portrait tab panel. */
function BulletBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="min-w-0">
      <h3 className="text-xs font-bold uppercase tracking-wide text-muted">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-1.5 text-sm text-muted">&mdash;</p>
      ) : (
        <ul className="mt-1.5 space-y-1 text-sm text-strong">
          {items.map(bullet => <li key={bullet} className="flex gap-2"><span aria-hidden>&bull;</span>{bullet}</li>)}
        </ul>
      )}
    </div>
  )
}
export default function SessionExercisePage() {
  const { sessionId, loggedExerciseId } = useParams()
  const navigate = useNavigate()
  const { sessions, loading, error: loadError, updateSet, removeSet, updateExerciseRemarks, addSet } = useWorkouts()
  // Catalog details (info + images) live in the exercise catalog.
  const { exercises: catalog, loading: catalogLoading } = useExercises()

  const [imgIndex, setImgIndex] = useState(0)
  const [tab, setTab] = useState<'instructions' | 'key_points' | 'avoid'>('instructions')
  const [remarksError, setRemarksError] = useState<string | null>(null)
  const [setHint, setSetHint] = useState<string | null>(null)
  const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map())

  if (loading || catalogLoading) {
    return <AppShell><p className="mt-4 text-sm text-muted">Loading exercise…</p></AppShell>
  }
  const session = sessions.find(s => s.id === sessionId)
  const logged = session?.exercises.find(ex => ex.id === loggedExerciseId)
  const catalogEx = catalog.find(ex => ex.id === logged?.exercise_id)

  if (!session || !logged) {
    return (
      <AppShell>
        <p className="mt-4 text-sm text-muted">{loadError ?? 'That exercise is not part of this session.'}</p>
        <Link to="/workouts" className="mt-3 inline-block text-sm font-medium text-accent">Back to workout history</Link>
      </AppShell>
    )
  }

  const trackingType = logged.tracking_type
  const needsWeight = trackingType === 'reps_and_weight' || trackingType === 'time_and_weight'
  const orderedImages = catalogEx ? [...catalogEx.images].sort((a, b) => (TAG_ORDER[a.tags[0] ?? ''] ?? 4) - (TAG_ORDER[b.tags[0] ?? ''] ?? 4)) : []

  // Remarks save on focus loss when unchanged or invalid.
  const handleRemarksBlur = async () => {
    const el = document.getElementById('session-exercise-remarks') as HTMLTextAreaElement | null
    if (!el) return
    const trimmed = el.value.trim()
    setRemarksError(null)
    if (trimmed === (logged.remarks ?? '') || trimmed.length > REMARKS_MAX_LENGTH) return
    const result = await updateExerciseRemarks(logged.id, trimmed)
    if (result.error) setRemarksError(result.error)
  }

  // A set row saves on focus loss once every field is filled and valid.
  const readRow = (rowKey: string): SetValues => {
    const get = (field: string) => inputRefs.current.get(`${rowKey}:${field}`)?.value ?? ''
    return { reps: parseNum(get('reps')), seconds: parseNum(get('seconds')), weight_kg: parseNum(get('weight')) }
  }

  const handleRowBlur = async (rowKey: string) => {
    setSetHint(null)
    const values = readRow(rowKey)
    const invalid = validateSetValues(trackingType, values)
    if (invalid) return // incomplete or invalid row — wait for the user to fill it in
    if (!rowKey.startsWith('new-')) {
      const result = await updateSet(rowKey, trackingType, values)
      if (result.error) setSetHint(result.error)
      return
    }
    const result = await addSet(logged.id, trackingType, values)
    if (result.error) { setSetHint(result.error); return }
    // The row is now a real set — clear the fresh inputs so they don't double-insert.
    inputRefs.current.forEach((el, key) => { if (key.startsWith(`${rowKey}:`)) el.value = '' })
  }
  const primaryLabel = trackingType === 'time' || trackingType === 'time_and_weight' ? 'Seconds' : 'Reps'

  return (
    <AppShell>
      <Card className="p-4">
        <div className="flex items-center gap-3">
          <IconButton label="Back to session" onClick={() => navigate(`/workouts/session/${session.id}`)}>
            <ArrowLeftIcon className="h-5 w-5" />
          </IconButton>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold text-strong">{logged.name}</p>
            <p className="text-xs text-muted">Tracking type: {trackingTypeLabel(trackingType)}</p>
          </div>
        </div>

        {/* Images: three side by side in portrait, one carousel in landscape */}
        {orderedImages.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No images for this exercise.</p>
        ) : null}

        <div className="mt-3 hidden landscape:grid grid-cols-3 gap-2">
          {orderedImages.map(img => (
            <figure key={img.id} className="overflow-hidden rounded-2xl bg-tile">
              {img.url ? <img src={img.url} alt="" className="aspect-square w-full object-cover" /> : null}
              <figcaption className="px-1.5 py-1 text-[10px] font-medium text-muted">{img.tags[0] ? imageTagLabel(img.tags[0]) : 'Untitled'}</figcaption>
            </figure>
          ))}
        </div>

        {orderedImages.length > 0 ? (
          <div className="landscape:hidden">
            <figure className="overflow-hidden rounded-2xl bg-tile">
              {orderedImages[imgIndex % orderedImages.length].url ? <img src={orderedImages[imgIndex % orderedImages.length].url} alt="" className="max-h-72 w-full object-cover" /> : null}
              <figcaption className="px-3 py-1.5 text-xs font-medium text-muted">{imageTagLabel(orderedImages[imgIndex % orderedImages.length].tags[0] ?? 'other')}</figcaption>
            </figure>
            <div className="mt-2 flex items-center justify-center gap-4">
              <button type="button" aria-label="Previous image" onClick={() => setImgIndex((imgIndex + orderedImages.length - 1) % orderedImages.length)} className="h-8 w-8 rounded-full bg-tile text-strong">‹</button>
              <span className="text-xs font-medium text-muted">{(imgIndex % orderedImages.length) + 1} / {orderedImages.length}</span>
              <button type="button" aria-label="Next image" onClick={() => setImgIndex((imgIndex + 1) % orderedImages.length)} className="h-8 w-8 rounded-full bg-tile text-strong">›</button>
            </div>
          </div>
        ) : null}

        {/* Info: three columns in landscape, tabbed panel in portrait */}
        {catalogEx ? (
          <div className="mt-4 hidden landscape:grid grid-cols-3 gap-3">
            <BulletBlock title="Instructions" items={catalogEx.instructions} />
            <BulletBlock title="Key points" items={catalogEx.key_points} />
            <BulletBlock title="Avoid" items={catalogEx.avoid} />
          </div>
        ) : null}

        {catalogEx ? (
          <div className="landscape:hidden">
            <div className="flex gap-1 rounded-2xl bg-tile p-1" role="tablist">
              {(['instructions', 'key_points', 'avoid'] as const).map(key => (
                <button key={key} type="button" role="tab" onClick={() => setTab(key)} aria-selected={tab === key}
                  className={`flex-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${tab === key ? 'bg-card text-strong' : 'text-muted'}`}>
                  {key === 'instructions' ? 'Instructions' : key === 'key_points' ? 'Key points' : 'Avoid'}
                </button>
              ))}
            </div>
            <div className="mt-2 rounded-2xl bg-tile p-3">
              <BulletBlock title="" items={tab === 'instructions' ? catalogEx.instructions : tab === 'key_points' ? catalogEx.key_points : catalogEx.avoid} />
            </div>
          </div>
        ) : null}
        {/* Remarks — saved on focus loss */}
        <div className="mt-4">
          <TextArea id="session-exercise-remarks" label="Remarks" rows={2} defaultValue={logged.remarks ?? ''} placeholder="Optional notes for this exercise…" maxLength={REMARKS_MAX_LENGTH} onBlur={handleRemarksBlur} />
          {remarksError ? <p className="mt-1 text-xs font-medium text-danger">{remarksError}</p> : null}
        </div>

        {/* Sets — editable right on this page; a filled row saves on focus loss */}
        <div className="mt-4">
          <h3 className="text-sm font-bold text-strong">Sets</h3>
          {logged.sets.map((set, i) => (
            <div key={set.id} className="mt-2 flex items-center gap-2 rounded-2xl bg-tile p-2.5">
              <span className="w-6 shrink-0 text-xs font-semibold text-muted">{i + 1}</span>
              {trackingType === 'time' || trackingType === 'time_and_weight' ? (
                <input aria-label={`Seconds for set ${i + 1}`} type="number" min={1} max={SET_SECONDS_MAX} defaultValue={set.seconds ?? ''} placeholder="Seconds" className={CELL_CLASS} ref={el => { if (el) inputRefs.current.set(`${set.id}:seconds`, el); else inputRefs.current.delete(`${set.id}:seconds`) }} onBlur={() => handleRowBlur(set.id)} />
              ) : (
                <input aria-label={`Reps for set ${i + 1}`} type="number" min={1} max={SET_REPS_MAX} defaultValue={set.reps ?? ''} placeholder="Reps" className={CELL_CLASS} ref={el => { if (el) inputRefs.current.set(`${set.id}:reps`, el); else inputRefs.current.delete(`${set.id}:reps`) }} onBlur={() => handleRowBlur(set.id)} />
              )}
              {needsWeight ? (
                <input aria-label={`Weight in kg for set ${i + 1}`} type="number" step="0.5" min={0} max={SET_WEIGHT_LIMIT} defaultValue={set.weight_kg != null ? String(Number(set.weight_kg)) : ''} placeholder="kg" className={CELL_CLASS} ref={el => { if (el) inputRefs.current.set(`${set.id}:weight`, el); else inputRefs.current.delete(`${set.id}:weight`) }} onBlur={() => handleRowBlur(set.id)} />
              ) : null}
              <button type="button" aria-label={`Delete set ${i + 1}`} onClick={() => removeSet(set.id)} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-danger">
                <TrashIcon className="h-4 w-4" />
              </button>
            </div>
          ))}

          {/* Fresh row: fills in every field and leaves it, the set is created */}
          <div className="mt-2 flex items-center gap-2 rounded-2xl border border-line bg-card p-2.5">
            <PlusIcon className="h-4 w-4 shrink-0 text-muted" />
            {trackingType === 'time' || trackingType === 'time_and_weight' ? (
              <input aria-label="Seconds for new set" type="number" min={1} max={SET_SECONDS_MAX} placeholder="Seconds" className={CELL_CLASS} ref={el => { if (el) inputRefs.current.set('new-row:seconds', el); else inputRefs.current.delete('new-row:seconds') }} onBlur={() => handleRowBlur('new-row')} />
            ) : (
              <input aria-label="Reps for new set" type="number" min={1} max={SET_REPS_MAX} placeholder="Reps" className={CELL_CLASS} ref={el => { if (el) inputRefs.current.set('new-row:reps', el); else inputRefs.current.delete('new-row:reps') }} onBlur={() => handleRowBlur('new-row')} />
            )}
            {needsWeight ? (
              <input aria-label="Weight in kg for new set" type="number" step="0.5" min={0} max={SET_WEIGHT_LIMIT} placeholder="kg" className={CELL_CLASS} ref={el => { if (el) inputRefs.current.set('new-row:weight', el); else inputRefs.current.delete('new-row:weight') }} onBlur={() => handleRowBlur('new-row')} />
            ) : null}
          </div>
          {setHint ? <p className="mt-2 text-xs font-medium text-danger">{setHint}</p> : null}
        </div>
      </Card>
    </AppShell>
  )
}
