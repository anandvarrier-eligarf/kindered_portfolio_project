import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, ChevronLeft, ChevronRight, LayoutGrid, List, ShieldAlert } from 'lucide-react'
import { useDb } from '../../backend/db'
import { addDays, atTime, dateKey, fmtTime, isSameDay } from '../../backend/time'
import { Button, cn } from '../../components/ui'
import { Empty, MODE_META, PageHeader, Pill, Segmented, STATUS_META, Toggle, useNow } from './kit'
import { bookingEnd, clientLabel, isFlagged, myBookings, myTherapist, shortName, weekStart } from './actions'
import { BookingDrawer, modeKey } from './shared'

const H0 = 8
const H1 = 22
const ROW = 52

export function Schedule() {
  const db = useDb()
  const t = myTherapist(db)
  const nowMs = useNow(30_000)
  const [start, setStart] = useState(() => weekStart(new Date()))
  const [view, setView] = useState<'week' | 'list'>('week')
  const [showCancelled, setShowCancelled] = useState(false)
  const [drawer, setDrawer] = useState<string | null>(null)

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(start, i)), [start])
  const end = addDays(start, 7)
  const av = db.availability.find((a) => a.therapistId === t.id)

  const bookings = useMemo(() => myBookings(db)
    .filter((b) => { const s = new Date(b.start); return s >= start && s < end && (showCancelled || b.status !== 'cancelled') })
    .sort((a, b) => a.start.localeCompare(b.start)), [db, start, end, showCancelled])

  const isThisWeek = isSameDay(start, weekStart(new Date()))
  const range = `${start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${addDays(start, 6).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
  const counts = { total: bookings.filter((b) => b.status !== 'cancelled').length, upcoming: bookings.filter((b) => b.status === 'confirmed').length }

  return (
    <div>
      <PageHeader title="Schedule" sub={`${range} · ${counts.total} sessions · ${counts.upcoming} upcoming`}
        actions={<>
          <div className="flex items-center rounded-lg bg-surface ring-1 ring-sand-200">
            <button aria-label="Previous week" onClick={() => setStart(addDays(start, -7))} className="rounded-l-lg p-2 text-ink-700 hover:bg-sand-50"><ChevronLeft size={16} /></button>
            <button onClick={() => setStart(weekStart(new Date()))} disabled={isThisWeek} className="border-x border-sand-200 px-3 py-1.5 text-sm font-semibold text-ink-900 hover:bg-sand-50 disabled:text-ink-500">Today</button>
            <button aria-label="Next week" onClick={() => setStart(addDays(start, 7))} className="rounded-r-lg p-2 text-ink-700 hover:bg-sand-50"><ChevronRight size={16} /></button>
          </div>
          <span className="hidden md:inline-flex">
            <Segmented size="sm" value={view} onChange={setView} options={[{ value: 'week', label: <span className="inline-flex items-center gap-1"><LayoutGrid size={13} /> Week</span> }, { value: 'list', label: <span className="inline-flex items-center gap-1"><List size={13} /> List</span> }]} />
          </span>
        </>} />

      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-500">
        {(['video', 'audio', 'chat', 'intro'] as const).map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5"><span className={cn('h-2.5 w-2.5 rounded-sm', MODE_META[k].bar)} />{MODE_META[k].label}</span>
        ))}
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-dashed border-sage-500" />Open slot</span>
        <label className="ml-auto inline-flex items-center gap-2 font-medium text-ink-700">
          Show cancelled <Toggle on={showCancelled} onChange={setShowCancelled} label="Show cancelled" />
        </label>
      </div>

      {/* Week grid (tablet/desktop) */}
      <div className={cn('overflow-x-auto rounded-xl bg-surface ring-1 ring-sand-200', view === 'week' ? 'hidden md:block' : 'hidden')}>
        <div className="min-w-[760px]">
          <div className="sticky top-0 z-10 grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-sand-200 bg-surface">
            <span />
            {days.map((d) => {
              const today = isSameDay(d, new Date(nowMs))
              const blocked = av?.blockedDates.includes(dateKey(d))
              return (
                <div key={dateKey(d)} className="border-l border-sand-100 px-2 py-2 text-center">
                  <p className={cn('text-xs font-semibold uppercase tracking-wide', today ? 'text-sage-700' : 'text-ink-500')}>{d.toLocaleDateString('en-IN', { weekday: 'short' })}</p>
                  <p className={cn('mx-auto mt-0.5 grid h-7 w-7 place-items-center rounded-full text-sm font-semibold', today ? 'bg-sage-700 text-white' : 'text-ink-900')}>{d.getDate()}</p>
                  {blocked && <p className="mt-0.5 text-[10px] font-semibold uppercase text-clay-700">Blocked</p>}
                </div>
              )
            })}
          </div>
          <div className="relative grid grid-cols-[56px_repeat(7,minmax(0,1fr))]" style={{ height: (H1 - H0) * ROW }}>
            <div className="relative">
              {Array.from({ length: H1 - H0 }, (_, i) => (
                <span key={i} className="absolute right-2 -translate-y-1/2 text-[11px] tabular-nums text-ink-500" style={{ top: i * ROW }}>
                  {i === 0 ? '' : fmtTime(atTime(new Date(), `${H0 + i}:00`)).replace(':00', '')}
                </span>
              ))}
            </div>
            {days.map((d) => {
              const key = dateKey(d)
              const blocked = av?.blockedDates.includes(key)
              const dayBookings = bookings.filter((b) => isSameDay(b.start, d))
              const taken = new Set(dayBookings.filter((b) => b.status !== 'cancelled').map((b) => fmtTime(b.start)))
              const open = blocked ? [] : (av?.weekly[d.getDay()] ?? []).filter((hhmm) => atTime(d, hhmm).getTime() > nowMs && !taken.has(fmtTime(atTime(d, hhmm))))
              const today = isSameDay(d, new Date(nowMs))
              const nowH = (nowMs - atTime(d, '00:00').getTime()) / 3600000
              return (
                <div key={key} className={cn('relative border-l border-sand-100', blocked && 'bg-[repeating-linear-gradient(135deg,transparent,transparent_6px,rgb(231_222_206/0.45)_6px,rgb(231_222_206/0.45)_12px)]', today && 'bg-sage-50/30')}>
                  {Array.from({ length: H1 - H0 }, (_, i) => <span key={i} className="absolute inset-x-0 border-t border-sand-100" style={{ top: i * ROW }} />)}
                  {open.map((hhmm) => {
                    const [h, m] = hhmm.split(':').map(Number)
                    const top = (h + m / 60 - H0) * ROW
                    if (top < 0) return null
                    return <span key={hhmm} title={`Open slot ${hhmm}`} className="absolute inset-x-1 rounded-md border border-dashed border-sage-200" style={{ top: top + 1, height: (50 / 60) * ROW - 3 }} />
                  })}
                  {dayBookings.map((b) => {
                    const c = db.clients.find((x) => x.id === b.clientId)
                    const s = new Date(b.start)
                    const top = (s.getHours() + s.getMinutes() / 60 - H0) * ROW
                    const mm = MODE_META[modeKey(b)]
                    const faded = b.status === 'cancelled' || b.status === 'no-show' || bookingEnd(b) < nowMs
                    // Side-by-side lanes when sessions overlap (e.g. a double booking).
                    const overlap = dayBookings.filter((x) => new Date(x.start).getTime() < bookingEnd(b) && bookingEnd(x) > s.getTime())
                    const lane = overlap.indexOf(b)
                    const lanes = overlap.length
                    return (
                      <button key={b.id} onClick={() => setDrawer(b.id)}
                        style={{ top: Math.max(0, top) + 1, height: (b.durationMin / 60) * ROW - 3, left: `calc(${(lane / lanes) * 100}% + 4px)`, width: `calc(${100 / lanes}% - 8px)` }}
                        title={`${c ? clientLabel(c) : 'Client'} · ${fmtTime(b.start)} · ${mm.label}`}
                        className={cn('absolute z-[1] overflow-hidden rounded-md py-1 pl-2.5 pr-1 text-left ring-1 transition hover:z-[2] hover:shadow-lift', mm.block, faded && 'opacity-55', b.status === 'cancelled' && 'line-through')}>
                        <span className={cn('absolute inset-y-0 left-0 w-[3px]', mm.bar)} />
                        <span className="flex items-center gap-1 truncate text-xs font-semibold leading-tight">
                          {c && isFlagged(db, c) && <ShieldAlert size={11} className="shrink-0 text-danger" />}
                          <span className="truncate">{c ? shortName(c) : 'Client'}</span>
                        </span>
                        <span className="block truncate text-[11px] leading-tight opacity-80">{fmtTime(b.start)}{b.status === 'no-show' ? ' · no-show' : ''}</span>
                      </button>
                    )
                  })}
                  {today && nowH >= H0 && nowH <= H1 && (
                    <div className="pointer-events-none absolute inset-x-0 z-[3] flex items-center" style={{ top: (nowH - H0) * ROW }}>
                      <span className="-ml-1 h-2 w-2 rounded-full bg-clay-500" /><span className="h-0.5 flex-1 bg-clay-500" />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* List (phones, or when chosen) */}
      <div className={cn(view === 'week' ? 'md:hidden' : '')}>
        {bookings.length === 0 ? (
          <div className="rounded-xl bg-surface ring-1 ring-sand-200">
            <Empty icon={<CalendarDays size={18} />} title="No sessions this week" body="Open more hours so clients can book you." action={<Link to="/therapist/availability"><Button size="sm" variant="secondary">Edit availability</Button></Link>} />
          </div>
        ) : (
          <div className="space-y-4">
            {days.map((d) => {
              const list = bookings.filter((b) => isSameDay(b.start, d))
              if (!list.length) return null
              const today = isSameDay(d, new Date(nowMs))
              return (
                <section key={dateKey(d)}>
                  <h2 className={cn('mb-1.5 text-xs font-semibold uppercase tracking-wide', today ? 'text-sage-700' : 'text-ink-500')}>
                    {today ? 'Today · ' : ''}{d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}
                  </h2>
                  <ul className="divide-y divide-sand-100 overflow-hidden rounded-xl bg-surface ring-1 ring-sand-200">
                    {list.map((b) => {
                      const c = db.clients.find((x) => x.id === b.clientId)
                      const mm = MODE_META[modeKey(b)]
                      return (
                        <li key={b.id}>
                          <button onClick={() => setDrawer(b.id)} className="flex w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-sand-50">
                            <span className={cn('h-9 w-1 shrink-0 rounded-full', mm.bar)} />
                            <span className="w-[74px] shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums text-ink-900">{fmtTime(b.start)}</span>
                            <span className="min-w-0 flex-1">
                              <span className={cn('flex items-center gap-1 truncate text-sm font-medium text-ink-900', b.status === 'cancelled' && 'line-through')}>
                                {c && isFlagged(db, c) && <ShieldAlert size={13} className="shrink-0 text-danger" />}<span className="truncate">{c ? clientLabel(c) : 'Client'}</span>
                              </span>
                              <span className="block text-xs text-ink-500">{mm.label} · {b.durationMin} min</span>
                            </span>
                            <Pill tone={STATUS_META[b.status].tone}>{STATUS_META[b.status].label}</Pill>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )
            })}
          </div>
        )}
      </div>
      <BookingDrawer bookingId={drawer} onClose={() => setDrawer(null)} />
    </div>
  )
}
