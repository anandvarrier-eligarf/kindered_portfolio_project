import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowUpRight, Ban, CalendarClock, CircleCheck, ClipboardList, MessageSquare, RotateCcw, Sparkles, TriangleAlert, UserX, Video,
} from 'lucide-react'
import { delay, useDb } from '../../backend/db'
import { cancelBooking, rescheduleBooking, slotsFor } from '../../backend/actions'
import { addDays, dateKey, fmtDay, fmtDayTime, fmtTime, isSameDay } from '../../backend/time'
import type { Booking } from '../../backend/types'
import { CONCERNS } from '../../data/concerns'
import { Button, cn, rupees } from '../../components/ui'
import {
  ClientAvatar, Confirm, Dialog, Drawer, ENTRY_META, Field, inputCls, MODE_META, Pill, RISK_META, Spinner, STATUS_META, textareaCls, useToast,
} from './kit'
import { assignHomework, bookingEnd, canJoin, clientLabel, grossFor, setBookingStatus } from './actions'
import { findRisk, HOMEWORK_TEMPLATES, SECTIONS, type Section } from './copilot'

export const modeKey = (b: Booking) => (b.kind === 'intro' ? 'intro' : b.mode)

export function paidLabel(b: Booking) {
  return { upi: 'UPI', card: 'Card', credits: 'Employer credits', free: 'Free intro' }[b.paidWith]
}

/* ------------------------------------------------------------------ booking drawer */

