import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Ambulance, CircleCheck, ClipboardList, Clock, HeartHandshake, PhoneCall, RotateCcw, ShieldAlert, Siren, UserCheck, Volume2, VolumeX, Zap } from 'lucide-react'
import { useDb } from '../../backend/db'
import { fmtAgo, fmtDayTime, fmtTime } from '../../backend/time'
import type { CrisisFlag, DB } from '../../backend/types'
import { BRAND } from '../../brand'
import { cn } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import {
  ADMIN_ACTOR, CALL_TEMPLATES, ESCALATION_TARGETS, assignCrisis, escalateCrisis, logCallOutcome, reopenCrisis, resolveCrisis, simulateCrisis,
} from './actions'
import { useAdmin } from './ctx'
import { Btn, Dialog, Drawer, Empty, Field, PageHeader, Panel, Pill, Select, TextArea, useMediaQuery, useNow, useToast, type Tone } from './kit'
import { SLA_MIN, displayClient, firstContact, fmtClock, fmtDuration, isEscalated } from './metrics'

const SOURCE_LABEL: Record<CrisisFlag['source'], string> = {
  intake: 'Intake text', message: 'Message', assessment: 'PHQ-9 item 9', journal: 'Journal', callback: 'Callback request',
}
const STATUS_TONE: Record<CrisisFlag['status'], Tone> = { open: 'red', 'in-progress': 'amber', resolved: 'green' }
const STATUS_LABEL: Record<CrisisFlag['status'], string> = { open: 'Open', 'in-progress': 'In progress', resolved: 'Resolved' }

/** Live SLA readout: counts up until first human contact, then freezes. */
function Sla({ f, now, large }: { f: CrisisFlag; now: number; large?: boolean }) {
  const start = new Date(f.at).getTime()
  const contact = firstContact(f)
  const elapsed = (contact ?? now) - start
  const breached = elapsed > SLA_MIN * 60000
  if (contact) {
    return (
      <span className={cn('inline-flex items-center gap-1 font-semibold tabular-nums', large ? 'text-sm' : 'text-xs', breached ? 'text-danger' : 'text-sage-700')}>
        <CircleCheck size={large ? 16 : 13} /> Contacted in {fmtClock(elapsed)}
      </span>
    )
  }
  return (
    <span
      className={cn('inline-flex items-center gap-1 rounded-md font-semibold tabular-nums', large ? 'px-2 py-1 text-base' : 'px-1.5 py-0.5 text-xs', breached ? 'bg-danger text-white' : 'bg-family-soft text-[#7a4f12]')}
      role="timer" aria-label={`${fmtClock(elapsed)} since flag${breached ? ', SLA breached' : ''}`}
    >
      <Clock size={large ? 16 : 12} /> {fmtClock(elapsed)}{breached && large ? ' \u00B7 over SLA' : ''}
    </span>
  )
}

function clientOf(db: DB, f: CrisisFlag) { return db.clients.find((c) => c.id === f.clientId) }

function FlagCard({ f, db, now, selected, fresh, onSelect }: { f: CrisisFlag; db: DB; now: number; selected: boolean; fresh: boolean; onSelect: () => void }) {
  const c = clientOf(db, f)
  const t = f.therapistId ? getTherapist(f.therapistId) : undefined
  return (
    <motion.li layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="relative">
      {fresh && <span className="animate-pulse-ring pointer-events-none absolute inset-0 rounded-xl ring-2 ring-danger" />}
      <button
        onClick={onSelect} aria-current={selected}
        className={cn('relative block w-full rounded-xl bg-surface p-3 text-left ring-1 transition', selected ? 'ring-2 ring-sage-500' : 'ring-sand-200 hover:ring-sand-300', fresh && 'bg-danger-soft/40')}
      >
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 truncate text-sm font-semibold text-ink-900">{displayClient(c)}</p>
          {f.status !== 'resolved' ? <Sla f={f} now={now} /> : <span className="text-xs text-ink-500">{fmtAgo(f.log[f.log.length - 1]?.at ?? f.at)}</span>}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <Pill tone={f.source === 'callback' ? 'blue' : 'neutral'}>{SOURCE_LABEL[f.source]}</Pill>
          {isEscalated(f) && <Pill tone="red">Escalated</Pill>}
          {fresh && <Pill tone="red" dot>New</Pill>}
        </div>
        <p className="mt-1.5 line-clamp-2 text-[13px] text-ink-700">&ldquo;{f.excerpt}&rdquo;</p>
        <p className="mt-1.5 truncate text-xs text-ink-500">
          {t ? t.name : 'No linked therapist'} · {fmtAgo(f.at)}{f.assignee ? ` · ${f.assignee === ADMIN_ACTOR ? 'You' : f.assignee}` : ''}
        </p>
      </button>
    </motion.li>
  )
}

