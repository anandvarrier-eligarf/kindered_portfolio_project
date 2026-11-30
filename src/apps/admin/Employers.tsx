import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Building2, CalendarClock, Download, EyeOff, Lock, Plus, TriangleAlert } from 'lucide-react'
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from 'recharts'
import { useDb } from '../../backend/db'
import { dateKey } from '../../backend/time'
import type { Employer } from '../../backend/types'
import { cn } from '../../components/ui'
import { addCredits, undoAddCredits } from './actions'
import {
  Btn, DataTable, Dialog, Empty, Field, PageHeader, Panel, PanelHeader, Pill, Progress, Segmented, Stat, TextInput, downloadCsv, sortRows,
  useToast, type Col, type SortState,
} from './kit'
import { K_ANON, PERIOD_LABEL, daysUntil, employerConcerns, employerMonthly, fmtDate, realClients, type EmpPeriod } from './metrics'

const usedTone = (x: number) => (x > 0.9 ? 'red' : x > 0.7 ? 'amber' : 'green') as 'red' | 'amber' | 'green'

function Renewal({ e }: { e: Employer }) {
  const d = daysUntil(e.renewal)
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap', d < 30 ? 'font-semibold text-danger' : 'text-ink-700')}>
      {d < 30 && <TriangleAlert size={13} />}{fmtDate(e.renewal)} <span className="font-normal text-ink-500">({d} d)</span>
    </span>
  )
}

export function Employers() {
  const db = useDb()
  const nav = useNavigate()
  const [sort, setSort] = useState<SortState>({ key: 'renewal', dir: 'asc' })
  const cols: Col<Employer>[] = [
    { key: 'name', header: 'Account', sort: (e) => e.name, cell: (e) => <span className="min-w-0"><span className="block font-semibold text-ink-900">{e.name}</span><span className="block text-xs text-ink-500">{e.industry} · {e.plan}</span></span> },
    { key: 'seats', header: 'Seats', align: 'right', sort: (e) => e.seats, cell: (e) => e.seats.toLocaleString('en-IN') },
    { key: 'active', header: 'Active employees', align: 'right', sort: (e) => e.activeEmployees / e.seats, cell: (e) => <span>{e.activeEmployees} <span className="text-ink-500">({Math.round((e.activeEmployees / e.seats) * 100)}%)</span></span> },
    {
      key: 'credits', header: 'Credits used', sort: (e) => e.creditsUsed / e.creditsTotal, cell: (e) => (
        <div className="min-w-40">
          <div className="mb-1 flex justify-between text-xs tabular-nums"><span>{e.creditsUsed.toLocaleString('en-IN')} / {e.creditsTotal.toLocaleString('en-IN')}</span><span className="text-ink-500">{Math.round((e.creditsUsed / e.creditsTotal) * 100)}%</span></div>
          <Progress value={e.creditsUsed / e.creditsTotal} tone={usedTone(e.creditsUsed / e.creditsTotal)} />
        </div>
      ),
    },
    { key: 'renewal', header: 'Renewal', sort: (e) => e.renewal, cell: (e) => <Renewal e={e} /> },
  ]
  const rows = sortRows(db.employers, cols, sort)
  const soon = db.employers.filter((e) => daysUntil(e.renewal) < 30)
  return (
    <div>
      <PageHeader title="Employers" sub={`${db.employers.length} B2B accounts · ${db.employers.reduce((s, e) => s + e.activeEmployees, 0)} active employees. Employers only ever see anonymised aggregates.`} />
      {soon.length > 0 && (
        <div className="mb-3 flex items-center gap-2 rounded-xl bg-danger-soft px-4 py-2.5 text-sm text-danger">
          <CalendarClock size={16} /> <b>{soon.length} renewal{soon.length > 1 ? 's' : ''} in under 30 days:</b> {soon.map((e) => e.name).join(', ')}
        </div>
      )}
      <Panel>
        <DataTable rows={rows} cols={cols} rowKey={(e) => e.id} sort={sort} onSort={setSort} onRowClick={(e) => nav(`/admin/employers/${e.id}`)}
          empty={<Empty icon={<Building2 size={20} />} title="No employer accounts" />} />
      </Panel>
    </div>
  )
}

