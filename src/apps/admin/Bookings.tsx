import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Ban, CalendarX, Download, MessageSquare, ReceiptIndianRupee, Search, Star, X } from 'lucide-react'
import { POLICY_HOURS, hoursUntil } from '../../backend/actions'
import { useDb } from '../../backend/db'
import { DAY, dateKey, fmtDayTime, startOfDay } from '../../backend/time'
import type { Booking, BookingStatus, DB } from '../../backend/types'
import { rupees } from '../../components/ui'
import { THERAPISTS, getTherapist } from '../../data/therapists'
import type { EntryPoint, SessionMode } from '../../data/types'
import { adminCancel, contactClient, issueRefund, type RefundX } from './actions'
import {
  Btn, ConfirmDialog, DataTable, Dialog, Drawer, Empty, Field, PageHeader, Pager, Panel, Pill, Select, TextArea, TextInput, downloadCsv,
  sortRows, usePaged, useToast, type Col, type SortState, type Tone,
} from './kit'
import { ENTRIES, ENTRY_META, bookingValue, clientIndex, displayClient } from './metrics'

export const STATUS_TONE: Record<BookingStatus, Tone> = { confirmed: 'blue', completed: 'green', cancelled: 'neutral', 'no-show': 'amber' }
const STATUS_LABEL: Record<BookingStatus, string> = { confirmed: 'Upcoming', completed: 'Completed', cancelled: 'Cancelled', 'no-show': 'No-show' }
export const PAY_LABEL: Record<Booking['paidWith'], string> = { upi: 'UPI', card: 'Card', credits: 'Employer credit', free: 'Free' }

const RANGES = {
  all: 'Any date', today: 'Today', next7: 'Next 7 days', past7: 'Last 7 days', past30: 'Last 30 days', upcoming: 'All upcoming', custom: 'On a date',
} as const
type Range = keyof typeof RANGES

function inRange(b: Booking, r: Range, day: string, now: number) {
  const s = new Date(b.start).getTime()
  const today = startOfDay(now).getTime()
  switch (r) {
    case 'all': return true
    case 'today': return s >= today && s < today + DAY
    case 'next7': return s >= now && s < now + 7 * DAY
    case 'past7': return s < now && s >= now - 7 * DAY
    case 'past30': return s < now && s >= now - 30 * DAY
    case 'upcoming': return s >= now
    case 'custom': return !day || dateKey(s) === day
  }
}

export function StatusPill({ s }: { s: BookingStatus }) {
  return <Pill tone={STATUS_TONE[s]} dot>{STATUS_LABEL[s]}</Pill>
}

const PAGE = 20

