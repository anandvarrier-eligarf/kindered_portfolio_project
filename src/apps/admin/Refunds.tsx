import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, ReceiptIndianRupee, Scale, X } from 'lucide-react'
import { POLICY_HOURS } from '../../backend/actions'
import { useDb } from '../../backend/db'
import { fmtAgo, fmtDayTime } from '../../backend/time'
import type { Booking, DB, Refund } from '../../backend/types'
import { rupees } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import { decideRefund, type RefundX } from './actions'
import { PAY_LABEL, StatusPill, bookingTimeline } from './Bookings'
import { Btn, ConfirmDialog, Empty, PageHeader, Panel, Pill, Segmented, useToast, type Tone } from './kit'
import { displayClient } from './metrics'

interface Policy { verdict: 'refund' | 'discretion' | 'decline'; text: string }

export function refundPolicy(r: Refund, b?: Booking): Policy {
  const reason = r.reason.toLowerCase()
  if (/twice|duplicate|double/.test(reason)) return { verdict: 'refund', text: 'Duplicate charge. Always refund in full to the original payment method.' }
  if (!b) return { verdict: 'discretion', text: 'Booking record not found. Check the payment gateway before deciding.' }
  if (b.status === 'cancelled' && b.cancelledBy !== 'client') return { verdict: 'refund', text: `Cancelled by the ${b.cancelledBy}. Clients are never charged for cancellations they didn\u2019t make.` }
  if (b.status === 'cancelled') {
    const late = /12 hours|last minute|late/.test(reason)
    return late
      ? { verdict: 'discretion', text: `Client cancelled inside the ${POLICY_HOURS}-hour window, which is normally non-refundable. Emergencies can be refunded at ops discretion.` }
      : { verdict: 'refund', text: `Client cancelled with more than ${POLICY_HOURS} hours\u2019 notice. Free cancellation applies.` }
  }
  if (b.status === 'no-show') return { verdict: 'decline', text: 'Marked as a no-show. Non-refundable unless a platform-side technical failure is confirmed in call logs.' }
  if (/late|dropped|cut short|technical|audio|video/.test(reason)) return { verdict: 'discretion', text: 'Service-quality claim on a completed session. Check call logs; partial or full refund at ops discretion. The therapist\u2019s share is adjusted if refunded.' }
  return { verdict: 'discretion', text: 'Completed session. Refund at ops discretion.' }
}

const VERDICT: Record<Policy['verdict'], { label: string; tone: Tone }> = {
  refund: { label: 'Policy: refund', tone: 'green' },
  discretion: { label: 'Policy: discretionary', tone: 'amber' },
  decline: { label: 'Policy: decline', tone: 'red' },
}
const R_TONE: Record<Refund['status'], Tone> = { open: 'blue', approved: 'green', denied: 'red' }

