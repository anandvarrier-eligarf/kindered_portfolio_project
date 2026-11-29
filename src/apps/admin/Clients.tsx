import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, EyeOff, Lock, MessageSquare, Search, UserRound } from 'lucide-react'
import { useDb } from '../../backend/db'
import { fmtDayTime } from '../../backend/time'
import type { Client } from '../../backend/types'
import { rupees } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import type { EntryPoint } from '../../data/types'
import { undoVerifyConsent, verifyConsent, type RefundX } from './actions'
import { ContactDialog, PAY_LABEL, StatusPill } from './Bookings'
import {
  Btn, ConfirmDialog, DataTable, Empty, PageHeader, Pager, Panel, PanelHeader, Pill, Select, Stat, TextInput, sortRows, usePaged, useToast,
  type Col, type SortState, type Tone,
} from './kit'
import { ENTRIES, ENTRY_META, displayClient, fmtDate, realClients } from './metrics'

const RISK_TONE: Record<Client['risk'], Tone> = { none: 'neutral', low: 'blue', elevated: 'amber', high: 'red' }
const CONSENT: Record<Client['consent'], { label: string; tone: Tone }> = {
  'not-needed': { label: 'Not needed', tone: 'neutral' },
  pending: { label: 'Pending', tone: 'amber' },
  given: { label: 'Given, unverified', tone: 'blue' },
  verified: { label: 'Verified', tone: 'green' },
}

function PrivacyNotice() {
  return (
    <div className="mb-4 flex gap-2.5 rounded-xl bg-sand-100 px-4 py-3 text-[13px] text-ink-700">
      <Lock size={16} className="mt-0.5 shrink-0 text-ink-700" />
      <p><b className="text-ink-900">Clinical content is not visible to operations staff.</b> Session notes, messages, journals, moods and assessment answers stay between client and therapist (Mental Healthcare Act 2017, s.23). You see only what you need to run bookings, payments and consent.</p>
    </div>
  )
}

function EntryDot({ e }: { e: EntryPoint }) {
  return <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: ENTRY_META[e].color }} />{ENTRY_META[e].label}</span>
}

export function Clients() {
  const db = useDb()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [entry, setEntry] = useState<'all' | EntryPoint>('all')
  const [risk, setRisk] = useState<'all' | Client['risk']>('all')
  const [consent, setConsent] = useState<'all' | 'pending'>('all')
  const [sort, setSort] = useState<SortState>({ key: 'created', dir: 'desc' })
  const counts = useMemo(() => {
    const m = new Map<string, { done: number; next?: string }>()
    const now = new Date().toISOString()
    db.bookings.forEach((b) => {
      const x = m.get(b.clientId) ?? { done: 0 }
      if (b.status === 'completed') x.done++
      if (b.status === 'confirmed' && b.start > now && (!x.next || b.start < x.next)) x.next = b.start
      m.set(b.clientId, x)
    })
    return m
  }, [db.bookings])

  const cols: Col<Client>[] = [
    { key: 'name', header: 'Client', sort: (c) => displayClient(c), cell: (c) => <span className="font-semibold text-ink-900">{displayClient(c)}</span> },
    { key: 'entry', header: 'Entry', sort: (c) => c.entry, cell: (c) => <EntryDot e={c.entry} /> },
    { key: 'created', header: 'Joined', sort: (c) => c.createdAt, cell: (c) => fmtDate(c.createdAt) },
    { key: 'sessions', header: 'Sessions', align: 'right', sort: (c) => counts.get(c.id)?.done ?? 0, cell: (c) => counts.get(c.id)?.done ?? 0 },
    { key: 'next', header: 'Next session', wide: true, sort: (c) => counts.get(c.id)?.next ?? 'z', cell: (c) => { const n = counts.get(c.id)?.next; return n ? fmtDayTime(n) : <span className="text-ink-500">None booked</span> } },
    { key: 'consent', header: 'Consent', wide: true, cell: (c) => c.entry === 'family' ? <Pill tone={CONSENT[c.consent].tone}>{CONSENT[c.consent].label}</Pill> : <span className="text-ink-500">{'\u2014'}</span> },
    { key: 'risk', header: 'Risk', sort: (c) => ['none', 'low', 'elevated', 'high'].indexOf(c.risk), cell: (c) => <Pill tone={RISK_TONE[c.risk]} dot>{c.risk === 'none' ? 'None' : c.risk[0].toUpperCase() + c.risk.slice(1)}</Pill> },
  ]
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return sortRows(realClients(db).filter((c) =>
      (entry === 'all' || c.entry === entry) && (risk === 'all' || c.risk === risk) &&
      (consent === 'all' || (c.entry === 'family' && (c.consent === 'pending' || c.consent === 'given'))) &&
      (!s || `${displayClient(c)} ${c.city} ${c.id}`.toLowerCase().includes(s))), cols, sort)
  }, [db, q, entry, risk, consent, sort]) // eslint-disable-line react-hooks/exhaustive-deps
  const pg = usePaged(rows, 20, `${q}${entry}${risk}${consent}${sort?.key}${sort?.dir}`)
  const pendingCount = realClients(db).filter((c) => c.entry === 'family' && (c.consent === 'pending' || c.consent === 'given')).length

  return (
    <div>
      <PageHeader title="Clients" sub={`${realClients(db).length} clients. Operational data only.`} />
      <PrivacyNotice />
      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-sand-200 p-3">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-500" />
            <TextInput aria-label="Search clients" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, city or ID" className="pl-8" />
          </div>
          <Select aria-label="Entry point" value={entry} onChange={(e) => setEntry(e.target.value as 'all' | EntryPoint)} className="w-auto">
            <option value="all">All entry points</option>{ENTRIES.map((e) => <option key={e} value={e}>{ENTRY_META[e].label}</option>)}
          </Select>
          <Select aria-label="Risk" value={risk} onChange={(e) => setRisk(e.target.value as 'all' | Client['risk'])} className="w-auto">
            <option value="all">Any risk</option><option value="high">High</option><option value="elevated">Elevated</option><option value="low">Low</option><option value="none">None</option>
          </Select>
          <Btn size="sm" variant={consent === 'pending' ? 'primary' : 'secondary'} onClick={() => setConsent(consent === 'pending' ? 'all' : 'pending')} aria-pressed={consent === 'pending'}>
            Consent to verify {pendingCount}
          </Btn>
          <span className="ml-auto text-[13px] tabular-nums text-ink-500">{rows.length} result{rows.length === 1 ? '' : 's'}</span>
        </div>
        <DataTable rows={pg.slice} cols={cols} rowKey={(c) => c.id} sort={sort} onSort={setSort} onRowClick={(c) => nav(`/admin/clients/${c.id}`)}
          empty={<Empty icon={<UserRound size={20} />} title={consent === 'pending' ? 'No consents waiting' : 'No clients match'} body={consent === 'pending' ? 'Family accounts with unverified parental consent appear here.' : 'Try clearing a filter.'} />} />
        <Pager {...pg} onPage={pg.setPage} />
      </Panel>
    </div>
  )
}