export function Bookings() {
  const db = useDb()
  const [params, setParams] = useSearchParams()
  const toast = useToast()
  const get = (k: string, d = 'all') => params.get(k) ?? d
  const set = (k: string, v: string, def = 'all') => setParams((p) => { const n = new URLSearchParams(p); if (v === def || !v) n.delete(k); else n.set(k, v); return n }, { replace: true })
  const status = get('status'), mode = get('mode'), entry = get('entry'), therapist = get('therapist'), range = get('range') as Range, day = get('day', '')
  const [q, setQ] = useState(params.get('q') ?? '')
  const [sort, setSort] = useState<SortState>({ key: 'start', dir: 'desc' })
  const openId = params.get('id')
  const idx = useMemo(() => clientIndex(db), [db])

  useEffect(() => { const t = setTimeout(() => set('q', q, ''), 250); return () => clearTimeout(t) }, [q]) // eslint-disable-line react-hooks/exhaustive-deps

  const now = Date.now()
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return db.bookings.filter((b) => {
      const c = idx.get(b.clientId)
      if (status !== 'all' && b.status !== status) return false
      if (mode !== 'all' && b.mode !== mode) return false
      if (entry !== 'all' && c?.entry !== entry) return false
      if (therapist !== 'all' && b.therapistId !== therapist) return false
      if (!inRange(b, range in RANGES ? range : 'all', day, now)) return false
      if (s) {
        const hay = `${b.id} ${displayClient(c)} ${getTherapist(b.therapistId)?.name ?? ''} ${b.cancelReason ?? ''}`.toLowerCase()
        if (!hay.includes(s)) return false
      }
      return true
    })
  }, [db.bookings, idx, status, mode, entry, therapist, range, day, q]) // eslint-disable-line react-hooks/exhaustive-deps

  const cols: Col<Booking>[] = [
    { key: 'start', header: 'Date', sort: (b) => b.start, cell: (b) => <span className="whitespace-nowrap tabular-nums text-ink-900">{fmtDayTime(b.start)}</span> },
    { key: 'client', header: 'Client', sort: (b) => displayClient(idx.get(b.clientId)), cell: (b) => <span className="font-medium text-ink-900">{displayClient(idx.get(b.clientId))}</span> },
    { key: 'entry', header: 'Entry', wide: true, cell: (b) => { const e = idx.get(b.clientId)?.entry; return e ? <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: ENTRY_META[e].color }} />{ENTRY_META[e].label}</span> : '\u2014' } },
    { key: 'therapist', header: 'Therapist', sort: (b) => getTherapist(b.therapistId)?.name ?? '', cell: (b) => getTherapist(b.therapistId)?.name ?? b.therapistId },
    { key: 'mode', header: 'Mode', wide: true, cell: (b) => <span className="capitalize">{b.mode}{b.kind === 'intro' ? ' · intro' : ''}</span> },
    { key: 'status', header: 'Status', sort: (b) => b.status, cell: (b) => <StatusPill s={b.status} /> },
    { key: 'pay', header: 'Payment', wide: true, cell: (b) => PAY_LABEL[b.paidWith] },
    { key: 'amount', header: 'Amount', align: 'right', sort: (b) => bookingValue(b), cell: (b) => <span className="text-ink-900">{b.paidWith === 'credits' ? <span title="Employer credit, valued at list price">1 credit</span> : rupees(b.price)}</span> },
  ]

  const sorted = useMemo(() => sortRows(rows, cols, sort), [rows, sort]) // eslint-disable-line react-hooks/exhaustive-deps
  const pg = usePaged(sorted, PAGE, `${status}${mode}${entry}${therapist}${range}${day}${q}${sort?.key}${sort?.dir}`)
  const filtersOn = [status, mode, entry, therapist, range].some((x) => x !== 'all') || !!q

  const exportCsv = () => {
    downloadCsv(`kindred-bookings-${dateKey(new Date())}.csv`, [
      ['booking_id', 'start_ist', 'client', 'entry_point', 'therapist', 'mode', 'kind', 'status', 'payment', 'amount_inr', 'gross_value_inr', 'cancelled_by', 'cancel_reason', 'created_at'],
      ...sorted.map((b) => {
        const c = idx.get(b.clientId)
        return [b.id, new Date(b.start).toLocaleString('en-IN'), displayClient(c), c?.entry, getTherapist(b.therapistId)?.name, b.mode, b.kind, b.status, b.paidWith, b.price, bookingValue(b), b.cancelledBy, b.cancelReason, new Date(b.createdAt).toLocaleString('en-IN')]
      }),
    ])
    toast.push({ tone: 'success', title: `Exported ${sorted.length} bookings`, body: 'CSV saved to your downloads.' })
  }

  const open = db.bookings.find((b) => b.id === openId)

  return (
    <div>
      <PageHeader
        title="Bookings"
        sub={`${db.bookings.length} bookings across ${THERAPISTS.length} therapists. Click a row for the timeline and actions.`}
        actions={<Btn onClick={exportCsv} disabled={!sorted.length}><Download size={15} /> Export CSV</Btn>}
      />
      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-sand-200 p-3">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-500" />
            <TextInput aria-label="Search bookings" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Client, therapist or booking ID" className="pl-8" />
          </div>
          <Select aria-label="Status" value={status} onChange={(e) => set('status', e.target.value)} className="w-auto">
            <option value="all">All statuses</option>
            {(Object.keys(STATUS_LABEL) as BookingStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </Select>
          <Select aria-label="Mode" value={mode} onChange={(e) => set('mode', e.target.value)} className="w-auto">
            <option value="all">All modes</option>
            {(['video', 'audio', 'chat'] as SessionMode[]).map((m) => <option key={m} value={m} className="capitalize">{m[0].toUpperCase() + m.slice(1)}</option>)}
          </Select>
          <Select aria-label="Entry point" value={entry} onChange={(e) => set('entry', e.target.value)} className="w-auto">
            <option value="all">All entry points</option>
            {ENTRIES.map((e) => <option key={e} value={e}>{ENTRY_META[e as EntryPoint].label}</option>)}
          </Select>
          <Select aria-label="Therapist" value={therapist} onChange={(e) => set('therapist', e.target.value)} className="w-auto max-w-48">
            <option value="all">All therapists</option>
            {THERAPISTS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
          <Select aria-label="Date" value={range} onChange={(e) => set('range', e.target.value)} className="w-auto">
            {(Object.keys(RANGES) as Range[]).map((r) => <option key={r} value={r}>{RANGES[r]}</option>)}
          </Select>
          {range === 'custom' && <TextInput type="date" aria-label="Pick a date" value={day} onChange={(e) => set('day', e.target.value, '')} className="w-auto" />}
          {filtersOn && <Btn variant="ghost" size="sm" onClick={() => { setQ(''); setParams({}, { replace: true }) }}><X size={14} /> Clear</Btn>}
          <span className="ml-auto text-[13px] tabular-nums text-ink-500">{rows.length} result{rows.length === 1 ? '' : 's'}</span>
        </div>
        <DataTable
          rows={pg.slice} cols={cols} rowKey={(b) => b.id} sort={sort} onSort={setSort} cardTitle="client" activeKey={openId ?? undefined}
          onRowClick={(b) => set('id', b.id, '')}
          empty={<Empty icon={<CalendarX size={20} />} title="No bookings match these filters" body="Try widening the date range or clearing a filter." action={<Btn onClick={() => { setQ(''); setParams({}, { replace: true }) }}>Clear filters</Btn>} />}
        />
        <Pager {...pg} onPage={pg.setPage} />
      </Panel>

      <BookingDrawer b={open} db={db} onClose={() => set('id', '', '')} />
    </div>
  )
}

interface TimelineItem { at: string | null; label: string; detail?: string; tone: 'neutral' | 'green' | 'red' | 'amber' | 'blue' }

export function bookingTimeline(db: DB, b: Booking): TimelineItem[] {
  const items: TimelineItem[] = []
  const c = db.clients.find((x) => x.id === b.clientId)
  items.push({ at: b.createdAt, label: 'Booked', detail: `${b.kind === 'intro' ? 'Intro call' : 'Session'} · ${b.mode} · paid with ${PAY_LABEL[b.paidWith]}${b.paidWith !== 'credits' ? ` (${rupees(b.price)})` : ''}`, tone: 'blue' })
  const auditFor = db.audit.filter((a) => a.target === b.id)
  if (b.rescheduledFrom) {
    const a = auditFor.find((x) => x.action === 'rescheduled')
    items.push({ at: a?.at ?? null, label: 'Rescheduled', detail: `From ${fmtDayTime(b.rescheduledFrom)} to ${fmtDayTime(b.start)}${a ? ` by ${a.actor}` : ''}`, tone: 'amber' })
  }
  if (b.status === 'cancelled') {
    const a = auditFor.find((x) => x.action.startsWith('cancelled'))
    items.push({ at: a?.at ?? null, label: `Cancelled by ${b.cancelledBy ?? 'unknown'}`, detail: b.cancelReason, tone: 'red' })
  } else if (b.status === 'completed') {
    items.push({ at: b.start, label: 'Session completed', detail: `${b.durationMin} min${b.rating ? ` · rated ${b.rating}/5` : ''}`, tone: 'green' })
  } else if (b.status === 'no-show') {
    items.push({ at: b.start, label: 'Client did not join', detail: 'Marked as no-show after 15 minutes', tone: 'amber' })
  } else {
    items.push({ at: b.start, label: 'Scheduled', detail: `${displayClient(c)} with ${getTherapist(b.therapistId)?.name}`, tone: 'neutral' })
  }
  db.refunds.filter((r) => r.bookingId === b.id).forEach((r) => {
    const rx = r as RefundX
    items.push({ at: r.at, label: 'Refund requested', detail: `${rupees(r.amount)} · ${r.reason}`, tone: 'amber' })
    if (r.status !== 'open') items.push({ at: r.resolvedAt ?? null, label: `Refund ${r.status}`, detail: [rx.decidedBy, rx.note].filter(Boolean).join(' · ') || undefined, tone: r.status === 'approved' ? 'green' : 'red' })
  })
  return items.sort((x, y) => (x.at ?? '9').localeCompare(y.at ?? '9'))
}

const MSG_TEMPLATES = [
  { label: 'Reschedule help', text: 'Hi, we noticed your session was affected. Reply here and we\u2019ll help you find a new time with your therapist at no extra cost.' },
  { label: 'Refund update', text: 'Your refund has been processed. It usually reaches your account in 5\u20137 working days.' },
  { label: 'Check-in', text: 'Just checking in after your missed session. If anything got in the way, let us know and we can help you rebook.' },
]

export function ContactDialog({ open, onClose, clientId, therapistId, name }: { open: boolean; onClose: () => void; clientId: string; therapistId: string; name: string }) {
  const toast = useToast()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) setText('') }, [open])
  const send = async () => {
    if (text.trim().length < 5) return
    setBusy(true)
    await contactClient(clientId, therapistId, text.trim())
    setBusy(false)
    onClose()
    toast.push({ tone: 'success', title: `Message sent to ${name}`, body: 'Delivered as a system message in their app.' })
  }
  return (
    <Dialog open={open} onClose={onClose} title={`Message ${name}`} footer={<><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={send} loading={busy} disabled={text.trim().length < 5}><MessageSquare size={15} /> Send</Btn></>}>
      <p className="mb-3">Sent as a system message from the support team, in the client&rsquo;s thread with {getTherapist(therapistId)?.name}. Keep it operational; never discuss clinical content.</p>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {MSG_TEMPLATES.map((m) => <button key={m.label} onClick={() => setText(m.text)} className="rounded-md bg-surface px-2 py-1 text-xs font-semibold text-ink-700 ring-1 ring-sand-300 hover:bg-sand-50">{m.label}</button>)}
      </div>
      <Field label="Message"><TextArea value={text} onChange={(e) => setText(e.target.value)} rows={4} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send() }} /></Field>
    </Dialog>
  )
}