function RefundCard({ r, db }: { r: RefundX; db: DB }) {
  const toast = useToast()
  const [dlg, setDlg] = useState<null | 'approved' | 'denied'>(null)
  const b = db.bookings.find((x) => x.id === r.bookingId)
  const c = db.clients.find((x) => x.id === r.clientId)
  const t = getTherapist(r.therapistId)
  const p = refundPolicy(r, b)
  return (
    <Panel className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/admin/clients/${r.clientId}`} className="text-sm font-semibold text-ink-900 hover:underline">{displayClient(c)}</Link>
            <Pill tone={R_TONE[r.status]} dot>{r.status === 'open' ? 'Open' : r.status === 'approved' ? 'Approved' : 'Denied'}</Pill>
            {r.status === 'open' && <Pill tone={VERDICT[p.verdict].tone}>{VERDICT[p.verdict].label}</Pill>}
          </div>
          <p className="mt-0.5 text-[13px] text-ink-500">with {t?.name} · requested {fmtAgo(r.at)} · {b ? <Link to={`/admin/bookings?id=${b.id}`} className="hover:underline">{b.id}</Link> : r.bookingId}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-semibold tabular-nums text-ink-900">{rupees(r.amount)}</p>
          {b && <p className="text-xs text-ink-500">{PAY_LABEL[b.paidWith]}</p>}
        </div>
      </div>

      <p className="mt-3 rounded-lg bg-sand-50 px-3 py-2 text-[13px] text-ink-900 ring-1 ring-sand-200">&ldquo;{r.reason}&rdquo;</p>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink-500"><Scale size={13} /> Policy context</p>
          <p className="text-[13px] leading-relaxed text-ink-700">{p.text}</p>
          <p className="mt-1 text-xs text-ink-500">Free cancellation up to {POLICY_HOURS} h before start. Refunds take 5–7 working days.</p>
        </div>
        {b && (
          <div>
            <p className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-ink-500">Session · {fmtDayTime(b.start)} <StatusPill s={b.status} /></p>
            <ol className="space-y-1 text-[13px]">
              {bookingTimeline(db, b).filter((x) => !x.label.startsWith('Refund')).map((x, i) => (
                <li key={i} className="flex gap-2"><span className="w-28 shrink-0 text-xs tabular-nums text-ink-500">{x.at ? fmtDayTime(x.at) : '\u2014'}</span><span className="text-ink-700">{x.label}{x.detail ? ` · ${x.detail}` : ''}</span></li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {r.status === 'open' ? (
        <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-sand-100 pt-3">
          <Btn variant="danger-soft" onClick={() => setDlg('denied')}><X size={15} /> Deny</Btn>
          <Btn variant="primary" onClick={() => setDlg('approved')}><Check size={15} /> Approve {rupees(r.amount)}</Btn>
        </div>
      ) : (
        <p className="mt-3 border-t border-sand-100 pt-3 text-xs text-ink-500">
          {r.status === 'approved' ? 'Approved' : 'Denied'} {r.resolvedAt ? fmtAgo(r.resolvedAt) : ''}{r.decidedBy ? ` by ${r.decidedBy}` : ''}{r.note ? ` · \u201C${r.note}\u201D` : ''}
        </p>
      )}

      <ConfirmDialog
        open={dlg === 'approved'} onClose={() => setDlg(null)} title={`Approve ${rupees(r.amount)} refund?`} confirmLabel="Approve and notify client"
        body={<p>{displayClient(c)} is notified now. {t?.name}&rsquo;s share ({rupees(Math.round(r.amount * 0.75))}) is deducted from the next payout.</p>}
        reasonLabel="Note to client" reasonOptions={['Sorry about the disruption. Full refund issued.', 'Refunded as a one-time goodwill gesture.', 'Duplicate charge reversed.']}
        onConfirm={async (n) => { await decideRefund(r.id, 'approved', n); toast.push({ tone: 'success', title: 'Refund approved', body: `${displayClient(c)} has been notified.` }) }}
      />
      <ConfirmDialog
        open={dlg === 'denied'} onClose={() => setDlg(null)} tone="danger" title="Deny this refund?" confirmLabel="Deny refund"
        body={<p>The client is notified with your note and can reply to support.</p>}
        reasonLabel="Note to client" reasonOptions={[`Cancelled inside the ${POLICY_HOURS}-hour window, which is non-refundable.`, 'Call logs show the session ran its full length.', 'No-shows are non-refundable.']}
        onConfirm={async (n) => { await decideRefund(r.id, 'denied', n); toast.push({ tone: 'success', title: 'Refund denied', body: 'The client has been notified.' }) }}
      />
    </Panel>
  )
}

export function Refunds() {
  const db = useDb()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('status') ?? 'open') as Refund['status'] | 'all'
  const list = useMemo(() => [...db.refunds].sort((a, b) => b.at.localeCompare(a.at)) as RefundX[], [db.refunds])
  const filtered = list.filter((r) => tab === 'all' || r.status === tab)
  const count = (s: string) => list.filter((r) => s === 'all' || r.status === s).length
  const openTotal = list.filter((r) => r.status === 'open').reduce((s, r) => s + r.amount, 0)

  return (
    <div>
      <PageHeader title="Refunds and disputes" sub={`${count('open')} open requests worth ${rupees(openTotal)}. Each shows the policy that applies and the session timeline.`} />
      <div className="mb-3">
        <Segmented label="Status" value={tab} onChange={(v) => setParams(v === 'open' ? {} : { status: v }, { replace: true })}
          options={(['open', 'approved', 'denied', 'all'] as const).map((s) => ({ value: s, label: `${s[0].toUpperCase() + s.slice(1)} ${count(s)}` }))} />
      </div>
      {filtered.length === 0 ? (
        <Panel><Empty icon={<ReceiptIndianRupee size={20} />} title={tab === 'open' ? 'No open refund requests' : 'Nothing here yet'} body="Requests from the customer app and refunds issued from Bookings appear here." /></Panel>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">{filtered.map((r) => <RefundCard key={r.id} r={r} db={db} />)}</div>
      )}
    </div>
  )
}