export function ClientDetail() {
  const { id = '' } = useParams()
  const db = useDb()
  const toast = useToast()
  const nav = useNavigate()
  const c = db.clients.find((x) => x.id === id)
  const [verify, setVerify] = useState(false)
  const [contact, setContact] = useState(false)
  if (!c) return <Empty title="Client not found" action={<Link to="/admin/clients" className="text-sm font-semibold text-sage-700">Back to clients</Link>} />

  const bookings = db.bookings.filter((b) => b.clientId === id).sort((a, b) => b.start.localeCompare(a.start))
  const paid = bookings.filter((b) => b.status !== 'confirmed' && b.paidWith !== 'free' && b.status !== 'cancelled')
  const refunds = db.refunds.filter((r) => r.clientId === id) as RefundX[]
  const spent = paid.filter((b) => b.paidWith !== 'credits').reduce((s, b) => s + b.price, 0)
  const refunded = refunds.filter((r) => r.status === 'approved').reduce((s, r) => s + r.amount, 0)
  const flags = db.crises.filter((f) => f.clientId === id)
  const employer = db.employers.find((e) => e.id === c.employerId)
  const therapistId = bookings[0]?.therapistId
  const canVerify = c.entry === 'family' && (c.consent === 'pending' || c.consent === 'given')
  const prevConsent = c.consent

  return (
    <div>
      <PageHeader
        back={<Link to="/admin/clients" className="mb-3 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft size={14} /> Clients</Link>}
        title={<span className="flex flex-wrap items-center gap-3">{displayClient(c)} <Pill tone={RISK_TONE[c.risk]} dot>Risk: {c.risk}</Pill></span>}
        sub={`${c.id} · joined ${fmtDate(c.createdAt)} · ${ENTRY_META[c.entry].label} entry${c.discreet ? ' · discreet mode on' : ''}`}
        actions={<>
          <span title={therapistId ? undefined : 'No therapist thread yet'}><Btn onClick={() => setContact(true)} disabled={!therapistId}><MessageSquare size={15} /> Contact client</Btn></span>
          {canVerify && <Btn variant="primary" onClick={() => setVerify(true)}><BadgeCheck size={15} /> Verify consent</Btn>}
        </>}
      />
      <PrivacyNotice />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Panel className="p-3.5"><Stat label="Sessions completed" value={bookings.filter((b) => b.status === 'completed').length} sub={`${bookings.filter((b) => b.status === 'no-show').length} no-shows · ${bookings.filter((b) => b.status === 'cancelled').length} cancelled`} /></Panel>
        <Panel className="p-3.5"><Stat label="Paid" value={rupees(spent)} sub={refunded ? `${rupees(refunded)} refunded` : 'No refunds'} /></Panel>
        <Panel className="p-3.5"><Stat label="Credits" value={c.credits} sub={employer ? `via ${employer.name}` : 'No employer plan'} /></Panel>
        <Panel className="p-3.5"><Stat label="Safety flags" value={flags.length} sub={flags.length ? `${flags.filter((f) => f.status !== 'resolved').length} open · details on crisis desk` : 'None'} /></Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Panel>
          <PanelHeader title="Bookings" sub={`${bookings.length} total`} action={<Link to={`/admin/bookings?q=${encodeURIComponent(c.name)}`} className="text-[13px] font-semibold text-sage-700 hover:underline">Open in Bookings</Link>} />
          {bookings.length === 0 ? <Empty title="No bookings yet" /> : (
            <ul className="divide-y divide-sand-100">
              {bookings.slice(0, 12).map((b) => (
                <li key={b.id}>
                  <button onClick={() => nav(`/admin/bookings?id=${b.id}`)} className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-left text-[13px] hover:bg-sand-50">
                    <span className="w-36 tabular-nums text-ink-900">{fmtDayTime(b.start)}</span>
                    <span className="flex-1 text-ink-700">{getTherapist(b.therapistId)?.name} · <span className="capitalize">{b.mode}</span></span>
                    <span className="tabular-nums text-ink-700">{b.paidWith === 'credits' ? '1 credit' : rupees(b.price)}</span>
                    <StatusPill s={b.status} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {bookings.length > 12 && <p className="border-t border-sand-200 px-4 py-2 text-xs text-ink-500">Showing 12 most recent of {bookings.length}.</p>}
        </Panel>

        <div className="space-y-4">
          {c.entry === 'family' && (
            <Panel>
              <PanelHeader title="Parental consent" sub="DPDP Act 2023: verifiable consent before processing a child's data" />
              <div className="space-y-2 p-4 text-[13px]">
                <div className="flex justify-between"><span className="text-ink-500">Child</span><span className="font-medium text-ink-900">{c.childName ?? '\u2014'}{c.childAge ? `, ${c.childAge}` : ''}</span></div>
                <div className="flex justify-between"><span className="text-ink-500">Parent / guardian</span><span className="font-medium text-ink-900">{c.name || '\u2014'}</span></div>
                <div className="flex items-center justify-between"><span className="text-ink-500">Status</span><Pill tone={CONSENT[c.consent].tone}>{CONSENT[c.consent].label}</Pill></div>
                {canVerify && <p className="rounded-lg bg-family-soft px-3 py-2 text-[#7a4f12]">Sessions for a minor can&rsquo;t start until consent is verified. Check the parent&rsquo;s ID and relationship document, then verify.</p>}
              </div>
            </Panel>
          )}
          <Panel>
            <PanelHeader title="Payments" />
            <ul className="divide-y divide-sand-100 text-[13px]">
              {paid.length === 0 && refunds.length === 0 && <li className="px-4 py-6 text-center text-ink-500">No payments yet.</li>}
              {paid.slice(0, 6).map((b) => (
                <li key={b.id} className="flex justify-between gap-3 px-4 py-2.5"><span className="text-ink-700">{fmtDayTime(b.start)} · {PAY_LABEL[b.paidWith]}</span><span className="tabular-nums text-ink-900">{b.paidWith === 'credits' ? '1 credit' : rupees(b.price)}</span></li>
              ))}
              {refunds.map((r) => (
                <li key={r.id} className="flex justify-between gap-3 px-4 py-2.5"><span className="text-ink-700">Refund · {r.status}{r.resolvedAt ? ` ${fmtDate(r.resolvedAt)}` : ''}</span><span className="tabular-nums text-ink-900">{'\u2212'}{rupees(r.amount)}</span></li>
              ))}
            </ul>
          </Panel>
          <Panel>
            <PanelHeader title="Profile (operational)" />
            <dl className="divide-y divide-sand-100 text-[13px]">
              {[
                ['Pronouns', c.pronouns || '\u2014'], ['Age', c.age || '\u2014'], ['City', c.city || '\u2014'], ['Languages', c.languages.join(', ')],
                ['Wants affirming care', c.wantsAffirming ? 'Yes' : 'No'], ['Discreet mode', c.discreet ? 'On (neutral notifications)' : 'Off'],
              ].map(([k, v]) => <div key={String(k)} className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-ink-500">{k}</dt><dd className="text-right font-medium text-ink-900">{v}</dd></div>)}
            </dl>
            <p className="flex items-center gap-1.5 border-t border-sand-200 px-4 py-2.5 text-xs text-ink-500"><EyeOff size={13} /> Not shown: notes, messages, journal, moods, assessments, intake text.</p>
          </Panel>
        </div>
      </div>

      <ConfirmDialog
        open={verify} onClose={() => setVerify(false)} title="Verify parental consent?" confirmLabel="Mark as verified"
        body={<p>Confirm you have checked {c.name || 'the parent'}&rsquo;s identity and their relationship to {c.childName ?? 'the child'}. This is recorded in the audit log and the parent is notified.</p>}
        onConfirm={async () => {
          await verifyConsent(c.id)
          toast.push({ tone: 'success', title: 'Consent verified', body: 'The parent has been notified.', action: prevConsent !== 'verified' && prevConsent !== 'not-needed' ? { label: 'Undo', run: () => undoVerifyConsent(c.id, prevConsent) } : undefined })
        }}
      />
      {therapistId && <ContactDialog open={contact} onClose={() => setContact(false)} clientId={c.id} therapistId={therapistId} name={displayClient(c)} />}
    </div>
  )
}