type DialogKind = null | 'call' | 'escalate' | 'resolve'

function FlagDetail({ f, db, now }: { f: CrisisFlag; db: DB; now: number }) {
  const toast = useToast()
  const [dlg, setDlg] = useState<DialogKind>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const c = clientOf(db, f)
  const t = f.therapistId ? getTherapist(f.therapistId) : undefined
  const mine = f.assignee === ADMIN_ACTOR
  const priorFlags = db.crises.filter((x) => x.clientId === f.clientId && x.id !== f.id).length

  const assign = async () => {
    setBusy('assign')
    await assignCrisis(f.id)
    setBusy(null)
    toast.push({ tone: 'success', title: 'Assigned to you', body: t ? `${t.name} has been notified.` : 'Logged to the flag and audit trail.' })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold text-ink-900">{displayClient(c)}</h2>
            <Pill tone={STATUS_TONE[f.status]} dot>{STATUS_LABEL[f.status]}</Pill>
            {isEscalated(f) && <Pill tone="red">Escalated</Pill>}
          </div>
          <p className="mt-0.5 text-[13px] text-ink-500">
            {c ? `${c.pronouns || 'pronouns not set'} · ${c.age ? `${c.age} y` : 'age n/a'} · ${c.city || 'city n/a'} · ${c.entry} entry` : 'Client record not found'}
            {c?.entry === 'family' && ' · minor: contact the verified parent'}
          </p>
        </div>
        {f.status !== 'resolved' ? <Sla f={f} now={now} large /> : <Pill tone="green">Closed {fmtAgo(f.log[f.log.length - 1]?.at ?? f.at)}</Pill>}
      </div>

      <div className="rounded-xl bg-sand-50 p-4 ring-1 ring-sand-200">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">{SOURCE_LABEL[f.source]} · {fmtDayTime(f.at)}</p>
        <p className="mt-1.5 text-[15px] leading-relaxed text-ink-900">&ldquo;{f.excerpt}&rdquo;</p>
        <p className="mt-2 text-xs text-ink-500">Only the triggering excerpt is shown to operations. Session notes and journals stay private.</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-3">
        <div><dt className="text-xs font-semibold text-ink-500">Linked therapist</dt><dd className="mt-0.5 text-ink-900">{t ? <Link className="hover:underline" to={`/admin/therapists/${t.id}`}>{t.name}</Link> : '\u2014'}</dd></div>
        <div><dt className="text-xs font-semibold text-ink-500">Assignee</dt><dd className="mt-0.5 text-ink-900">{f.assignee ? (mine ? 'You' : f.assignee) : 'Unassigned'}</dd></div>
        <div><dt className="text-xs font-semibold text-ink-500">Risk level</dt><dd className="mt-0.5 capitalize text-ink-900">{c?.risk ?? '\u2014'}{priorFlags ? ` · ${priorFlags} earlier flag${priorFlags > 1 ? 's' : ''}` : ''}</dd></div>
      </dl>

      {f.status !== 'resolved' ? (
        <div className="flex flex-wrap gap-2">
          {!mine && <Btn variant="primary" onClick={assign} loading={busy === 'assign'}><UserCheck size={15} /> Assign to me</Btn>}
          <Btn onClick={() => setDlg('call')} variant={mine ? 'primary' : 'secondary'}><PhoneCall size={15} /> Log call outcome</Btn>
          <Btn variant="danger-soft" onClick={() => setDlg('escalate')}><Ambulance size={15} /> Escalate</Btn>
          <Btn onClick={() => setDlg('resolve')}><CircleCheck size={15} /> Resolve</Btn>
        </div>
      ) : (
        <Btn onClick={async () => { await reopenCrisis(f.id); toast.push({ tone: 'info', title: 'Flag reopened' }) }}><RotateCcw size={15} /> Reopen</Btn>
      )}

      <div>
        <h3 className="mb-2 text-sm font-semibold text-ink-900">Activity</h3>
        <ol className="relative space-y-3 border-l border-sand-200 pl-4">
          {f.log.map((l, i) => (
            <li key={i} className="relative">
              <span className={cn('absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-surface', l.by === 'System' ? 'bg-ink-300' : l.text.startsWith('Escalated') ? 'bg-danger' : l.text.startsWith('Resolved') ? 'bg-sage-500' : 'bg-campus')} />
              <p className="text-[13px] text-ink-900">{l.text}</p>
              <p className="text-xs text-ink-500">{l.by === ADMIN_ACTOR ? 'You' : l.by} · {fmtTime(l.at)} · {fmtAgo(l.at)}</p>
            </li>
          ))}
        </ol>
      </div>

      <CallDialog open={dlg === 'call'} onClose={() => setDlg(null)} f={f} />
      <EscalateDialog open={dlg === 'escalate'} onClose={() => setDlg(null)} f={f} minor={c?.entry === 'family'} />
      <ResolveDialog open={dlg === 'resolve'} onClose={() => setDlg(null)} f={f} />
    </div>
  )
}