export function BookingDrawer({ bookingId, onClose }: { bookingId: string | null; onClose: () => void }) {
  const db = useDb()
  const nav = useNavigate()
  const toast = useToast()
  const b = db.bookings.find((x) => x.id === bookingId)
  const c = b ? db.clients.find((x) => x.id === b.clientId) : undefined
  const [mode, setMode] = useState<'view' | 'reschedule' | 'cancel'>('view')
  const [day, setDay] = useState(() => new Date())
  const [slot, setSlot] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState<null | 'no-show' | 'completed'>(null)

  useEffect(() => { setMode('view'); setSlot(null); setReason(''); setDay(new Date()) }, [bookingId])

  const history = useMemo(() => (b ? db.bookings
    .filter((x) => x.clientId === b.clientId && x.therapistId === b.therapistId && x.id !== b.id)
    .sort((p, q) => q.start.localeCompare(p.start)) : []), [db, b])

  const slots = useMemo(() => (b ? slotsFor(db, b.therapistId, day).filter((s) => s.available && s.iso !== b.start) : []), [db, b, day])

  const open = !!b && !!c
  const isPast = b ? bookingEnd(b) < Date.now() : false
  const started = b ? new Date(b.start).getTime() < Date.now() : false
  const mm = b ? MODE_META[modeKey(b)] : MODE_META.video

  const doReschedule = async () => {
    if (!b || !slot) return
    setBusy(true)
    await delay(700)
    rescheduleBooking(b.id, slot, 'therapist')
    setBusy(false)
    setMode('view')
    toast(`Moved to ${fmtDayTime(slot)}. ${c?.name.split(' ')[0] || 'Client'} has been notified.`)
  }
  const doCancel = async () => {
    if (!b || !reason.trim()) return
    setBusy(true)
    await delay(700)
    cancelBooking(b.id, 'therapist', reason.trim())
    setBusy(false)
    setMode('view')
    toast(`Session cancelled. ${b.paidWith === 'credits' ? 'Credit returned' : 'Full refund issued'} and client notified.`)
  }

  return (
    <>
      <Drawer open={open} onClose={onClose} title={b ? `${b.kind === 'intro' ? 'Intro call' : 'Session'} \u00B7 ${fmtDayTime(b.start)}` : ''}
        footer={b && c && mode === 'view' ? (
          <div className="flex flex-wrap gap-2">
            {b.status === 'confirmed' && !isPast && (
              <Button size="sm" disabled={!canJoin(b)} onClick={() => nav(`/therapist/session/${b.id}`)} title={canJoin(b) ? 'Join session' : 'Opens 10 minutes before the start'}>
                <Video size={15} /> {canJoin(b) ? 'Join' : `Join opens ${fmtTime(new Date(new Date(b.start).getTime() - 600000))}`}
              </Button>
            )}
            {b.status === 'confirmed' && !started && (
              <>
                <Button size="sm" variant="secondary" onClick={() => { setMode('reschedule'); setDay(new Date(b.start)) }}><CalendarClock size={15} /> Reschedule</Button>
                <Button size="sm" variant="ghost" className="text-danger hover:bg-danger-soft" onClick={() => setMode('cancel')}><Ban size={15} /> Cancel</Button>
              </>
            )}
            {started && (b.status === 'confirmed' || b.status === 'completed') && (
              <>
                {b.status === 'confirmed' && isPast && <Button size="sm" variant="secondary" onClick={() => setConfirm('completed')}><CircleCheck size={15} /> Mark completed</Button>}
                <Button size="sm" variant="ghost" onClick={() => setConfirm('no-show')}><UserX size={15} /> Mark no-show</Button>
              </>
            )}
            {(b.status === 'cancelled' || b.status === 'no-show') && <p className="text-sm text-ink-500">No actions available for this booking.</p>}
          </div>
        ) : undefined}
      >
        {b && c && (
          <div className="space-y-5">
            <div className="flex items-start gap-3">
              <ClientAvatar c={c} size={44} />
              <div className="min-w-0 flex-1">
                <Link to={`/therapist/clients/${c.id}`} className="group inline-flex items-center gap-1 font-semibold text-ink-900 hover:text-sage-700">
                  {clientLabel(c)} <ArrowUpRight size={14} className="text-ink-500 group-hover:text-sage-700" />
                </Link>
                <p className="text-sm text-ink-500">{c.pronouns} · {c.age} · {c.city}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Pill tone={ENTRY_META[c.entry].tone}>{ENTRY_META[c.entry].label}</Pill>
                  <Pill tone={STATUS_META[b.status].tone}>{STATUS_META[b.status].label}</Pill>
                  {c.risk !== 'none' && <Pill tone={RISK_META[c.risk].tone}>{RISK_META[c.risk].label}</Pill>}
                </div>
              </div>
              <Link to={`/therapist/messages/${c.id}`} aria-label="Message client" title="Message client" className="rounded-lg p-2 text-ink-500 hover:bg-sand-100"><MessageSquare size={17} /></Link>
            </div>

            {mode === 'view' && (
              <>
                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-sand-200 text-sm ring-1 ring-sand-200">
                  {[
                    ['When', `${fmtDay(b.start)}, ${fmtTime(b.start)}\u2013${fmtTime(new Date(bookingEnd(b)))}`],
                    ['Mode', <span key="m" className="inline-flex items-center gap-1.5"><span className={cn('h-2 w-2 rounded-full', mm.dot)} />{mm.label}</span>],
                    ['Payment', `${paidLabel(b)} \u00B7 ${rupees(grossFor(b))}`],
                    ['Booked', fmtDay(b.createdAt)],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="bg-surface px-3 py-2.5">
                      <dt className="text-xs text-ink-500">{k}</dt>
                      <dd className="mt-0.5 font-medium text-ink-900">{v}</dd>
                    </div>
                  ))}
                </dl>
                {b.rescheduledFrom && <p className="text-xs text-ink-500">Moved from {fmtDayTime(b.rescheduledFrom)}</p>}
                {b.status === 'cancelled' && <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">Cancelled by {b.cancelledBy}: {b.cancelReason}</p>}
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500">Concerns</p>
                  <div className="flex flex-wrap gap-1.5">{c.concerns.map((k) => <Pill key={k}>{CONCERNS[k].label}</Pill>)}</div>
                </div>
                {c.entry === 'family' && (
                  <p className="rounded-lg bg-family-soft/60 px-3 py-2 text-sm text-ink-700">
                    Minor client. Parental consent: <b>{c.consent}</b>. Share summaries with the parent only if {c.childName} agrees.
                  </p>
                )}
                <div>
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500">History with you ({history.length})</p>
                  {history.length === 0 ? <p className="text-sm text-ink-500">First session together.</p> : (
                    <ul className="divide-y divide-sand-100 rounded-xl ring-1 ring-sand-200">
                      {history.slice(0, 6).map((h) => (
                        <li key={h.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                          <span className="text-ink-700">{fmtDay(h.start)} · {fmtTime(h.start)}</span>
                          <Pill tone={STATUS_META[h.status].tone}>{STATUS_META[h.status].label}</Pill>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}

            {mode === 'reschedule' && (
              <div>
                <p className="text-sm font-semibold text-ink-900">Pick a new time</p>
                <p className="text-xs text-ink-500">From your availability. The client is notified straight away.</p>
                <div className="scrollbar-none -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1">
                  {Array.from({ length: 14 }, (_, i) => addDays(new Date(), i)).map((d) => (
                    <button key={dateKey(d)} onClick={() => { setDay(d); setSlot(null) }}
                      className={cn('flex w-14 shrink-0 flex-col items-center rounded-lg py-2 text-xs ring-1 transition-colors',
                        isSameDay(d, day) ? 'bg-sage-700 text-white ring-sage-700' : 'bg-surface text-ink-700 ring-sand-300 hover:bg-sand-50')}>
                      <span className="font-medium">{d.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
                      <span className="text-base font-semibold">{d.getDate()}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {slots.length === 0 && <p className="col-span-3 rounded-lg bg-sand-50 px-3 py-4 text-center text-sm text-ink-500">No open slots on this day. Try another day or add hours in Availability.</p>}
                  {slots.map((s) => (
                    <button key={s.iso} onClick={() => setSlot(s.iso)}
                      className={cn('rounded-lg py-2 text-sm font-semibold ring-1', slot === s.iso ? 'bg-sage-700 text-white ring-sage-700' : 'bg-surface text-ink-900 ring-sand-300 hover:bg-sand-50')}>
                      {fmtTime(s.iso)}
                    </button>
                  ))}
                </div>
                <div className="mt-5 flex justify-end gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setMode('view')} disabled={busy}>Back</Button>
                  <Button size="sm" disabled={!slot || busy} onClick={doReschedule}>{busy && <Spinner />} Move session</Button>
                </div>
              </div>
            )}

            {mode === 'cancel' && (
              <div>
                <p className="text-sm font-semibold text-ink-900">Cancel this session?</p>
                <p className="text-xs text-ink-500">Therapist cancellations are always free for the client. {b.paidWith === 'credits' ? 'The employer credit is returned.' : `${rupees(b.price)} is refunded in full.`}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {['I\u2019m unwell', 'Scheduling conflict', 'Family emergency', 'Client asked by message'].map((r) => (
                    <button key={r} onClick={() => setReason(r)} className={cn('rounded-full px-3 py-1 text-xs font-medium ring-1', reason === r ? 'bg-ink-900 text-white ring-ink-900' : 'bg-surface text-ink-700 ring-sand-300 hover:bg-sand-50')}>{r}</button>
                  ))}
                </div>
                <label className="mt-3 block text-xs font-medium text-ink-700" htmlFor="cancel-reason">Reason (shared with the client)</label>
                <textarea id="cancel-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className={cn(textareaCls, 'mt-1')} placeholder="A short, kind explanation" />
                <div className="mt-4 flex justify-end gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setMode('view')} disabled={busy}>Keep session</Button>
                  <Button size="sm" variant="danger" disabled={!reason.trim() || busy} onClick={doCancel}>{busy && <Spinner />} Cancel session</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>
      <Confirm open={!!confirm} onClose={() => setConfirm(null)}
        title={confirm === 'no-show' ? 'Mark as no-show?' : 'Mark session as completed?'}
        body={confirm === 'no-show' ? 'The client gets a gentle note. No-shows count towards the 8% target in your reports.' : 'A note is created in your Notes inbox to sign within 48 hours.'}
        confirmLabel={confirm === 'no-show' ? 'Mark no-show' : 'Mark completed'}
        onConfirm={async () => {
          if (!b || !confirm) return
          await delay(500)
          setBookingStatus(b.id, confirm)
          toast(confirm === 'no-show' ? 'Marked as no-show' : 'Session marked completed. Note added to your inbox.')
          setConfirm(null)
        }} />
    </>
  )
}

/* ------------------------------------------------------------------ homework dialog */

export function HomeworkDialog({ open, onClose, clientId, therapistId }: { open: boolean; onClose: () => void; clientId: string; therapistId: string }) {
  const toast = useToast()
  const db = useDb()
  const c = db.clients.find((x) => x.id === clientId)
  const [tpl, setTpl] = useState<string>(HOMEWORK_TEMPLATES[0].key)
  const [title, setTitle] = useState<string>(HOMEWORK_TEMPLATES[0].title)
  const [detail, setDetail] = useState<string>(HOMEWORK_TEMPLATES[0].detail)
  const [due, setDue] = useState(dateKey(addDays(new Date(), 7)))
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    const t = HOMEWORK_TEMPLATES[0]
    setTpl(t.key); setTitle(t.title); setDetail(t.detail); setDue(dateKey(addDays(new Date(), 7)))
  }, [open])

  return (
    <Dialog open={open} onClose={() => !busy && onClose()} width="max-w-2xl"
      title="Assign between-session exercise"
      description={c ? `For ${clientLabel(c)}. They\u2019ll see it on their home screen.` : undefined}
      footer={<>
        <Button size="sm" variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button size="sm" disabled={busy || !title.trim() || !detail.trim()} onClick={async () => {
          setBusy(true)
          await delay(600)
          assignHomework({ clientId, therapistId, title: title.trim(), detail: detail.trim(), due: due ? new Date(`${due}T20:00:00`).toISOString() : undefined })
          setBusy(false)
          onClose()
          toast(`\u201C${title.trim()}\u201D assigned`)
        }}>{busy ? <Spinner /> : <ClipboardList size={15} />} Assign</Button>
      </>}>
      <div className="grid gap-5 md:grid-cols-[220px_1fr]">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">Templates</p>
          <div className="grid grid-cols-2 gap-1.5 md:grid-cols-1">
            {HOMEWORK_TEMPLATES.map((t) => (
              <button key={t.key} onClick={() => { setTpl(t.key); setTitle(t.title); setDetail(t.detail) }}
                className={cn('rounded-lg px-3 py-2 text-left text-sm font-medium ring-1 transition-colors',
                  tpl === t.key ? 'bg-sage-50 text-sage-900 ring-sage-500' : 'bg-surface text-ink-700 ring-sand-200 hover:bg-sand-50')}>
                {t.title}
              </button>
            ))}
            <button onClick={() => { setTpl('custom'); setTitle(''); setDetail('') }}
              className={cn('rounded-lg border border-dashed px-3 py-2 text-left text-sm font-medium', tpl === 'custom' ? 'border-sage-500 bg-sage-50 text-sage-900' : 'border-sand-300 text-ink-500 hover:bg-sand-50')}>
              Blank exercise
            </button>
          </div>
        </div>
        <div className="space-y-3">
          <Field label="Title" htmlFor="hw-title"><input id="hw-title" className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Instructions" htmlFor="hw-detail" hint="Written to the client. Plain language works best.">
            <textarea id="hw-detail" rows={5} className={textareaCls} value={detail} onChange={(e) => setDetail(e.target.value)} />
          </Field>
          <Field label="Due" htmlFor="hw-due"><input id="hw-due" type="date" className={cn(inputCls, 'w-44')} value={due} min={dateKey(new Date())} onChange={(e) => setDue(e.target.value)} /></Field>
        </div>
      </div>
    </Dialog>
  )
}

/* ------------------------------------------------------------------ SOAP fields */

export type Soap = Record<Section, string>

export function SoapFields({ value, onChange, readOnly, ai, streaming, onRegenerate, onRaiseFlag }: {
  value: Soap
  onChange: (s: Section, text: string) => void
  readOnly?: boolean
  ai?: boolean
  streaming?: Section | null
  onRegenerate?: (s: Section) => void
  onRaiseFlag?: (excerpt: string) => void
}) {
  return (
    <div className="space-y-3">
      {SECTIONS.map(({ key, label, short }) => {
        const risk = findRisk(value[key])
        const isStreaming = streaming === key
        return (
          <div key={key} className={cn('rounded-xl ring-1 transition-colors', isStreaming ? 'ring-sage-500' : 'ring-sand-200', readOnly ? 'bg-sand-50/60' : 'bg-surface')}>
            <div className="flex items-center gap-2 px-3 pt-2.5">
              <span className="grid h-6 w-6 place-items-center rounded-md bg-sage-50 text-xs font-bold text-sage-700">{short}</span>
              <label htmlFor={`soap-${key}`} className="text-sm font-semibold text-ink-900">{label}</label>
              {ai && value[key] && (
                <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-pride-soft px-2 py-px text-[11px] font-semibold text-pride">
                  <Sparkles size={11} /> <span>AI-drafted<span className="hidden sm:inline">, review before signing</span></span>
                </span>
              )}
              {onRegenerate && !readOnly && (
                <button onClick={() => onRegenerate(key)} disabled={!!streaming}
                  className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-ink-500 hover:bg-sand-100 hover:text-ink-900 disabled:opacity-40">
                  <RotateCcw size={12} /> Regenerate
                </button>
              )}
            </div>
            <textarea
              id={`soap-${key}`} value={value[key]} readOnly={readOnly || isStreaming}
              onChange={(e) => onChange(key, e.target.value)}
              placeholder={readOnly ? '' : `${label}\u2026`}
              className="block min-h-20 w-full resize-none bg-transparent px-3 pb-3 pt-1.5 text-sm leading-relaxed text-ink-900 outline-none [field-sizing:content] placeholder:text-ink-500/70"
            />
            {risk.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-danger/15 bg-danger-soft/60 px-3 py-2 text-xs text-danger">
                <TriangleAlert size={14} />
                <span className="font-semibold">Risk language detected:</span> {risk.map((r) => `\u201C${r}\u201D`).join(', ')}
                {onRaiseFlag && (
                  <button onClick={() => onRaiseFlag(value[key].slice(0, 120))} className="ml-auto rounded-md bg-surface px-2 py-1 font-semibold text-danger ring-1 ring-danger/30 hover:bg-danger-soft">
                    Raise crisis flag
                  </button>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
