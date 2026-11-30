import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CirclePause, CirclePlay, Search, ShieldBan, Star, UserX } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useDb } from '../../backend/db'
import { addDays, fmtDayTime } from '../../backend/time'
import { Avatar, TherapistBadge, rupees } from '../../components/ui'
import { CONCERNS } from '../../data/concerns'
import { REVIEWS, getTherapist } from '../../data/therapists'
import { setTherapistStatus } from './actions'
import {
  Btn, DataTable, Dialog, Empty, Field, PageHeader, Panel, PanelHeader, Pill, Progress, Segmented, Stat, TextArea, TextInput, sortRows,
  useToast, type Col, type SortState, type Tone,
} from './kit'
import { OVERLOAD, WEEK, bookingValue, fmtDate, fmtPct, therapistStats, type TherapistStats } from './metrics'

type TStatus = 'active' | 'paused' | 'suspended'
const ST_TONE: Record<TStatus, Tone> = { active: 'green', paused: 'amber', suspended: 'red' }
const ST_LABEL: Record<TStatus, string> = { active: 'Active', paused: 'Paused', suspended: 'Suspended' }

export function UtilBar({ v }: { v: number }) {
  return (
    <div className="flex min-w-28 items-center gap-2">
      <Progress value={v / 100} tone={v > OVERLOAD ? 'red' : v > 75 ? 'amber' : 'green'} className="w-16" />
      <span className={`tabular-nums ${v > OVERLOAD ? 'font-semibold text-danger' : 'text-ink-700'}`}>{v}%</span>
    </div>
  )
}

export function Therapists() {
  const db = useDb()
  const nav = useNavigate()
  const stats = useMemo(() => therapistStats(db), [db])
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'all' | TStatus>('all')
  const [sort, setSort] = useState<SortState>({ key: 'util', dir: 'desc' })

  const cols: Col<TherapistStats>[] = [
    {
      key: 'name', header: 'Therapist', sort: (s) => s.t.name, cell: (s) => (
        <span className="flex items-center gap-2.5">
          <Avatar name={s.t.name} hue={s.t.hue} size={30} />
          <span className="min-w-0"><span className="block truncate font-semibold text-ink-900">{s.t.name}</span><span className="block truncate text-xs text-ink-500">{s.t.title}</span></span>
        </span>
      ),
    },
    { key: 'lang', header: 'Languages', wide: true, cell: (s) => <span className="text-ink-700">{s.t.languages.join(', ')}</span> },
    { key: 'rating', header: 'Rating', sort: (s) => s.t.rating, cell: (s) => <span className="inline-flex items-center gap-1 tabular-nums"><Star size={12} className="fill-warning text-warning" />{s.t.rating.toFixed(1)} <span className="text-ink-500">({s.t.reviews})</span></span> },
    { key: 's4w', header: 'Sessions 4 wk', align: 'right', sort: (s) => s.sessions4w, cell: (s) => s.sessions4w },
    { key: 'util', header: 'Utilisation', sort: (s) => s.t.caseload, cell: (s) => <UtilBar v={s.t.caseload} /> },
    { key: 'ns', header: 'No-show', align: 'right', sort: (s) => s.noShowRate ?? 0, cell: (s) => <span className={s.noShowRate !== null && s.noShowRate > 0.08 ? 'font-semibold text-danger' : ''}>{fmtPct(s.noShowRate, 1)}</span> },
    { key: 'earn', header: 'Earnings 4 wk', align: 'right', wide: true, sort: (s) => s.earnings4w, cell: (s) => rupees(s.earnings4w) },
    { key: 'status', header: 'Status', sort: (s) => s.status, cell: (s) => <Pill tone={ST_TONE[s.status]} dot>{ST_LABEL[s.status]}</Pill> },
  ]
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return sortRows(stats.filter((x) => (status === 'all' || x.status === status) && (!s || `${x.t.name} ${x.t.city} ${x.t.languages.join(' ')} ${x.t.title}`.toLowerCase().includes(s))), cols, sort)
  }, [stats, q, status, sort]) // eslint-disable-line react-hooks/exhaustive-deps
  const counts = { all: stats.length, active: stats.filter((s) => s.status === 'active').length, paused: stats.filter((s) => s.status === 'paused').length, suspended: stats.filter((s) => s.status === 'suspended').length }

  return (
    <div>
      <PageHeader title="Therapists" sub={`${counts.active} active, ${stats.filter((s) => s.t.caseload > OVERLOAD && s.status === 'active').length} above the ${OVERLOAD}% capacity threshold. Earnings shown are the therapist share (75%).`} />
      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-sand-200 p-3">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-500" />
            <TextInput aria-label="Search therapists" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, city or language" className="pl-8" />
          </div>
          <Segmented label="Status" value={status} onChange={setStatus} options={(['all', 'active', 'paused', 'suspended'] as const).map((s) => ({ value: s, label: `${s === 'all' ? 'All' : ST_LABEL[s]} ${counts[s]}` }))} />
        </div>
        <DataTable rows={rows} cols={cols} rowKey={(s) => s.t.id} sort={sort} onSort={setSort} onRowClick={(s) => nav(`/admin/therapists/${s.t.id}`)}
          empty={<Empty icon={<UserX size={20} />} title="No therapists match" body="Try another name, or switch the status filter." />} />
      </Panel>
    </div>
  )
}

