import { useEffect, useMemo, useState } from 'react'
import { CalendarOff, CalendarPlus, Info, X } from 'lucide-react'
import { delay, useDb } from '../../backend/db'
import { nextAvailable } from '../../backend/actions'
import { dateKey, fmtDayTime, isSameDay } from '../../backend/time'
import { Button, cn } from '../../components/ui'
import { inputCls, PageHeader, Panel, Segmented, Spinner, Toggle, useToast } from './kit'
import { myBookings, myTherapist, setAcceptingNew, setBlockedDates, setWeekly } from './actions'

const DAYS = [1, 2, 3, 4, 5, 6, 0] // Mon..Sun
const DAY_LABEL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function times(step: 30 | 60) {
  const out: string[] = []
  for (let m = 7 * 60; m <= 21 * 60 + (step === 30 ? 30 : 0); m += step) out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`)
  return out
}

const fmt12 = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return `${((h + 11) % 12) + 1}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`
}

export function AvailabilityPage() {
  const db = useDb()
  const t = myTherapist(db)
  const toast = useToast()
  const av = db.availability.find((a) => a.therapistId === t.id)
  const [draft, setDraft] = useState<Record<number, string[]>>(() => av?.weekly ?? {})
  const [step, setStep] = useState<'30' | '60'>('60')
  const [saving, setSaving] = useState(false)
  const [newDate, setNewDate] = useState('')
  const [dragVal, setDragVal] = useState<boolean | null>(null)

  // Reset the draft when switching therapist or when saved data changes elsewhere.
  const savedKey = JSON.stringify(av?.weekly ?? {})
  useEffect(() => { setDraft(av?.weekly ?? {}) }, [t.id, savedKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const up = () => setDragVal(null)
    window.addEventListener('mouseup', up)
    return () => window.removeEventListener('mouseup', up)
  }, [])

  const dirty = JSON.stringify(normalise(draft)) !== JSON.stringify(normalise(av?.weekly ?? {}))
  const rows = useMemo(() => {
    const base = times(step === '30' ? 30 : 60)
    // In 60-min view, keep rows for any existing half-hour starts so nothing is hidden.
    const extra = Object.values(draft).flat().filter((x) => !base.includes(x))
    return [...new Set([...base, ...extra])].sort()
  }, [step, draft])
  const total = Object.values(draft).reduce((s, v) => s + v.length, 0)
  const next = useMemo(() => nextAvailable(db, t.id), [db, t.id])

  const toggle = (day: number, hhmm: string, value?: boolean) => {
    setDraft((d) => {
      const cur = new Set(d[day] ?? [])
      const on = value ?? !cur.has(hhmm)
      if (on) cur.add(hhmm); else cur.delete(hhmm)
      return { ...d, [day]: [...cur].sort() }
    })
  }

  const save = async () => {
    setSaving(true)
    await delay(700)
    setWeekly(t.id, draft)
    setSaving(false)
    toast('Availability saved. Clients see the new times straight away.')
  }

  const blocked = av?.blockedDates ?? []
  const addBlock = () => {
    if (!newDate) return
    if (blocked.includes(newDate)) { toast('That date is already blocked', { tone: 'info' }); return }
    setBlockedDates(t.id, [...blocked, newDate])
    const clash = myBookings(db).filter((b) => b.status === 'confirmed' && dateKey(b.start) === newDate).length
    toast(clash ? `Date blocked. You still have ${clash} session${clash > 1 ? 's' : ''} that day: reschedule them from Schedule.` : 'Date blocked. No new bookings can be made that day.', { tone: clash ? 'info' : 'success' })
    setNewDate('')
  }
  const removeBlock = (d: string) => {
    const before = blocked
    setBlockedDates(t.id, blocked.filter((x) => x !== d))
    toast(`${prettyDate(d)} unblocked`, { action: { label: 'Undo', onClick: () => setBlockedDates(t.id, before) } })
  }

  return (
    <div className="pb-16">
      <PageHeader title="Availability" sub="Weekly hours that clients can book. Changes apply to new bookings only."
        actions={<Segmented size="sm" value={step} onChange={setStep} options={[{ value: '60', label: '60 min' }, { value: '30', label: '30 min' }]} />} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title={`Weekly hours · ${total} slots`} bodyClass="p-0"
          action={<button onClick={() => setDraft({})} disabled={!total} className="text-xs font-semibold text-ink-500 hover:text-danger disabled:opacity-40">Clear all</button>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] select-none border-collapse text-sm">
              <thead>
                <tr>
                  <th className="w-20" />
                  {DAYS.map((d) => (
                    <th key={d} className="px-1 py-2 text-xs font-semibold uppercase tracking-wide text-ink-500">
                      <button onClick={() => setDraft((x) => ({ ...x, [d]: (x[d]?.length ? [] : times(60).filter((h) => h >= '10:00' && h <= '18:00')) }))}
                        className="rounded px-1.5 py-0.5 hover:bg-sand-100" title={draft[d]?.length ? 'Clear this day' : 'Fill 10 AM – 6 PM'}>
                        {DAY_LABEL[d]} <span className="font-normal normal-case text-ink-500">({draft[d]?.length ?? 0})</span>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((hhmm) => (
                  <tr key={hhmm}>
                    <td className="whitespace-nowrap pr-2 text-right text-xs tabular-nums text-ink-500">{fmt12(hhmm)}</td>
                    {DAYS.map((d) => {
                      const on = draft[d]?.includes(hhmm) ?? false
                      return (
                        <td key={d} className="p-0.5">
                          <button
                            aria-pressed={on} aria-label={`${DAY_LABEL[d]} ${fmt12(hhmm)}`}
                            onMouseDown={(e) => { e.preventDefault(); setDragVal(!on); toggle(d, hhmm, !on) }}
                            onMouseEnter={() => { if (dragVal !== null) toggle(d, hhmm, dragVal) }}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(d, hhmm) } }}
                            className={cn('h-7 w-full rounded-md text-[11px] font-semibold transition-colors',
                              on ? 'bg-sage-600 text-white hover:bg-sage-700' : 'bg-sand-50 text-transparent ring-1 ring-inset ring-sand-200 hover:bg-sage-50 hover:text-sage-700')}>
                            {on ? fmt12(hhmm).replace(' AM', '').replace(' PM', '') : '+'}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="flex items-center gap-1.5 border-t border-sand-200 px-4 py-2.5 text-xs text-ink-500"><Info size={13} /> Click or drag to toggle. Each slot is a 50-minute session start. Click a day name to fill or clear it.</p>
        </Panel>

        <div className="space-y-5">
          <Panel title="New clients">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-ink-900">Accepting new clients</p>
                <p className="mt-0.5 text-sm text-ink-500">{av?.acceptingNew ? 'You appear in match results for new clients.' : 'Only existing clients can book you.'}</p>
              </div>
              <Toggle label="Accepting new clients" on={!!av?.acceptingNew} onChange={(v) => {
                setAcceptingNew(t.id, v)
                toast(v ? 'You\u2019re open to new clients' : 'Closed to new clients. Existing clients can still book.', { action: { label: 'Undo', onClick: () => setAcceptingNew(t.id, !v) } })
              }} />
            </div>
            <div className="mt-4 rounded-lg bg-sand-50 px-3 py-2.5 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Clients will see</p>
              <p className="mt-0.5 font-medium text-ink-900">{next ? `Next available: ${fmtDayTime(next.iso)}` : 'No open slots in the next 14 days'}</p>
            </div>
          </Panel>

          <Panel title="Blocked dates">
            <div className="flex gap-2">
              <label htmlFor="block-date" className="sr-only">Date to block</label>
              <input id="block-date" type="date" value={newDate} min={dateKey(new Date())} onChange={(e) => setNewDate(e.target.value)} className={cn(inputCls, 'flex-1')} />
              <Button size="sm" variant="secondary" disabled={!newDate} onClick={addBlock} className="h-10 rounded-lg"><CalendarPlus size={15} /> Block</Button>
            </div>
            {blocked.length === 0 ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-ink-500"><CalendarOff size={15} /> No dates blocked. Add holidays or leave here.</p>
            ) : (
              <ul className="mt-3 space-y-1.5">
                {blocked.map((d) => (
                  <li key={d} className="flex items-center justify-between rounded-lg bg-sand-50 px-3 py-2 text-sm">
                    <span className="font-medium text-ink-900">{prettyDate(d)}{isSameDay(`${d}T00:00:00`, new Date()) && <span className="ml-1.5 text-xs text-ink-500">(today)</span>}</span>
                    <button onClick={() => removeBlock(d)} aria-label={`Unblock ${prettyDate(d)}`} className="rounded p-1 text-ink-500 hover:bg-sand-200 hover:text-ink-900"><X size={14} /></button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      {/* Save bar */}
      <div className={cn('fixed inset-x-0 bottom-16 z-20 flex justify-center px-4 transition-all duration-300 md:bottom-6', dirty ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0')}>
        <div className="flex items-center gap-3 rounded-full bg-ink-900 py-1.5 pl-4 pr-1.5 text-sm text-white shadow-lift">
          Unsaved changes
          <button onClick={() => setDraft(av?.weekly ?? {})} disabled={saving} className="rounded-full px-3 py-1.5 font-semibold text-white/80 hover:bg-white/10">Discard</button>
          <button onClick={save} disabled={saving} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 font-semibold text-ink-900 hover:bg-sage-50">{saving && <Spinner size={13} />} Save</button>
        </div>
      </div>
    </div>
  )
}

function normalise(w: Record<number, string[]>) {
  return Object.fromEntries(Object.entries(w).filter(([, v]) => v.length).map(([k, v]) => [k, [...v].sort()]).sort())
}

function prettyDate(key: string) {
  return new Date(`${key}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}
