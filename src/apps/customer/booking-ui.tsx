import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  CalendarPlus, Check, CircleX, FileText, LoaderCircle, MessageCircle, MessageSquare, Mic, Pause, Play, RefreshCw, Shuffle,
  Star, Timer, Video, Volume2, VolumeX, Captions,
} from 'lucide-react'
import { POLICY_HOURS, cancelBooking, rescheduleBooking, slotsFor } from '../../backend/actions'
import { delay, useDb } from '../../backend/db'
import { addDays, fmtDay, fmtDayTime, fmtTime, isSameDay, startOfDay } from '../../backend/time'
import type { Booking } from '../../backend/types'
import { Dialog } from '../../components/Dialog'
import { useToast } from '../../components/Toast'
import { Avatar, Button, Card, Chip, cn, rupees } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import type { Therapist } from '../../data/types'
import {
  downloadIcs, firstName, fmtDuration, isLate, joinState, myHomework, noteFor, useNow,
} from './model'
import { EmptyState, Menu, Pill, Stars } from './parts'
import { useStore } from './store'

export const MODE_ICON = { video: Video, audio: Mic, chat: MessageSquare } as const

// ------------------------------------------------------------------ slot picker

export function SlotPicker({ therapistId, value, onChange, days = 14 }: {
  therapistId: string; value: string | null; onChange: (iso: string | null) => void; days?: number
}) {
  const db = useDb()
  const dayList = useMemo(() => Array.from({ length: days }, (_, i) => addDays(startOfDay(new Date()), i)), [days])
  const slotsByDay = useMemo(() => dayList.map((d) => slotsFor(db, therapistId, d)), [db, therapistId, dayList])
  const firstOpen = slotsByDay.findIndex((s) => s.some((x) => x.available))
  const [dayIdx, setDayIdx] = useState(() => {
    const i = value ? dayList.findIndex((d) => isSameDay(d, value)) : -1
    return i >= 0 ? i : Math.max(0, firstOpen)
  })

  // If someone else books the selected slot (another tab or app), clear it.
  useEffect(() => {
    if (!value) return
    const s = slotsByDay.flat().find((x) => x.iso === value)
    if (s && !s.available) onChange(null)
  }, [slotsByDay, value, onChange])

  const slots = slotsByDay[dayIdx] ?? []
  const groups = [
    { label: 'Morning', items: slots.filter((s) => +s.time.slice(0, 2) < 12) },
    { label: 'Afternoon', items: slots.filter((s) => +s.time.slice(0, 2) >= 12 && +s.time.slice(0, 2) < 17) },
    { label: 'Evening', items: slots.filter((s) => +s.time.slice(0, 2) >= 17) },
  ].filter((g) => g.items.length)
  const nextDay = slotsByDay.findIndex((s, i) => i > dayIdx && s.some((x) => x.available))

  if (firstOpen < 0) {
    return <EmptyState icon={Timer} tone="sand" title="No open times in the next two weeks" body="This therapist is fully booked right now. Try another therapist or check back in a few days." />
  }

  return (
    <div>
      <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-1 sm:px-1" role="listbox" aria-label="Day">
        {dayList.map((d, i) => {
          const free = slotsByDay[i].filter((s) => s.available).length
          const sel = i === dayIdx
          return (
            <button
              key={d.toISOString()} role="option" aria-selected={sel} disabled={free === 0}
              onClick={() => setDayIdx(i)}
              className={cn('flex w-[68px] shrink-0 flex-col items-center rounded-2xl py-2.5 ring-1 transition-colors disabled:cursor-not-allowed',
                sel ? 'bg-sage-700 text-white ring-sage-700' : free ? 'bg-surface text-ink-700 ring-sand-200 hover:ring-sage-500' : 'bg-sand-50 text-ink-300 ring-transparent')}
            >
              <span className="text-xs font-medium opacity-90">{i === 0 ? 'Today' : i === 1 ? 'Tmrw' : d.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
              <span className="text-xl font-semibold leading-tight">{d.getDate()}</span>
              <span className={cn('text-[10px] font-medium', sel ? 'text-sage-100' : free ? 'text-sage-700' : 'text-ink-300')}>{free ? `${free} free` : 'Full'}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-5 space-y-4">
        {slots.every((s) => !s.available) ? (
          <div className="rounded-2xl bg-sand-50 p-4 text-sm text-ink-700">
            No times left on {fmtDay(dayList[dayIdx])}.
            {nextDay >= 0 && <button onClick={() => setDayIdx(nextDay)} className="ml-1 font-semibold text-sage-700 underline">See {fmtDay(dayList[nextDay])}</button>}
          </div>
        ) : groups.map((g) => (
          <div key={g.label}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">{g.label}</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {g.items.map((s) => (
                <button
                  key={s.iso} disabled={!s.available} onClick={() => onChange(s.iso)} aria-pressed={value === s.iso}
                  aria-label={`${fmtTime(s.iso)}${s.available ? '' : ', unavailable'}`}
                  className={cn('rounded-xl py-3 text-sm font-semibold ring-1 transition-colors',
                    !s.available ? 'cursor-not-allowed bg-sand-100 text-ink-300 line-through ring-transparent'
                      : value === s.iso ? 'bg-sage-700 text-white ring-sage-700' : 'bg-surface text-ink-700 ring-sand-200 hover:ring-sage-500')}
                >
                  {fmtTime(s.iso)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ join control

export function JoinControl({ b, onDark, block }: { b: Booking; onDark?: boolean; block?: boolean }) {
  useNow(10000)
  const js = joinState(b)
  if (js.phase === 'open') {
    return (
      <Link to={`/app/session/${b.id}`} className={cn(block && 'block flex-1')}>
        <Button block={block} size="sm" className={cn('h-10', onDark && 'bg-white text-sage-900 hover:bg-sage-50')}>
          {b.mode === 'chat' ? <MessageSquare size={16} /> : <Video size={16} />} {js.live ? 'Join now' : 'Enter waiting room'}
        </Button>
      </Link>
    )
  }
  if (js.phase === 'early') {
    return (
      <span
        title="You can join 10 minutes before your session starts"
        className={cn('inline-flex h-10 min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-semibold', block && 'flex-1',
          onDark ? 'bg-white/15 text-white' : 'bg-sand-100 text-ink-700')}
      >
        <Timer size={15} className="shrink-0" /> <span className="truncate">{block ? 'Opens' : 'Join opens'} in {fmtDuration(js.minutesToOpen)}</span>
      </span>
    )
  }
  return null
}

// ------------------------------------------------------------------ policy copy

export function cancelPolicy(b: Booking) {
  const late = isLate(b)
  if (b.paidWith === 'free') return { late, short: 'Free call, nothing to refund.', long: 'This call was free, so there\u2019s nothing to refund.' }
  if (b.paidWith === 'credits') {
    return late
      ? { late, short: 'Credit not returned (late cancellation).', long: `Your session is less than ${POLICY_HOURS} hours away, so the employer credit can\u2019t be returned.` }
      : { late, short: '1 credit returned to your balance.', long: 'Your employer credit goes straight back to your balance.' }
  }
  const method = b.paidWith === 'upi' ? 'UPI' : 'card'
  return late
    ? { late, short: 'Not refundable (less than 12 h to go).', long: `Your session is less than ${POLICY_HOURS} hours away, so it isn\u2019t refundable. If something urgent came up, write to support and we\u2019ll review it.` }
    : { late, short: `${rupees(b.price)} refund to your ${method} in 3\u20135 working days.`, long: `You\u2019ll get a full refund of ${rupees(b.price)} to your ${method} within 3\u20135 working days.` }
}

// ------------------------------------------------------------------ reschedule

export function RescheduleDialog({ b, open, onClose }: { b: Booking; open: boolean; onClose: () => void }) {
  const { me } = useStore()
  const { toast } = useToast()
  const t = getTherapist(b.therapistId)!
  const [slot, setSlot] = useState<string | null>(null)
  const [ack, setAck] = useState(false)
  const [busy, setBusy] = useState(false)
  const late = isLate(b)
  const fee = Math.round(b.price / 2)

  const confirm = async () => {
    if (!slot) return
    setBusy(true)
    await delay(700)
    rescheduleBooking(b.id, slot, 'client')
    setBusy(false)
    onClose()
    toast({
      title: `Moved to ${fmtDayTime(slot)}`,
      body: late && b.paidWith !== 'free' ? (b.paidWith === 'credits' ? 'Late change: this used your monthly late change.' : `Late-change fee of ${rupees(fee)} applies.`) : `${firstName(t.name)} has been told. No charge.`,
      action: { label: 'Add to calendar', onClick: () => downloadIcs({ ...b, start: slot }, me.discreet) },
    })
    setSlot(null)
    setAck(false)
  }

  return (
    <Dialog
      open={open} onClose={onClose} size="lg" title="Reschedule"
      description={<>With {t.name} &middot; currently {fmtDayTime(b.start)}</>}
      footer={
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 truncate text-sm text-ink-500">{slot ? <>New time: <b className="text-ink-900">{fmtDayTime(slot)}</b></> : 'Pick a new time'}</p>
          <Button variant="ghost" onClick={onClose}>Keep current</Button>
          <Button disabled={!slot || busy || (late && b.paidWith !== 'free' && !ack)} onClick={confirm}>
            {busy ? <><LoaderCircle size={16} className="animate-spin" /> Moving&hellip;</> : 'Confirm'}
          </Button>
        </div>
      }
    >
      {late && b.paidWith !== 'free' ? (
        <div className="mb-5 rounded-2xl bg-family-soft/70 p-4 text-sm text-ink-700 ring-1 ring-family/20">
          <p className="font-semibold text-ink-900">Less than {POLICY_HOURS} hours to go</p>
          <p className="mt-1">
            Free changes close {POLICY_HOURS} hours before a session, because your therapist has held this time for you.
            {b.paidWith === 'credits' ? ' Employer plans allow one late change a month.' : ` You can still move it once with a late-change fee of 50% (${rupees(fee)}).`}
          </p>
          <label className="mt-3 flex cursor-pointer items-start gap-2.5">
            <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--color-sage-700)]" />
            <span>{b.paidWith === 'credits' ? 'Use my late change for this month' : `I understand the ${rupees(fee)} late-change fee`}</span>
          </label>
        </div>
      ) : (
        <p className="mb-5 flex items-center gap-2 rounded-2xl bg-sage-50 px-4 py-3 text-sm text-sage-900">
          <Check size={16} className="shrink-0 text-sage-600" /> Free to change: more than {POLICY_HOURS} hours to go.
        </p>
      )}
      <SlotPicker therapistId={b.therapistId} value={slot} onChange={setSlot} />
    </Dialog>
  )
}

// ------------------------------------------------------------------ cancel

const CANCEL_REASONS = ['Schedule clash', 'Feeling better', 'Cost', 'I want a different therapist', 'Something else']

export function CancelDialog({ b, open, onClose }: { b: Booking; open: boolean; onClose: () => void }) {
  const { setPendingCancel } = useStore()
  const { toast } = useToast()
  const nav = useNavigate()
  const t = getTherapist(b.therapistId)!
  const [reason, setReason] = useState<string | null>(null)
  const [other, setOther] = useState('')
  const p = cancelPolicy(b)

  const confirm = () => {
    const why = reason === 'Something else' ? other.trim() || 'Something else' : reason!
    onClose()
    setPendingCancel(b.id, true)
    toast({
      title: `${b.kind === 'intro' ? 'Intro call' : 'Session'} cancelled`,
      body: p.short,
      action: { label: 'Undo', onClick: () => setPendingCancel(b.id, false) },
      onExpire: () => { cancelBooking(b.id, 'client', why); setPendingCancel(b.id, false) },
    })
    setReason(null)
    setOther('')
  }

  return (
    <Dialog
      open={open} onClose={onClose} title={`Cancel ${b.kind === 'intro' ? 'intro call' : 'session'}?`}
      description={<>{t.name} &middot; {fmtDayTime(b.start)}</>}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Keep it</Button>
          <Button variant="danger" disabled={!reason || (reason === 'Something else' && !other.trim())} onClick={confirm}>Cancel {b.kind === 'intro' ? 'call' : 'session'}</Button>
        </div>
      }
    >
      <p className="mb-2 text-sm font-semibold text-ink-700">What&rsquo;s the reason?</p>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Reason">
        {CANCEL_REASONS.map((r) => <Chip key={r} role="radio" aria-checked={reason === r} selected={reason === r} onClick={() => setReason(r)}>{r}</Chip>)}
      </div>
      {reason === 'Something else' && (
        <textarea
          value={other} onChange={(e) => setOther(e.target.value)} rows={2} placeholder="Tell us a little more (optional for your therapist to see)"
          className="mt-3 w-full resize-none rounded-xl bg-sand-50 p-3 text-sm outline-none ring-1 ring-sand-200 focus:ring-2 focus:ring-sage-500" data-autofocus
        />
      )}
      {reason === 'I want a different therapist' && (
        <div className="mt-3 rounded-2xl bg-sage-50 p-4 text-sm text-ink-700">
          You don&rsquo;t have to cancel to switch. We can rematch you, and your first session with someone new is free.
          <button onClick={() => { onClose(); nav(`/app/switch/${b.therapistId}`) }} className="mt-2 flex items-center gap-1.5 font-semibold text-sage-700 hover:underline">
            <Shuffle size={15} /> Find a better fit instead
          </button>
        </div>
      )}
      <div className={cn('mt-5 rounded-2xl p-4 text-sm ring-1', p.late && b.paidWith !== 'free' ? 'bg-clay-50 text-ink-700 ring-clay-100' : 'bg-sand-50 text-ink-700 ring-sand-200')}>
        <p className="font-semibold text-ink-900">Cancellation policy</p>
        <p className="mt-1">{p.long}</p>
        <p className="mt-2 text-xs text-ink-500">Free cancellation up to {POLICY_HOURS} hours before. You&rsquo;ll have 5 seconds to undo.</p>
      </div>
    </Dialog>
  )
}

// ------------------------------------------------------------------ notes

export function NotesDialog({ b, open, onClose }: { b: Booking; open: boolean; onClose: () => void }) {
  const { db } = useStore()
  const t = getTherapist(b.therapistId)!
  const note = noteFor(db, b.id)
  const hw = myHomework(db).filter((h) => h.therapistId === b.therapistId && h.createdAt >= b.start)
  const summary = note?.signedAt ? note.sharedSummary : undefined
  return (
    <Dialog open={open} onClose={onClose} title="Session summary" description={<>{t.name} &middot; {fmtDayTime(b.start)}</>}>
      {summary ? (
        <div>
          <div className="rounded-2xl bg-sage-50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-sage-700">Shared by {firstName(t.name)}</p>
            <p className="mt-2 font-serif text-lg leading-relaxed text-ink-900">{summary}</p>
          </div>
          {hw.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-sm font-semibold text-ink-700">Agreed for this week</p>
              {hw.map((h) => (
                <Link key={h.id} to={`/app/homework/${h.id}`} onClick={onClose} className="flex items-center gap-3 rounded-xl p-3 ring-1 ring-sand-200 hover:bg-sand-50">
                  <span className={cn('grid h-8 w-8 place-items-center rounded-full', h.doneAt ? 'bg-sage-500 text-white' : 'bg-sand-100 text-ink-700')}>{h.doneAt ? <Check size={15} /> : <FileText size={15} />}</span>
                  <span className="flex-1 text-sm font-medium text-ink-900">{h.title}</span>
                </Link>
              ))}
            </div>
          )}
          <p className="mt-5 text-xs text-ink-500">Your therapist&rsquo;s clinical notes stay private to them. This summary is what they chose to share with you.</p>
        </div>
      ) : (
        <EmptyState
          icon={FileText} tone="sand" className="shadow-none ring-0"
          title={'Your therapist hasn\u2019t shared a summary yet'}
          body={`${firstName(t.name)} usually shares one within 48 hours. We\u2019ll notify you when it arrives.`}
        />
      )}
    </Dialog>
  )
}

// ------------------------------------------------------------------ session card

export function SessionCard({ b }: { b: Booking }) {
  const { db, me } = useStore()
  const nav = useNavigate()
  const { toast } = useToast()
  const t = getTherapist(b.therapistId)!
  const Icon = MODE_ICON[b.mode]
  const [dlg, setDlg] = useState<null | 'reschedule' | 'cancel' | 'notes'>(null)
  const js = joinState(b)
  const upcoming = js.phase === 'early' || js.phase === 'open'
  const note = noteFor(db, b.id)
  const statusPill = b.status === 'cancelled' ? <Pill tone="danger">Cancelled{b.cancelledBy && b.cancelledBy !== 'client' ? ` by ${b.cancelledBy}` : ''}</Pill>
    : b.status === 'no-show' ? <Pill tone="clay">Missed</Pill>
      : b.status === 'completed' ? <Pill tone="sage">Completed</Pill> : upcoming ? null : <Pill>Ended</Pill>

  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <Avatar name={t.name} hue={t.hue} size={48} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink-900">{t.name}</p>
          <p className="text-sm text-ink-500">
            <Icon size={14} className="mr-1.5 inline -translate-y-px" aria-hidden />{fmtDayTime(b.start)} &middot; {b.durationMin} min{b.kind === 'intro' && ' intro'}
          </p>
          {b.rescheduledFrom && upcoming && <p className="mt-0.5 text-xs text-ink-500">Moved from {fmtDayTime(b.rescheduledFrom)}</p>}
        </div>
        <div className="flex flex-col items-end gap-1">
          {statusPill}
          <span className="text-xs text-ink-500">{b.paidWith === 'credits' ? '1 credit' : b.paidWith === 'free' ? 'Free' : rupees(b.price)}</span>
        </div>
      </div>

      {upcoming ? (
        <div className="mt-4 flex items-center gap-2">
          <JoinControl b={b} block />
          <Button size="sm" variant="secondary" className="h-10" onClick={() => setDlg('reschedule')}><RefreshCw size={15} /> <span className="hidden sm:inline">Reschedule</span><span className="sm:hidden">Move</span></Button>
          <Menu items={[
            { label: 'Add to calendar', icon: CalendarPlus, onClick: () => { downloadIcs(b, me.discreet); toast({ title: 'Calendar file downloaded', body: 'Open it to add the session to your calendar.' }) } },
            { label: `Message ${firstName(t.name)}`, icon: MessageCircle, onClick: () => nav(`/app/messages/${t.id}`) },
            { label: 'Not the right fit?', icon: Shuffle, onClick: () => nav(`/app/switch/${t.id}`) },
            { label: `Cancel ${b.kind === 'intro' ? 'call' : 'session'}`, icon: CircleX, onClick: () => setDlg('cancel'), danger: true },
          ]} />
        </div>
      ) : b.status === 'completed' ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {b.kind === 'session' && (
            <Button size="sm" variant="secondary" onClick={() => setDlg('notes')}>
              <FileText size={15} /> Session notes {note?.signedAt && note.sharedSummary && <span className="h-1.5 w-1.5 rounded-full bg-sage-500" />}
            </Button>
          )}
          <Link to={`/app/book/${t.id}`}><Button size="sm" variant="ghost">Book again</Button></Link>
          <span className="ml-auto">
            {b.rating ? <Stars value={b.rating} /> : b.kind === 'session' && (
              <Link to={`/app/sessions/${b.id}/feedback`} className="inline-flex items-center gap-1 text-sm font-semibold text-sage-700 hover:underline"><Star size={14} /> Rate</Link>
            )}
          </span>
        </div>
      ) : (
        <div className="mt-4 flex gap-2">
          <Link to={`/app/book/${t.id}`}><Button size="sm" variant="secondary">Book again</Button></Link>
          {b.cancelReason && <p className="self-center truncate text-xs text-ink-500">Reason: {b.cancelReason}</p>}
        </div>
      )}

      <RescheduleDialog b={b} open={dlg === 'reschedule'} onClose={() => setDlg(null)} />
      <CancelDialog b={b} open={dlg === 'cancel'} onClose={() => setDlg(null)} />
      <NotesDialog b={b} open={dlg === 'notes'} onClose={() => setDlg(null)} />
    </Card>
  )
}

// ------------------------------------------------------------------ 60-second intro video

function script(t: Therapist) {
  const bio = t.bio.split(/(?<=\.)\s+/)
  return [
    { at: 0, text: `Hi, I\u2019m ${t.name}. I\u2019m a ${t.title.toLowerCase()} based in ${t.city}.` },
    { at: 7, text: bio[0] },
    { at: 17, text: bio[1] ?? `Most of the people I see come to me for ${t.concerns.slice(0, 2).join(' and ').replace('-', ' ')}.` },
    { at: 27, text: `In sessions I draw on ${t.approaches.join(', ')}. We go at your pace, and you can always tell me if something isn\u2019t working.` },
    { at: 38, text: `We can talk in ${t.languages.join(', ')}, and switch between them whenever you like.` },
    { at: 46, text: t.inTheirWords },
    { at: 53, text: 'If you\u2019d like, book a free 15-minute intro call and we\u2019ll see if we\u2019re a good fit.' },
  ]
}

const VIDEO_LEN = 60

export function IntroVideoDialog({ t, open, onClose, onBookIntro }: { t: Therapist; open: boolean; onClose: () => void; onBookIntro?: () => void }) {
  const [pos, setPos] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [cc, setCc] = useState(true)
  const lines = useMemo(() => script(t), [t])

  useEffect(() => { if (open) { setPos(0); setPlaying(true) } else setPlaying(false) }, [open])
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setPos((p) => {
      const n = p + 0.25
      if (n >= VIDEO_LEN) { setPlaying(false); return VIDEO_LEN }
      return n
    }), 250)
    return () => clearInterval(id)
  }, [playing])

  const line = [...lines].reverse().find((l) => pos >= l.at)
  const ended = pos >= VIDEO_LEN
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
  const toggle = () => { if (ended) { setPos(0); setPlaying(true) } else setPlaying((p) => !p) }

  return (
    <Dialog open={open} onClose={onClose} tone="dark" size="lg" title={`Meet ${firstName(t.name)}`} description={'60-second intro \u00B7 recorded by the therapist'}>
      <div
        className="relative aspect-video w-full overflow-hidden rounded-2xl"
        style={{ background: `radial-gradient(circle at 30% 30%, hsl(${t.hue} 40% 46%), hsl(${t.hue + 30} 35% 18%))` }}
      >
        <div className="absolute inset-0 grid place-items-center">
          <div className="relative">
            {playing && !muted && <span className="animate-pulse-ring absolute inset-0 rounded-full bg-white/30" />}
            <Avatar name={t.name} hue={t.hue} size={112} className="relative ring-4 ring-white/20" />
          </div>
        </div>
        <span className="absolute left-3 top-3 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-semibold">{t.name} &middot; {t.pronouns}</span>
        {cc && line && pos > 0 && (
          <p className="absolute inset-x-4 bottom-4 mx-auto max-w-lg rounded-lg bg-black/65 px-3 py-2 text-center text-sm leading-snug sm:text-[15px]" aria-live="polite">
            {line.text}
          </p>
        )}
        {(!playing || ended) && (
          <button onClick={toggle} aria-label={ended ? 'Replay' : 'Play'} className="absolute inset-0 grid place-items-center bg-black/20">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-white text-ink-900 shadow-lift">
              {ended ? <RefreshCw size={24} /> : <Play size={26} className="ml-1 fill-ink-900" />}
            </span>
          </button>
        )}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/20">
          {playing ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
        </button>
        <div
          className="relative h-1.5 flex-1 cursor-pointer rounded-full bg-white/15" role="slider" aria-label="Seek" aria-valuemin={0} aria-valuemax={VIDEO_LEN} aria-valuenow={Math.round(pos)} tabIndex={0}
          onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setPos(Math.max(0, Math.min(VIDEO_LEN, ((e.clientX - r.left) / r.width) * VIDEO_LEN))) }}
          onKeyDown={(e) => { if (e.key === 'ArrowRight') setPos((p) => Math.min(VIDEO_LEN, p + 5)); if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - 5)) }}
        >
          <span className="absolute inset-y-0 left-0 rounded-full bg-sage-200" style={{ width: `${(pos / VIDEO_LEN) * 100}%` }} />
        </div>
        <span className="w-20 text-right font-mono text-xs tabular-nums text-white/70">{mmss(pos)} / {mmss(VIDEO_LEN)}</span>
        <button onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Unmute' : 'Mute'} className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10">
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button onClick={() => setCc((c) => !c)} aria-pressed={cc} aria-label="Captions" className={cn('grid h-10 w-10 place-items-center rounded-full hover:bg-white/10', cc && 'bg-white/10')}>
          <Captions size={18} />
        </button>
      </div>
      {onBookIntro && (
        <div className="mt-5 flex flex-col gap-2 rounded-2xl bg-white/5 p-4 sm:flex-row sm:items-center">
          <p className="flex-1 text-sm text-white/80">Not sure yet? A free 15-minute call is the easiest way to find out.</p>
          <Button className="bg-white text-ink-900 hover:bg-sand-100" onClick={onBookIntro}>Book free intro call</Button>
        </div>
      )}
    </Dialog>
  )
}