function AddCreditsDialog({ open, onClose, e }: { open: boolean; onClose: () => void; e: Employer }) {
  const toast = useToast()
  const [n, setN] = useState('100')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (open) { setN('100'); setNote('') } }, [open])
  const v = Number(n)
  const err = !Number.isInteger(v) || v < 1 || v > 10000 ? 'Enter a whole number between 1 and 10,000.' : undefined
  const go = async () => {
    if (err) return
    setBusy(true)
    await addCredits(e.id, v, note.trim())
    setBusy(false)
    onClose()
    toast.push({ tone: 'success', title: `${v.toLocaleString('en-IN')} credits added to ${e.name}`, body: `New total ${(e.creditsTotal + v).toLocaleString('en-IN')}.`, action: { label: 'Undo', run: () => { undoAddCredits(e.id, v); toast.push({ tone: 'info', title: 'Top-up undone' }) } } })
  }
  return (
    <Dialog open={open} onClose={onClose} title={`Add credits to ${e.name}`} footer={<><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={go} loading={busy} disabled={!!err}>Add credits</Btn></>}>
      <p className="mb-3">One credit = one 50-minute session. Currently {e.creditsUsed.toLocaleString('en-IN')} of {e.creditsTotal.toLocaleString('en-IN')} used.</p>
      <div className="mb-3 flex gap-1.5">
        {[50, 100, 250, 500].map((x) => <button key={x} onClick={() => setN(String(x))} className={cn('rounded-md px-2.5 py-1 text-xs font-semibold ring-1', n === String(x) ? 'bg-sage-700 text-white ring-sage-700' : 'bg-surface text-ink-700 ring-sand-300 hover:bg-sand-50')}>+{x}</button>)}
      </div>
      <div className="grid gap-3">
        <Field label="Credits" error={err}><TextInput type="number" min={1} value={n} onChange={(x) => setN(x.target.value)} inputMode="numeric" /></Field>
        <Field label="Note (optional)" hint="e.g. PO number or reason. Saved to the audit log."><TextInput value={note} onChange={(x) => setNote(x.target.value)} placeholder="PO-2025-118" /></Field>
      </div>
    </Dialog>
  )
}