function StatusDialog({ open, onClose, id, next }: { open: boolean; onClose: () => void; id: string; next: TStatus }) {
  const db = useDb()
  const toast = useToast()
  const t = getTherapist(id)!
  const prev = db.therapistStatus[id] ?? 'active'
  const upcoming = db.bookings.filter((b) => b.therapistId === id && b.status === 'confirmed' && new Date(b.start).getTime() > Date.now())
  const [reason, setReason] = useState('')
  const [cancelUp, setCancelUp] = useState(false)
  const [busy, setBusy] = useState(false)
  const [touched, setTouched] = useState(false)
  useEffect(() => { if (open) { setReason(''); setCancelUp(next === 'suspended'); setTouched(false) } }, [open, next])
  const invalid = reason.trim().length < 4
  const verb = next === 'active' ? 'Reactivate' : next === 'paused' ? 'Pause' : 'Suspend'
  const go = async () => {
    setTouched(true)
    if (invalid) return
    setBusy(true)
    await setTherapistStatus(id, next, reason.trim(), next !== 'active' && cancelUp)
    setBusy(false)
    onClose()
    toast.push({
      tone: 'success', title: `${t.name} ${next === 'active' ? 'reactivated' : next}`,
      body: next === 'active' ? 'Visible in customer matching again.' : 'Hidden from customer matching.',
      action: !cancelUp || next === 'active' ? { label: 'Undo', run: () => setTherapistStatus(id, prev, `Undo: ${reason.trim()}`, false) } : undefined,
    })
  }
  const options = next === 'active' ? ['Compliance documents received', 'Back from leave', 'Review completed, no action'] : next === 'paused' ? ['On leave', 'Caseload over capacity', 'Requested by therapist'] : ['Registration lapsed', 'Complaint under investigation', 'Breach of conduct policy']
  return (
    <Dialog open={open} onClose={onClose} tone={next === 'suspended' ? 'danger' : undefined} title={`${verb} ${t.name}?`}
      footer={<><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant={next === 'suspended' ? 'danger' : 'primary'} onClick={go} loading={busy}>{verb}</Btn></>}>
      <p>
        {next === 'active' && 'Their profile returns to customer matching and they can take new bookings.'}
        {next === 'paused' && 'Their profile is hidden from new matches. Existing clients keep their sessions unless you cancel them below.'}
        {next === 'suspended' && 'Their profile disappears from customer matching immediately and they cannot take bookings. Use for compliance or safety concerns.'}
      </p>
      {next !== 'active' && upcoming.length > 0 && (
        <label className="mt-3 flex items-start gap-2 rounded-lg bg-sand-50 p-3 text-[13px] ring-1 ring-sand-200">
          <input type="checkbox" checked={cancelUp} onChange={(e) => setCancelUp(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#284f3b]" />
          <span><b className="text-ink-900">Also cancel {upcoming.length} upcoming session{upcoming.length > 1 ? 's' : ''}</b> and notify the clients (no charge). Next: {fmtDayTime(upcoming[0].start)}.</span>
        </label>
      )}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {options.map((o) => <button key={o} onClick={() => setReason(o)} className={`rounded-md px-2 py-1 text-xs font-semibold ring-1 ${reason === o ? 'bg-sage-700 text-white ring-sage-700' : 'bg-surface text-ink-700 ring-sand-300 hover:bg-sand-50'}`}>{o}</button>)}
      </div>
      <div className="mt-3">
        <Field label="Reason" hint="Required. Shared with the therapist and saved to the audit log." error={touched && invalid ? 'A reason is required.' : undefined}>
          <TextArea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
        </Field>
      </div>
    </Dialog>
  )
}

export function TherapistDetail() {
  const { id = '' } = useParams()
  const db = useDb()
  const t = getTherapist(id)
  const stats = useMemo(() => therapistStats(db).find((s) => s.t.id === id), [db, id])
  const [dlg, setDlg] = useState<TStatus | null>(null)

  const weekly = useMemo(() => {
    const now = Date.now()
    return Array.from({ length: 10 }, (_, i) => {
      const e = now - (9 - i) * WEEK, s = e - WEEK
      const bs = db.bookings.filter((b) => b.therapistId === id && new Date(b.start).getTime() >= s && new Date(b.start).getTime() < e)
      return { label: new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), completed: bs.filter((b) => b.status === 'completed').length, noshow: bs.filter((b) => b.status === 'no-show').length, cancelled: bs.filter((b) => b.status === 'cancelled').length }
    })
  }, [db, id])

  if (!t || !stats) return <Empty title="Therapist not found" action={<Link to="/admin/therapists" className="text-sm font-semibold text-sage-700">Back to roster</Link>} />

  const bookings = db.bookings.filter((b) => b.therapistId === id)
  const firstBooking = bookings.map((b) => b.createdAt).sort()[0]
  const fallback = addDays(db.seededAt, -90 - t.yearsExp * 7).toISOString()
  const verifiedOn = firstBooking && addDays(firstBooking, -14).toISOString() < fallback ? addDays(firstBooking, -14).toISOString() : fallback
  const recheck = addDays(verifiedOn, 365).toISOString()
  const reviews = REVIEWS.filter((r) => r.therapistId === id)
  const rated = bookings.filter((b) => b.rating).sort((a, b) => b.start.localeCompare(a.start))
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: rated.filter((b) => b.rating === n).length }))
  const payouts = db.payouts.filter((p) => p.therapistId === id).sort((a, b) => b.periodEnd.localeCompare(a.periodEnd))
  const gross4w = bookings.filter((b) => b.status === 'completed' && new Date(b.start).getTime() > Date.now() - 4 * WEEK && new Date(b.start).getTime() < Date.now()).reduce((s, b) => s + bookingValue(b), 0)
  const refunds = db.refunds.filter((r) => r.therapistId === id)
  const lastReason = db.audit.find((a) => a.target === t.name && a.action.includes(`\u2192 ${stats.status}`))?.action.split(': ').slice(1).join(': ')

  return (
    <div>
      <PageHeader
        back={<Link to="/admin/therapists" className="mb-3 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft size={14} /> Therapists</Link>}
        title={<span className="flex items-center gap-3"><Avatar name={t.name} hue={t.hue} size={44} /><span>{t.name}</span><Pill tone={ST_TONE[stats.status]} dot>{ST_LABEL[stats.status]}</Pill></span>}
        sub={`${t.title} · ${t.city} · ${t.yearsExp} yrs · ${t.pronouns}`}
        actions={stats.status === 'active' ? <>
          <Btn onClick={() => setDlg('paused')}><CirclePause size={15} /> Pause</Btn>
          <Btn variant="danger-soft" onClick={() => setDlg('suspended')}><ShieldBan size={15} /> Suspend</Btn>
        </> : <>
          <Btn variant="primary" onClick={() => setDlg('active')}><CirclePlay size={15} /> Reactivate</Btn>
          {stats.status === 'paused' && <Btn variant="danger-soft" onClick={() => setDlg('suspended')}><ShieldBan size={15} /> Suspend</Btn>}
        </>}
      />

      {stats.status !== 'active' && (
        <p className="mb-4 rounded-xl bg-family-soft px-4 py-3 text-sm text-[#7a4f12]">
          {stats.status === 'suspended' ? 'Suspended: hidden from customer matching and cannot take bookings.' : 'Paused: hidden from new matches.'} {lastReason && `Reason: ${lastReason}`}
        </p>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {[
          { l: 'Utilisation', v: <span className={t.caseload > OVERLOAD ? 'text-danger' : ''}>{t.caseload}%</span>, s: `${t.caseload > OVERLOAD ? 'Over capacity' : 'Within capacity'} · full caseload` },
          { l: 'Sessions, 4 wk', v: stats.sessions4w, s: `${stats.upcoming} upcoming` },
          { l: 'Clients on platform', v: stats.clients, s: `${stats.openSlots7d} open slots in 7 days` },
          { l: 'No-show rate', v: fmtPct(stats.noShowRate, 1), s: 'All past sessions' },
          { l: 'Rating', v: t.rating.toFixed(1), s: `${t.reviews} public reviews` },
          { l: 'Earnings, 4 wk', v: rupees(stats.earnings4w), s: `75% of ${rupees(gross4w)} GMV` },
        ].map((x) => <Panel key={x.l} className="p-3.5"><Stat label={x.l} value={x.v} sub={x.s} /></Panel>)}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Panel>
            <PanelHeader title="Sessions per week" sub="Last 10 weeks" />
            <div className="h-56 px-2 pb-2 pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly} margin={{ left: -20, right: 8 }}>
                  <CartesianGrid vertical={false} stroke="var(--k-grid, #efe8dc)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--color-ink-500)' }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--color-ink-500)' }} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: 'var(--color-sand-100)' }} contentStyle={{ borderRadius: 8, background: 'var(--color-surface)', border: '1px solid var(--color-sand-200)', fontSize: 12 }} />
                  <Bar dataKey="completed" name="Completed" stackId="a" fill="var(--color-sage-500)" maxBarSize={28} />
                  <Bar dataKey="noshow" name="No-show" stackId="a" fill="var(--color-warning)" maxBarSize={28} />
                  <Bar dataKey="cancelled" name="Cancelled" stackId="a" fill="var(--color-sand-300)" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Reviews" sub={`${t.rating.toFixed(1)} average across ${t.reviews} public reviews · ${rated.length} session ratings on this platform`} />
            <div className="grid gap-4 p-4 sm:grid-cols-[160px_1fr]">
              <div className="space-y-1.5">
                {dist.map((d) => (
                  <div key={d.n} className="flex items-center gap-2 text-xs text-ink-700">
                    <span className="w-6 tabular-nums">{d.n}★</span>
                    <Progress value={rated.length ? d.c / rated.length : 0} tone="amber" />
                    <span className="w-5 text-right tabular-nums">{d.c}</span>
                  </div>
                ))}
              </div>
              <ul className="space-y-3">
                {reviews.length === 0 && <li className="text-sm text-ink-500">No written reviews yet.</li>}
                {reviews.map((r, i) => (
                  <li key={i} className="text-[13px]">
                    <p className="text-ink-900">&ldquo;{r.text}&rdquo;</p>
                    <p className="mt-0.5 text-xs text-ink-500">{'★'.repeat(r.rating)} · {r.author} · {r.when}</p>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>

          <Panel>
            <PanelHeader title="Payouts" sub="Fortnightly, 75% therapist share, via NEFT" />
            <table className="w-full text-left text-[13px]">
              <thead><tr className="border-b border-sand-200 bg-sand-50/70 text-ink-500"><th className="h-9 px-4 font-semibold">Period</th><th className="px-3 text-right font-semibold">Amount</th><th className="px-4 font-semibold">Status</th></tr></thead>
              <tbody>
                {payouts.map((p) => (
                  <tr key={p.id} className="border-b border-sand-100 last:border-0">
                    <td className="h-10 px-4 text-ink-900">{fmtDate(p.periodStart)} – {fmtDate(p.periodEnd)}</td>
                    <td className="px-3 text-right tabular-nums text-ink-900">{rupees(p.amount)}</td>
                    <td className="px-4">{p.status === 'paid' ? <Pill tone="green">Paid {p.paidAt && fmtDate(p.paidAt)}</Pill> : <Pill tone="blue">Scheduled</Pill>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {refunds.length > 0 && <p className="border-t border-sand-200 px-4 py-2.5 text-xs text-ink-500">{refunds.filter((r) => r.status === 'approved').length} approved refund(s) adjust the next payout by {rupees(Math.round(refunds.filter((r) => r.status === 'approved').reduce((s, r) => s + r.amount, 0) * 0.75))}.</p>}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel>
            <PanelHeader title="Compliance" />
            <dl className="divide-y divide-sand-100 text-[13px]">
              {[
                ['Registration', t.registration],
                ['Qualification', t.qualification],
                ['Verified on', fmtDate(verifiedOn)],
                ['Annual re-check due', fmtDate(recheck)],
                ['Practice guidelines', t.title === 'Psychiatrist' ? 'Telemedicine Practice Guidelines 2020' : 'RCI code of conduct'],
                ['Note-signing SLA', `${db.notes.filter((n) => n.therapistId === id && !n.signedAt).length} unsigned notes (count only)`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-ink-500">{k}</dt><dd className="text-right font-medium text-ink-900">{v}</dd></div>
              ))}
            </dl>
          </Panel>
          <Panel>
            <PanelHeader title="Profile" sub={`${rupees(t.price)} per session`} />
            <div className="space-y-3 p-4 text-[13px]">
              <p className="leading-relaxed text-ink-700">{t.bio}</p>
              <div className="flex flex-wrap gap-1.5">{t.badges.map((b) => <TherapistBadge key={b} kind={b} />)}</div>
              <div><p className="text-xs font-semibold text-ink-500">Languages</p><p className="text-ink-900">{t.languages.join(', ')}</p></div>
              <div><p className="text-xs font-semibold text-ink-500">Focus areas</p><p className="text-ink-900">{t.concerns.map((c) => CONCERNS[c].label).join(', ')}</p></div>
              <div><p className="text-xs font-semibold text-ink-500">Approaches</p><p className="text-ink-900">{t.approaches.join(', ')}</p></div>
              <div><p className="text-xs font-semibold text-ink-500">Age groups</p><p className="capitalize text-ink-900">{t.ageGroups.join(', ')}</p></div>
              <Link to={`/admin/bookings?therapist=${t.id}`} className="inline-block font-semibold text-sage-700 hover:underline">View {bookings.length} bookings</Link>
            </div>
          </Panel>
        </div>
      </div>

      {dlg && <StatusDialog open={!!dlg} onClose={() => setDlg(null)} id={id} next={dlg} />}
    </div>
  )
}