function TemplatePicker({ onPick, active, options }: { onPick: (t: string) => void; active: string; options: { label: string; text: string }[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.label} onClick={() => onPick(o.text)} className={cn('rounded-md px-2 py-1 text-xs font-semibold ring-1', active === o.text ? 'bg-sage-700 text-white ring-sage-700' : 'bg-surface text-ink-700 ring-sand-300 hover:bg-sand-50')}>{o.label}</button>
      ))}
    </div>
  )
}

function useForm(open: boolean) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [touched, setTouched] = useState(false)
  useEffect(() => { if (open) { setText(''); setBusy(false); setTouched(false) } }, [open])
  return { text, setText, busy, setBusy, touched, setTouched, invalid: text.trim().length < 8 }
}

function CallDialog({ open, onClose, f }: { open: boolean; onClose: () => void; f: CrisisFlag }) {
  const toast = useToast()
  const s = useForm(open)
  const save = async () => {
    s.setTouched(true)
    if (s.invalid) return
    s.setBusy(true)
    await logCallOutcome(f.id, s.text.trim())
    s.setBusy(false)
    onClose()
    toast.push({ tone: 'success', title: 'Call outcome logged', body: f.therapistId ? 'The therapist has been notified.' : undefined })
  }
  return (
    <Dialog open={open} onClose={onClose} title="Log call outcome" footer={<><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={save} loading={s.busy}>Save to log</Btn></>}>
      <p className="mb-3">Pick a template and edit it. Write what happened, not clinical interpretation.</p>
      <TemplatePicker options={CALL_TEMPLATES} active={s.text} onPick={s.setText} />
      <div className="mt-3">
        <Field label="Outcome" error={s.touched && s.invalid ? 'Add a short description of the call.' : undefined}>
          <TextArea value={s.text} onChange={(e) => s.setText(e.target.value)} rows={4} placeholder="e.g. Reached client by phone at 9:42 PM..." />
        </Field>
      </div>
    </Dialog>
  )
}