export function EmployerDetail() {
  const { id = '' } = useParams()
  const db = useDb()
  const toast = useToast()
  const e = db.employers.find((x) => x.id === id)
  const [period, setPeriod] = useState<EmpPeriod>('90d')
  const [add, setAdd] = useState(false)
  const monthly = useMemo(() => (e ? employerMonthly(e) : []), [e])
  const agg = useMemo(() => (e ? employerConcerns(db, e, period) : null), [db, e, period])

  if (!e || !agg) return <Empty title="Employer not found" action={<Link to="/admin/employers" className="text-sm font-semibold text-sage-700">Back to employers</Link>} />

  const used = e.creditsUsed / e.creditsTotal
  const days = daysUntil(e.renewal)
  const linked = realClients(db).filter((c) => c.employerId === e.id)
  const visible = agg.hiddenAll ? [] : agg.rows.filter((r) => r.count >= K_ANON)
  const hiddenRows = agg.hiddenAll ? agg.rows.length : agg.rows.length - visible.length
  const max = Math.max(1, ...visible.map((r) => r.count))
  const monthsLeft = Math.max(1, Math.round(days / 30.4))
  const avgMonthly = Math.round(e.creditsUsed / Math.max(1, monthly.length))
  const runOut = avgMonthly ? Math.floor((e.creditsTotal - e.creditsUsed) / avgMonthly) : null

  const report = () => {
    downloadCsv(`${e.name.toLowerCase().replace(/\s+/g, '-')}-wellbeing-report-${dateKey(new Date())}.csv`, [
      ['Kindred anonymised wellbeing report'],
      ['Account', e.name], ['Plan', e.plan], ['Period', PERIOD_LABEL[period]], ['Generated', new Date().toLocaleString('en-IN')],
      ['Privacy rule', `Any group with fewer than ${K_ANON} employees is suppressed. No names, IDs or session content are included.`],
      [],
      ['Metric', 'Value'],
      ['Seats', e.seats], ['Active employees', e.activeEmployees], ['Engagement', `${Math.round((e.activeEmployees / e.seats) * 100)}%`],
      ['Credits used', e.creditsUsed], ['Credits total', e.creditsTotal], ['Renewal', fmtDate(e.renewal)],
      [],
      ['Month', 'Credits used'],
      ...monthly.map((m) => [m.label, m.used]),
      [],
      ['Top concerns', 'Employees'],
      ...(agg.hiddenAll ? [[`Suppressed: fewer than ${K_ANON} employees contributed`, '']] : agg.rows.map((r) => [r.label, r.count >= K_ANON ? r.count : `<${K_ANON} (suppressed)`])),
    ])
    toast.push({ tone: 'success', title: 'Anonymised report downloaded', body: `${hiddenRows} group${hiddenRows === 1 ? '' : 's'} suppressed under the ${K_ANON}-employee rule.` })
  }

  return (
    <div>
      <PageHeader
        back={<Link to="/admin/employers" className="mb-3 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft size={14} /> Employers</Link>}
        title={<span className="flex flex-wrap items-center gap-3">{e.name} <Pill tone="neutral">{e.plan}</Pill>{days < 30 && <Pill tone="red">Renews in {days} days</Pill>}</span>}
        sub={`${e.industry} · contact ${e.contact}`}
        actions={<>
          <Btn onClick={report}><Download size={15} /> Anonymised report</Btn>
          <Btn variant="primary" onClick={() => setAdd(true)}><Plus size={15} /> Add credits</Btn>
        </>}
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Panel className="p-3.5"><Stat label="Active employees" value={e.activeEmployees} sub={`${Math.round((e.activeEmployees / e.seats) * 100)}% of ${e.seats.toLocaleString('en-IN')} seats (target 10%+)`} /></Panel>
        <Panel className="p-3.5">
          <Stat label="Credits used" value={`${e.creditsUsed.toLocaleString('en-IN')} / ${e.creditsTotal.toLocaleString('en-IN')}`} sub={`${Math.round(used * 100)}% used`} />
          <Progress value={used} tone={usedTone(used)} className="mt-2" />
        </Panel>
        <Panel className="p-3.5"><Stat label="Renewal" value={fmtDate(e.renewal)} sub={`${days} days · ~${monthsLeft} month${monthsLeft > 1 ? 's' : ''} left`} /></Panel>
        <Panel className="p-3.5"><Stat label="Credit runway" value={runOut === null ? '\u2014' : `${runOut} month${runOut === 1 ? '' : 's'}`} sub={`At ${avgMonthly.toLocaleString('en-IN')} credits/month${runOut !== null && runOut < monthsLeft ? ' · runs out before renewal' : ''}`} /></Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <Panel>
          <PanelHeader title="Utilisation over time" sub="Credits used per month this contract year, against an even pace" />
          <div className="h-64 px-2 pb-2 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthly} margin={{ left: -10, right: 8 }}>
                <CartesianGrid vertical={false} stroke="var(--k-grid, #efe8dc)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--color-ink-500)' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--color-ink-500)' }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: 'var(--color-sand-100)' }} contentStyle={{ borderRadius: 8, background: 'var(--color-surface)', border: '1px solid var(--color-sand-200)', fontSize: 12 }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="used" name="Credits used" fill="var(--color-sage-500)" radius={[4, 4, 0, 0]} maxBarSize={30} />
                <Line dataKey="pace" name="Even pace" stroke="var(--color-clay-500)" strokeDasharray="4 3" dot={false} strokeWidth={2} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Top concerns"
            sub={`${PERIOD_LABEL[period]} · ${agg.contributors} employees contributed`}
            action={<Segmented label="Period" value={period} onChange={setPeriod} options={[{ value: '30d', label: '30 d' }, { value: '90d', label: '90 d' }, { value: 'term', label: 'Term' }]} />}
          />
          <div className="p-4">
            <div className="mb-4 flex gap-2.5 rounded-lg bg-pride-soft/60 p-3 text-[13px] text-[#4a2f73]">
              <Lock size={16} className="mt-0.5 shrink-0" />
              <p><b>Privacy rule: groups of fewer than {K_ANON} employees are never shown.</b> With small numbers, an HR team could work out who is in therapy and why. The same rule applies to this screen, the employer dashboard and every export.</p>
            </div>
            {agg.hiddenAll ? (
              <div className="flex flex-col items-center rounded-lg border border-dashed border-sand-300 px-4 py-8 text-center">
                <EyeOff size={20} className="text-ink-500" />
                <p className="mt-2 text-sm font-semibold text-ink-900">Hidden to protect anonymity: fewer than {K_ANON} employees</p>
                <p className="mt-1 text-[13px] text-ink-500">Only {agg.contributors} employees used the service in this period. Try a longer period.</p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {visible.map((r) => (
                  <li key={r.concern}>
                    <div className="mb-1 flex justify-between text-[13px]"><span className="text-ink-900">{r.label}</span><span className="tabular-nums text-ink-700">{r.count}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-sand-100"><div className="h-full rounded-full bg-work" style={{ width: `${(r.count / max) * 100}%` }} /></div>
                  </li>
                ))}
                {hiddenRows > 0 && (
                  <li className="flex items-center gap-2 rounded-lg bg-sand-50 px-3 py-2 text-[13px] text-ink-500 ring-1 ring-sand-200">
                    <EyeOff size={14} /> {hiddenRows} more concern{hiddenRows > 1 ? 's' : ''} hidden to protect anonymity: fewer than {K_ANON} employees each
                  </li>
                )}
              </ul>
            )}
            <p className="mt-4 text-xs text-ink-500">Counts are modelled from the account&rsquo;s {e.activeEmployees} active employees for this prototype, plus {linked.length} demo client{linked.length === 1 ? '' : 's'} linked to this employer. Employees can pick more than one concern.</p>
          </div>
        </Panel>
      </div>

      <AddCreditsDialog open={add} onClose={() => setAdd(false)} e={e} />
    </div>
  )
}