export function RefundDialog({ open, onClose, b }: { open: boolean; onClose: () => void; b: Booking }) {
  const toast = useToast()
  const db = useDb()
  const existing = db.refunds.find((r) => r.bookingId === b.id && r.status === 'open')
  const credit = b.paidWith === 'credits'
  const [amount, setAmount] = useState(String(b.price))
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [touched, setTouched] = useState(false)
  useEffect(() => { if (open) { setAmount(String(existing?.amount ?? b.price)); setNote(''); setTouched(false) } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const n = Number(amount)
  const amountErr = !credit && (!Number.isFinite(n) || n <= 0 || n > b.price) ? `Enter an amount between \u20B91 and ${rupees(b.price)}.` : undefined
  const noteErr = note.trim().length < 4 ? 'Add a short note for the audit log.' : undefined
  const go = async () => {
    setTouched(true)
    if (amountErr || noteErr) return
    setBusy(true)
    await issueRefund(b.id, credit ? 0 : Math.round(n), note.trim())
    setBusy(false)
    onClose()
    toast.push({ tone: 'success', title: credit ? 'Credit returned' : `Refund of ${rupees(Math.round(n))} approved`, body: 'The client has been notified.' })
  }
  return (
    <Dialog open={open} onClose={onClose} title={existing ? 'Approve refund request' : 'Issue refund'} footer={<><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={go} loading={busy}>{credit ? 'Return credit' : 'Approve refund'}</Btn></>}>
      {existing && <p className="mb-3 rounded-lg bg-sand-50 px-3 py-2 ring-1 ring-sand-200">Client request: &ldquo;{existing.reason}&rdquo;</p>}
      <div className="grid gap-3">
        {credit ? (
          <p>This session was paid with an employer credit. Approving returns 1 credit to the client&rsquo;s balance.</p>
        ) : (
          <Field label={'Amount (\u20B9)'} error={touched ? amountErr : undefined} hint={`Paid ${rupees(b.price)} by ${PAY_LABEL[b.paidWith]}. Refunds go back to the original method.`}>
            <TextInput type="number" inputMode="numeric" min={1} max={b.price} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
        )}
        <Field label="Note" error={touched ? noteErr : undefined} hint="Shown to the client and saved to the audit log.">
          <TextArea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="e.g. Therapist joined late; full refund as goodwill." />
        </Field>
      </div>
    </Dialog>
  )
}

function BookingDrawer({ b, db, onClose }: { b?: Booking; db: DB; onClose: () => void }) {
  const toast = useToast()
  const [dlg, setDlg] = useState<null | 'cancel' | 'refund' | 'contact'>(null)
  useEffect(() => setDlg(null), [b?.id])
  const c = b ? db.clients.find((x) => x.id === b.clientId) : undefined
  const t = b ? getTherapist(b.therapistId) : undefined
  const canCancel = b?.status === 'confirmed' && hoursUntil(b.start) > 0
  const approved = b ? db.refunds.some((r) => r.bookingId === b.id && r.status === 'approved') : false
  const canRefund = !!b && b.status !== 'confirmed' && (b.price > 0 || b.paidWith === 'credits') && !approved
  const late = b ? hoursUntil(b.start) < POLICY_HOURS : false

  return (
    <Drawer
      open={!!b} onClose={onClose}
      title={b ? `${displayClient(c)} · ${t?.name ?? ''}` : ''}
      sub={b && <span className="inline-flex items-center gap-2">{b.id} · {fmtDayTime(b.start)} <StatusPill s={b.status} /></span>}
      footer={b && <>
        <Btn variant="danger-soft" disabled={!canCancel} onClick={() => setDlg('cancel')} title={canCancel ? undefined : 'Only upcoming sessions can be cancelled'}><Ban size={15} /> Cancel</Btn>
        <Btn disabled={!canRefund} onClick={() => setDlg('refund')} title={approved ? 'Already refunded' : !canRefund ? 'Nothing to refund' : undefined}><ReceiptIndianRupee size={15} /> {approved ? 'Refunded' : 'Issue refund'}</Btn>
        <Btn variant="primary" className="ml-auto" onClick={() => setDlg('contact')}><MessageSquare size={15} /> Contact client</Btn>
      </>}
    >
      {b && (
        <div className="space-y-5">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-[13px]">
            <div><dt className="text-xs font-semibold text-ink-500">Client</dt><dd className="mt-0.5"><Link to={`/admin/clients/${b.clientId}`} className="font-medium text-ink-900 hover:underline">{displayClient(c)}</Link></dd></div>
            <div><dt className="text-xs font-semibold text-ink-500">Therapist</dt><dd className="mt-0.5"><Link to={`/admin/therapists/${b.therapistId}`} className="font-medium text-ink-900 hover:underline">{t?.name}</Link></dd></div>
            <div><dt className="text-xs font-semibold text-ink-500">Entry point</dt><dd className="mt-0.5 text-ink-900">{c ? ENTRY_META[c.entry].label : '\u2014'}</dd></div>
            <div><dt className="text-xs font-semibold text-ink-500">Mode</dt><dd className="mt-0.5 capitalize text-ink-900">{b.mode} · {b.durationMin} min</dd></div>
            <div><dt className="text-xs font-semibold text-ink-500">Payment</dt><dd className="mt-0.5 text-ink-900">{PAY_LABEL[b.paidWith]} · {b.paidWith === 'credits' ? `valued ${rupees(bookingValue(b))}` : rupees(b.price)}</dd></div>
            <div><dt className="text-xs font-semibold text-ink-500">Rating</dt><dd className="mt-0.5 text-ink-900">{b.rating ? <span className="inline-flex items-center gap-1"><Star size={13} className="fill-warning text-warning" /> {b.rating}/5</span> : '\u2014'}</dd></div>
          </dl>
          {canCancel && (
            <p className="rounded-lg bg-sand-50 px-3 py-2 text-[13px] text-ink-700 ring-1 ring-sand-200">
              {late ? `Starts in under ${POLICY_HOURS} h. ` : ''}Ops cancellations are always free for the client; credits are returned automatically.
            </p>
          )}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-ink-900">Timeline</h3>
            <ol className="relative space-y-3.5 border-l border-sand-200 pl-4">
              {bookingTimeline(db, b).map((it, i) => (
                <li key={i} className="relative">
                  <span className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-surface ${{ neutral: 'bg-ink-300', green: 'bg-sage-500', red: 'bg-danger', amber: 'bg-warning', blue: 'bg-campus' }[it.tone]}`} />
                  <p className="text-[13px] font-semibold text-ink-900">{it.label}</p>
                  {it.detail && <p className="text-[13px] text-ink-700">{it.detail}</p>}
                  <p className="text-xs text-ink-500">{it.at ? fmtDayTime(it.at) : 'Time not recorded'}</p>
                </li>
              ))}
            </ol>
          </div>
          <p className="text-xs text-ink-500">Session notes are visible only to the treating therapist.</p>
        </div>
      )}
      {b && <>
        <ConfirmDialog
          open={dlg === 'cancel'} onClose={() => setDlg(null)} tone="danger" title="Cancel this session?" confirmLabel="Cancel session"
          body={<p>{displayClient(c)} and {t?.name} will be notified. The client is not charged{b.paidWith === 'credits' ? ' and their credit is returned' : ''}.</p>}
          reasonLabel="Reason" reasonOptions={['Therapist unavailable', 'Duplicate booking', 'Client request via support', 'Safety: moved to urgent care']}
          onConfirm={async (r) => { await adminCancel(b.id, r); toast.push({ tone: 'success', title: 'Session cancelled', body: 'Client and therapist notified.' }) }}
        />
        <RefundDialog open={dlg === 'refund'} onClose={() => setDlg(null)} b={b} />
        <ContactDialog open={dlg === 'contact'} onClose={() => setDlg(null)} clientId={b.clientId} therapistId={b.therapistId} name={displayClient(c)} />
      </>}
    </Drawer>
  )
}