function EscalateDialog({ open, onClose, f, minor }: { open: boolean; onClose: () => void; f: CrisisFlag; minor: boolean }) {
  const toast = useToast()
  const s = useForm(open)
  const [target, setTarget] = useState<string>(ESCALATION_TARGETS[0])
  const [ack, setAck] = useState(false)
  useEffect(() => { if (open) { setTarget(ESCALATION_TARGETS[0]); setAck(false) } }, [open])
  const save = async () => {
    s.setTouched(true)
    if (s.invalid || !ack) return
    s.setBusy(true)
    await escalateCrisis(f.id, target, s.text.trim())
    s.setBusy(false)
    onClose()
    toast.push({ tone: 'success', title: `Escalated to ${target}`, body: 'Stay on the line if you can. The therapist has been notified.' })
  }
  return (
    <Dialog open={open} onClose={onClose} tone="danger" title="Escalate to emergency services" width="max-w-xl"
      footer={<><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="danger" onClick={save} loading={s.busy} disabled={!ack}><Siren size={15} /> Confirm escalation</Btn></>}>
      <div className="rounded-lg bg-sand-50 p-3 ring-1 ring-sand-200">
        <p className="font-semibold text-ink-900">Escalate only when there is imminent risk to life:</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5">
          <li>The person has a plan and access to means, or has already acted.</li>
          <li>You cannot confirm they are safe and contact was lost mid-call.</li>
          <li>A third party (for example a parent) reports immediate danger.</li>
        </ul>
        <p className="mt-2">For distress without immediate danger, stay with the person, share {BRAND.crisisLine.name} {BRAND.crisisLine.number}, and log a call outcome instead. Escalation shares the client&rsquo;s name and location with responders, which is permitted to prevent serious harm (MHCA 2017 s.23).</p>
        {minor && <p className="mt-2 font-semibold text-ink-900">Minor account: inform the verified parent at the same time.</p>}
      </div>
      <div className="mt-4 grid gap-3">
        <Field label="Escalate to">
          <Select value={target} onChange={(e) => setTarget(e.target.value)}>{ESCALATION_TARGETS.map((x) => <option key={x}>{x}</option>)}</Select>
        </Field>
        <Field label="What you observed" error={s.touched && s.invalid ? 'Describe the immediate risk (saved to the log).' : undefined}>
          <TextArea value={s.text} onChange={(e) => s.setText(e.target.value)} rows={3} placeholder="e.g. Client stated they have pills with them and stopped responding." />
        </Field>
        <label className="flex items-start gap-2 text-[13px] text-ink-900">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#b4443a]" />
          I believe there is an imminent risk to life and I have tried to keep the person on the line.
        </label>
      </div>
    </Dialog>
  )
}

const RESOLVE_TEMPLATES = [
  { label: 'Safe, plan agreed', text: 'Client safe. Safety plan reviewed; therapist to follow up in the next session.' },
  { label: 'Handed to therapist', text: 'Client safe for now. Linked therapist has taken over and booked an urgent session.' },
  { label: 'False positive', text: 'Reviewed with client: phrase was not about self-harm. No further action.' },
  { label: 'Emergency services', text: 'Emergency services attended. Client is receiving in-person care.' },
]

function ResolveDialog({ open, onClose, f }: { open: boolean; onClose: () => void; f: CrisisFlag }) {
  const toast = useToast()
  const s = useForm(open)
  const save = async () => {
    s.setTouched(true)
    if (s.invalid) return
    s.setBusy(true)
    await resolveCrisis(f.id, s.text.trim())
    s.setBusy(false)
    onClose()
    toast.push({ tone: 'success', title: 'Flag resolved', body: 'The client sees an updated status in their app.' })
  }
  return (
    <Dialog open={open} onClose={onClose} title="Resolve with summary" footer={<><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={save} loading={s.busy}>Resolve flag</Btn></>}>
      {!firstContact(f) && <p className="mb-3 rounded-lg bg-family-soft px-3 py-2 text-[13px] text-[#7a4f12]">No human contact has been logged yet. Resolve only if this was reviewed elsewhere.</p>}
      <TemplatePicker options={RESOLVE_TEMPLATES} active={s.text} onPick={s.setText} />
      <div className="mt-3">
        <Field label="Summary" hint="Shared with the linked therapist." error={s.touched && s.invalid ? 'A summary is required.' : undefined}>
          <TextArea value={s.text} onChange={(e) => s.setText(e.target.value)} rows={3} />
        </Field>
      </div>
    </Dialog>
  )
}

