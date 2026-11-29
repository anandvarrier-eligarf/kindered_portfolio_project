import { useMemo, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, CalendarDays, CircleCheck, Clock, MessageSquare, NotebookPen, ShieldAlert, Users, Video, Wallet } from 'lucide-react'
import { useDb } from '../../backend/db'
import { THERAPIST_SHARE } from '../../backend/actions'
import { addDays, fmtAgo, fmtDay, fmtTime, isSameDay, startOfDay } from '../../backend/time'
import type { Booking } from '../../backend/types'
import { CONCERNS } from '../../data/concerns'
import { Button, cn, rupees } from '../../components/ui'
import { ClientAvatar, Empty, MODE_META, Panel, Pill, RISK_META, useNow } from './kit'
import {
  bookingEnd, canJoin, clientLabel, grossFor, isFlagged, myBookings, myClients, myTherapist, NOTE_SLA_HOURS, openCrisisFor, shortName, weekStart,
} from './actions'
import { BookingDrawer, modeKey } from './shared'

function greeting(h: number) {
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export function fmtCountdown(mins: number) {
  if (mins <= 0) return 'now'
  if (mins < 60) return `${mins} min`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

export function caseloadTone(pct: number) {
  return pct > 85 ? { label: 'Over capacity', cls: 'text-danger', bar: 'bg-danger' }
    : pct > 75 ? { label: 'Near capacity', cls: 'text-warning', bar: 'bg-warning' }
      : { label: 'Healthy', cls: 'text-success', bar: 'bg-success' }
}

export function Today() {
  const db = useDb()
  const t = myTherapist(db)
  const nowMs = useNow(15_000)
  const nav = useNavigate()
  const [drawer, setDrawer] = useState<string | null>(null)

  const data = useMemo(() => {
    const mine = myBookings(db)
    const today = mine.filter((b) => isSameDay(b.start, new Date(nowMs)) && b.status !== 'cancelled').sort((a, b) => a.start.localeCompare(b.start))
    const upcoming = mine.filter((b) => b.status === 'confirmed' && bookingEnd(b) > nowMs).sort((a, b) => a.start.localeCompare(b.start))
    const ws = weekStart(nowMs).getTime()
    const we = addDays(ws, 7).getTime()
    const week = mine.filter((b) => { const s = new Date(b.start).getTime(); return s >= ws && s < we && (b.status === 'confirmed' || b.status === 'completed') })
    const notes = db.notes.filter((n) => n.therapistId === t.id && !n.signedAt)
    const bookingById = new Map(db.bookings.map((b) => [b.id, b]))
    const overdue = notes.filter((n) => { const b = bookingById.get(n.bookingId); return b && nowMs - bookingEnd(b) > NOTE_SLA_HOURS * 3600000 }).length
    const unreadMsgs = db.messages.filter((m) => m.therapistId === t.id && m.from === 'client' && !m.readByTherapist)
    const threads = [...new Set(unreadMsgs.map((m) => m.clientId))]
    const m0 = new Date(nowMs); m0.setDate(1); m0.setHours(0, 0, 0, 0)
    const month = mine.filter((b) => b.status === 'completed' && new Date(b.start) >= m0)
    const monthNet = Math.round(month.reduce((s, b) => s + grossFor(b), 0) * THERAPIST_SHARE)
    const clients = myClients(db)
    const active = clients.filter((c) => mine.some((b) => b.clientId === c.id && (b.status === 'confirmed' || nowMs - new Date(b.start).getTime() < 30 * 86400000)))
    const alerts = clients.filter((c) => isFlagged(db, c))
    return { today, next: upcoming[0], week, notes, overdue, unreadMsgs, threads, monthNet, monthCount: month.length, active, alerts, bookingById }
  }, [db, nowMs, t.id])

  const first = t.name.replace('Dr. ', '').split(' ')[0]
  const caseTone = caseloadTone(t.caseload)
  const remaining = data.today.filter((b) => b.status === 'confirmed' && bookingEnd(b) > nowMs).length

  return (
    <div>
      <div className="mb-5">
        <p className="text-sm text-ink-500">{new Date(nowMs).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })} · IST</p>
        <h1 className="mt-0.5 font-serif text-2xl text-ink-900 md:text-[28px]">{greeting(new Date(nowMs).getHours())}, {first}</h1>
        <p className="mt-1 text-sm text-ink-500">
          {data.today.length === 0 ? 'No sessions today.' : `${data.today.length} session${data.today.length > 1 ? 's' : ''} today${remaining ? `, ${remaining} still to go` : ', all done'}.`}
          {data.notes.length > 0 && <> {data.notes.length} note{data.notes.length > 1 ? 's' : ''} waiting for your signature.</>}
        </p>
      </div>

      {/* Stats */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Stat icon={<CalendarDays size={16} />} label="Sessions this week" value={String(data.week.length)}
          sub={`${data.week.filter((b) => b.status === 'completed').length} done · ${data.week.filter((b) => b.status === 'confirmed').length} upcoming`} to="/therapist/schedule" />
        <Stat icon={<NotebookPen size={16} />} label="Notes to sign" value={String(data.notes.length)}
          sub={data.overdue ? <span className="font-semibold text-danger">{data.overdue} past 48 h</span> : 'All within 48 h'} to="/therapist/notes" tone={data.overdue ? 'danger' : undefined} />
        <Stat icon={<MessageSquare size={16} />} label="Unread messages" value={String(data.unreadMsgs.length)}
          sub={data.threads.length ? `${data.threads.length} thread${data.threads.length > 1 ? 's' : ''}` : 'Inbox zero'} to="/therapist/messages" />
        <Stat icon={<Users size={16} />} label="Caseload" value={`${t.caseload}%`}
          sub={<span className="flex items-center gap-2"><span className={cn('font-semibold', caseTone.cls)}>{caseTone.label}</span> · {data.active.length} active</span>}
          bar={{ pct: t.caseload, cls: caseTone.bar }} to="/therapist/clients" />
        <Stat icon={<Wallet size={16} />} label="Earned this month" value={rupees(data.monthNet)} sub={`${data.monthCount} sessions · ${Math.round(THERAPIST_SHARE * 100)}% share`} to="/therapist/earnings" className="col-span-2 sm:col-span-1" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          <NextSession b={data.next} nowMs={nowMs} onOpen={setDrawer} />
          <Panel title="Today" action={<Link to="/therapist/schedule" className="text-xs font-semibold text-sage-700 hover:underline">Open schedule</Link>} bodyClass="p-0">
            <Timeline bookings={data.today} nowMs={nowMs} onOpen={setDrawer} />
          </Panel>
        </div>

        <div className="min-w-0 space-y-5">
          <Panel title={<span className="inline-flex items-center gap-1.5"><ShieldAlert size={14} className={data.alerts.length ? 'text-danger' : ''} /> Safety alerts</span>} bodyClass="p-0">
            {data.alerts.length === 0 ? (
              <Empty icon={<CircleCheck size={18} />} title="No safety flags" body="Clients with an open crisis flag or elevated risk appear here." />
            ) : (
              <ul className="divide-y divide-sand-100">
                {data.alerts.map((c) => {
                  const open = openCrisisFor(db, c.id)
                  const last = db.crises.filter((x) => x.clientId === c.id).sort((a, b) => b.at.localeCompare(a.at))[0]
                  return (
                    <li key={c.id}>
                      <Link to={`/therapist/clients/${c.id}`} className={cn('flex gap-3 px-4 py-3 hover:bg-sand-50', open && 'bg-danger-soft/40')}>
                        <ClientAvatar c={c} size={34} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-semibold text-ink-900">{shortName(c)}</span>
                            <Pill tone={RISK_META[c.risk].tone}>{RISK_META[c.risk].label}</Pill>
                          </div>
                          <p className="mt-0.5 text-xs text-ink-500">
                            {open ? <span className="font-semibold text-danger">Open {open.source} flag · {fmtAgo(open.at)} · {open.status}</span>
                              : last ? `Last flag resolved ${fmtAgo(last.log[last.log.length - 1]?.at ?? last.at)}${last.assignee ? ` by ${last.assignee.replace(' (on-duty)', '')}` : ''}`
                                : 'Risk level set by clinician'}
                          </p>
                          {(open ?? last) && <p className="mt-1 line-clamp-2 text-xs text-ink-700">&ldquo;{(open ?? last)!.excerpt}&rdquo;</p>}
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Waiting on you" bodyClass="p-0">
            {data.threads.length === 0 && data.notes.length === 0 ? (
              <Empty icon={<CircleCheck size={18} />} title="All caught up" body="New messages and unsigned notes will show here." />
            ) : (
              <ul className="divide-y divide-sand-100">
                {data.threads.map((cid) => {
                  const c = db.clients.find((x) => x.id === cid)
                  const m = data.unreadMsgs.filter((x) => x.clientId === cid).sort((a, b) => b.at.localeCompare(a.at))[0]
                  if (!c) return null
                  return (
                    <li key={cid}>
                      <button onClick={() => nav(`/therapist/messages/${cid}`)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-sand-50">
                        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-clay-50 text-clay-700"><MessageSquare size={14} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2"><span className="truncate text-sm font-semibold text-ink-900">{shortName(c)}</span><span className="shrink-0 text-xs text-ink-500">{fmtAgo(m.at)}</span></span>
                          <span className="line-clamp-1 text-sm text-ink-500">{m.text}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
                {[...data.notes].sort((a, b) => (data.bookingById.get(a.bookingId)?.start ?? '').localeCompare(data.bookingById.get(b.bookingId)?.start ?? '')).slice(0, 3).map((n) => {
                  const c = db.clients.find((x) => x.id === n.clientId)
                  const b = data.bookingById.get(n.bookingId)
                  if (!c || !b) return null
                  const hrsLeft = Math.round((bookingEnd(b) + NOTE_SLA_HOURS * 3600000 - nowMs) / 3600000)
                  return (
                    <li key={n.id}>
                      <button onClick={() => nav(`/therapist/notes/${n.id}`)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-sand-50">
                        <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sage-50 text-sage-700"><NotebookPen size={14} /></span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2"><span className="truncate text-sm font-semibold text-ink-900">Sign note · {shortName(c)}</span>
                            <Pill tone={hrsLeft < 0 ? 'danger' : hrsLeft < 12 ? 'warning' : 'neutral'}>{hrsLeft < 0 ? `${-hrsLeft} h overdue` : `${hrsLeft} h left`}</Pill></span>
                          <span className="text-sm text-ink-500">Session {fmtDay(b.start)}, {fmtTime(b.start)}</span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>
      <BookingDrawer bookingId={drawer} onClose={() => setDrawer(null)} />
    </div>
  )
}

function Stat({ icon, label, value, sub, to, tone, bar, className }: {
  icon: ReactNode; label: string; value: string; sub: ReactNode; to: string; tone?: 'danger'; bar?: { pct: number; cls: string }; className?: string
}) {
  return (
    <Link to={to} className={cn('group rounded-xl bg-surface p-3.5 ring-1 ring-sand-200 transition hover:ring-sand-300 hover:shadow-soft', className)}>
      <p className="flex items-center gap-1.5 text-xs font-medium text-ink-500"><span className={tone === 'danger' ? 'text-danger' : 'text-ink-500'}>{icon}</span>{label}</p>
      <p className="mt-1.5 text-2xl font-semibold tabular-nums text-ink-900">{value}</p>
      {bar && <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-sand-100"><div className={cn('h-full rounded-full', bar.cls)} style={{ width: `${Math.min(100, bar.pct)}%` }} /></div>}
      <p className="mt-1 truncate text-xs text-ink-500">{sub}</p>
    </Link>
  )
}

function NextSession({ b, nowMs, onOpen }: { b?: Booking; nowMs: number; onOpen: (id: string) => void }) {
  const db = useDb()
  const nav = useNavigate()
  if (!b) {
    return (
      <div className="rounded-xl bg-surface ring-1 ring-sand-200">
        <Empty icon={<CalendarDays size={18} />} title="No upcoming sessions" body="New bookings from clients will appear here." action={<Button size="sm" variant="secondary" onClick={() => nav('/therapist/availability')}>Open more hours</Button>} />
      </div>
    )
  }
  const c = db.clients.find((x) => x.id === b.clientId)!
  const startMs = new Date(b.start).getTime()
  const live = nowMs >= startMs
  const mins = Math.ceil((startMs - nowMs) / 60000)
  const joinable = canJoin(b, nowMs)
  const lastNote = db.notes.filter((n) => n.clientId === c.id && n.therapistId === b.therapistId && n.sharedSummary).sort((p, q) => q.updatedAt.localeCompare(p.updatedAt))[0]
  const hw = db.homework.filter((h) => h.clientId === c.id && h.therapistId === b.therapistId && !h.doneAt)
  const mm = MODE_META[modeKey(b)]
  const sameDay = isSameDay(b.start, new Date(nowMs))

  return (
    <section className="relative overflow-hidden rounded-xl bg-sage-900 p-5 text-white shadow-soft">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-sage-600/40 blur-2xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-sm text-sage-100">
            {live ? <><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage-200 opacity-75" /><span className="relative h-2 w-2 rounded-full bg-sage-200" /></span> In session now · started {fmtCountdown(Math.floor((nowMs - startMs) / 60000))} ago</>
              : <><Clock size={14} /> Next session {sameDay ? `in ${fmtCountdown(mins)}` : `${fmtDay(b.start)}`}</>}
          </p>
          <p className="mt-2 font-serif text-2xl leading-tight">{clientLabel(c)}</p>
          <p className="mt-1 text-sm text-sage-100">{fmtTime(b.start)}–{fmtTime(new Date(bookingEnd(b)))} · {mm.label} · {b.durationMin} min</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {c.concerns.map((k) => <span key={k} className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white">{CONCERNS[k].label}</span>)}
            {c.risk !== 'none' && <span className="rounded-full bg-clay-500 px-2.5 py-0.5 text-xs font-semibold text-white">{RISK_META[c.risk].label}</span>}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-2">
          <button disabled={!joinable} onClick={() => nav(`/therapist/session/${b.id}`)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-sage-900 transition hover:bg-sage-50 disabled:cursor-not-allowed disabled:bg-white/15 disabled:text-white/70">
            <Video size={16} /> {joinable ? 'Join session' : 'Join'}
          </button>
          {!joinable && <span className="text-center text-xs text-sage-100">Opens 10 min before</span>}
          <button onClick={() => onOpen(b.id)} className="inline-flex h-9 items-center justify-center gap-1 rounded-full px-4 text-sm font-semibold text-sage-100 hover:bg-white/10">Details <ArrowRight size={14} /></button>
        </div>
      </div>
      {(lastNote || hw.length > 0) && (
        <div className="relative mt-4 grid gap-3 border-t border-white/10 pt-4 text-sm sm:grid-cols-2">
          {lastNote && <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-sage-200">Last time</p><p className="mt-1 line-clamp-2 text-sage-50">{lastNote.sharedSummary}</p></div>}
          {hw.length > 0 && <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-sage-200">Open homework</p><p className="mt-1 line-clamp-2 text-sage-50">{hw.map((h) => h.title).join(', ')}</p></div>}
        </div>
      )}
    </section>
  )
}

const H0 = 8
const H1 = 22
const PX = 44

function Timeline({ bookings, nowMs, onOpen }: { bookings: Booking[]; nowMs: number; onOpen: (id: string) => void }) {
  const db = useDb()
  const day0 = startOfDay(nowMs).getTime()
  const nowH = (nowMs - day0) / 3600000
  const showNow = nowH >= H0 && nowH <= H1
  if (!bookings.length) return <Empty icon={<CalendarDays size={18} />} title="Nothing scheduled today" body="Enjoy the space, or open extra hours in Availability." />
  return (
    <div className="relative mx-4 my-3" style={{ height: (H1 - H0) * PX }}>
      {Array.from({ length: H1 - H0 + 1 }, (_, i) => (
        <div key={i} className="absolute inset-x-0 flex items-start" style={{ top: i * PX }}>
          <span className="-mt-2 w-14 shrink-0 text-[11px] tabular-nums text-ink-500">{fmtTime(new Date(day0 + (H0 + i) * 3600000)).replace(':00', '')}</span>
          <span className="h-px flex-1 bg-sand-200/80" />
        </div>
      ))}
      {bookings.map((b) => {
        const c = db.clients.find((x) => x.id === b.clientId)
        const s = (new Date(b.start).getTime() - day0) / 3600000
        const top = (s - H0) * PX
        const h = Math.max(26, (b.durationMin / 60) * PX - 3)
        const mm = MODE_META[modeKey(b)]
        const done = b.status === 'completed' || b.status === 'no-show'
        const live = nowMs >= new Date(b.start).getTime() && nowMs <= bookingEnd(b) && b.status === 'confirmed'
        return (
          <button key={b.id} onClick={() => onOpen(b.id)} style={{ top, height: h }}
            className={cn('absolute left-14 right-0 flex items-center gap-2 overflow-hidden rounded-lg py-1 pl-3 pr-2 text-left text-sm ring-1 transition hover:shadow-soft', mm.block, done && 'opacity-60', live && 'ring-2 ring-sage-500')}>
            <span className={cn('absolute inset-y-0 left-0 w-1', mm.bar)} />
            <span className="truncate font-semibold">{c ? clientLabel(c) : 'Client'}</span>
            <span className="hidden shrink-0 text-xs opacity-80 sm:inline">{fmtTime(b.start)} · {mm.label}</span>
            {b.status === 'no-show' && <span className="shrink-0 text-xs font-semibold">No-show</span>}
            {c && isFlagged(db, c) && <ShieldAlert size={14} className="ml-auto shrink-0 text-danger" />}
          </button>
        )
      })}
      {showNow && (
        <div className="pointer-events-none absolute left-11 right-0 z-10 flex items-center" style={{ top: (nowH - H0) * PX }}>
          <span className="h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-clay-500 ring-2 ring-surface" />
          <span className="h-0.5 flex-1 bg-clay-500" />
          <span className="absolute -top-5 right-0 rounded bg-clay-500 px-1.5 text-[10px] font-bold text-white">{fmtTime(new Date(nowMs))}</span>
        </div>
      )}
    </div>
  )
}