export function CrisisDesk() {
  const db = useDb()
  const now = useNow(1000)
  const toast = useToast()
  const { sound, setSound, fresh } = useAdmin()
  const [params, setParams] = useSearchParams()
  const [showResolved, setShowResolved] = useState(true)
  const isWide = useMediaQuery('(min-width: 1024px)')

  const sorted = useMemo(() => [...db.crises].sort((a, b) => b.at.localeCompare(a.at)), [db.crises])
  const queues = {
    open: sorted.filter((f) => f.status === 'open'),
    'in-progress': sorted.filter((f) => f.status === 'in-progress'),
    resolved: sorted.filter((f) => f.status === 'resolved'),
  }
  const selId = params.get('flag') ?? (isWide ? (queues.open[0] ?? queues['in-progress'][0] ?? queues.resolved[0])?.id : undefined)
  const selected = db.crises.find((f) => f.id === selId)
  const select = (id: string | null) => setParams((p) => { const n = new URLSearchParams(p); if (id) n.set('flag', id); else n.delete('flag'); return n }, { replace: true })
  const overdue = [...queues.open, ...queues['in-progress']].filter((f) => !firstContact(f) && now - new Date(f.at).getTime() > SLA_MIN * 60000).length
  const responses = db.crises.map((f) => { const c = firstContact(f); return c ? (c - new Date(f.at).getTime()) / 60000 : null }).filter((x): x is number => x !== null).sort((a, b) => a - b)
  const med = responses.length ? responses[Math.floor(responses.length / 2)] : null

  const section = (status: CrisisFlag['status'], list: CrisisFlag[]) => (
    <section key={status} aria-label={STATUS_LABEL[status]}>
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-ink-500">
          {STATUS_LABEL[status]} <span className="rounded bg-sand-200 px-1.5 text-[11px] tabular-nums text-ink-700">{list.length}</span>
        </h2>
        {status === 'resolved' && list.length > 0 && <button onClick={() => setShowResolved((v) => !v)} className="text-xs font-semibold text-sage-700 hover:underline">{showResolved ? 'Hide' : 'Show'}</button>}
      </div>
      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-sand-300 px-3 py-4 text-center text-[13px] text-ink-500">{status === 'open' ? 'No open flags. New flags appear here instantly.' : status === 'in-progress' ? 'Nothing in progress.' : 'No resolved flags yet.'}</p>
      ) : (status !== 'resolved' || showResolved) && (
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {list.map((f) => <FlagCard key={f.id} f={f} db={db} now={now} selected={f.id === selected?.id} fresh={fresh.has(f.id)} onSelect={() => select(f.id)} />)}
          </AnimatePresence>
        </ul>
      )}
    </section>
  )

  return (
    <div>
      <PageHeader
        title="Crisis desk"
        sub={`Every flag needs human contact within ${SLA_MIN} minutes. Flags from intake, messages, PHQ-9 item 9 and callback requests arrive here live.`}
        actions={<>
          <Btn onClick={() => setSound(!sound)} aria-pressed={sound}>{sound ? <Volume2 size={15} /> : <VolumeX size={15} />} Sound {sound ? 'on' : 'off'}</Btn>
          <Btn variant="ghost" onClick={() => { simulateCrisis(); toast.push({ tone: 'info', title: 'Demo flag raised', body: 'Same path as a flag from the customer app.' }) }}><Zap size={15} /> Simulate flag</Btn>
        </>}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Open', value: queues.open.length, tone: queues.open.length ? 'text-danger' : 'text-ink-900', icon: ShieldAlert },
          { label: 'In progress', value: queues['in-progress'].length, tone: 'text-ink-900', icon: HeartHandshake },
          { label: `Past ${SLA_MIN}-min SLA, no contact`, value: overdue, tone: overdue ? 'text-danger' : 'text-ink-900', icon: Clock },
          { label: 'Median response', value: fmtDuration(med), tone: med !== null && med > SLA_MIN ? 'text-danger' : 'text-ink-900', icon: ClipboardList },
        ].map((s) => (
          <Panel key={s.label} className="flex items-center gap-3 p-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-sand-100 text-ink-700"><s.icon size={17} /></span>
            <div className="min-w-0"><p className="truncate text-xs font-semibold text-ink-500">{s.label}</p><p className={cn('text-lg font-semibold tabular-nums', s.tone)}>{s.value}</p></div>
          </Panel>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <div className="space-y-5">
          {section('open', queues.open)}
          {section('in-progress', queues['in-progress'])}
          {section('resolved', queues.resolved)}
        </div>
        {isWide && (
          <Panel className="sticky top-20 self-start p-5">
            {selected ? <FlagDetail key={selected.id} f={selected} db={db} now={now} /> : <Empty icon={<ShieldAlert size={20} />} title="Select a flag" body="Pick a flag on the left to see the excerpt, activity log and actions." />}
          </Panel>
        )}
      </div>

      {!isWide && (
        <Drawer open={!!selected} onClose={() => select(null)} title="Crisis flag" sub={selected ? `${SOURCE_LABEL[selected.source]} · ${fmtAgo(selected.at)}` : undefined}>
          {selected && <FlagDetail f={selected} db={db} now={now} />}
        </Drawer>
      )}
    </div>
  )
}
