import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Lightbulb, Minus, Siren } from 'lucide-react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { useDb } from '../../backend/db'
import { rupees } from '../../components/ui'
import type { EntryPoint } from '../../data/types'
import { PageHeader, Panel, PanelHeader, Pill, Segmented, Select, useNow } from './kit'
import {
  ENTRIES, ENTRY_META, OVERLOAD, SLA_MIN, TAKE_RATE, WEEK, fmtCompactINR, fmtDuration, fmtPct, insights, kpisAt, therapistStats,
  weeklySeries, firstContact, type Kpis,
} from './metrics'

type Dir = 'up' | 'down'
interface KpiDef {
  key: string
  label: string
  value: (k: Kpis) => string
  num: (k: Kpis) => number | null
  /** 'pct' = relative change, 'pp' = percentage-point change, 'abs' = absolute difference */
  delta: 'pct' | 'pp' | 'abs' | 'none'
  good: Dir
  sub?: (k: Kpis) => string
  target?: string
  link?: string
}

const KPIS: KpiDef[] = [
  { key: 'sessions', label: 'Sessions held', value: (k) => String(k.sessions), num: (k) => k.sessions, delta: 'pct', good: 'up', link: '/admin/bookings?status=completed&range=past7' },
  { key: 'gmv', label: 'Revenue (GMV)', value: (k) => fmtCompactINR(k.gmv), num: (k) => k.gmv, delta: 'pct', good: 'up', sub: (k) => `Platform take ${fmtCompactINR(k.take)} (${Math.round(TAKE_RATE * 100)}%)` },
  { key: 'active', label: 'Active clients', value: (k) => String(k.activeClients), num: (k) => k.activeClients, delta: 'pct', good: 'up', sub: () => 'Booked in the last 28 days', link: '/admin/clients' },
  { key: 'signup', label: 'Signup \u2192 first session', value: (k) => fmtDuration(k.signupToFirstH === null ? null : k.signupToFirstH * 60), num: (k) => k.signupToFirstH, delta: 'pct', good: 'down', sub: () => 'Median', target: 'Target: first booking < 10 min' },
  { key: 'rebook', label: 'Second-session rebooking', value: (k) => fmtPct(k.rebookRate), num: (k) => k.rebookRate, delta: 'pp', good: 'up', target: 'Target > 55%' },
  { key: 'noshow', label: 'No-show rate', value: (k) => fmtPct(k.noShowRate, 1), num: (k) => k.noShowRate, delta: 'pp', good: 'down', target: 'Target < 8%', link: '/admin/bookings?status=no-show&range=past7' },
  { key: 'cancel', label: 'Cancellation rate', value: (k) => fmtPct(k.cancelRate, 1), num: (k) => k.cancelRate, delta: 'pp', good: 'down', link: '/admin/bookings?status=cancelled&range=past7' },
  { key: 'util', label: 'Therapist utilisation', value: (k) => `${Math.round(k.utilisation)}%`, num: (k) => k.utilisation, delta: 'none', good: 'down', sub: (k) => `${k.overloaded} above ${OVERLOAD}% (target < 10% of roster)`, link: '/admin/therapists' },
  { key: 'crises', label: 'Open crises', value: (k) => String(k.openCrises), num: (k) => k.newCrises, delta: 'abs', good: 'down', sub: (k) => `${k.newCrises} raised in the last 7 days`, link: '/admin/crisis' },
  { key: 'resp', label: 'Crisis response time', value: (k) => fmtDuration(k.crisisResponseMin), num: (k) => k.crisisResponseMin, delta: 'pct', good: 'down', sub: () => 'Median, flag to first human contact', target: `Target < ${SLA_MIN} min` },
]

function Delta({ def, cur, prev }: { def: KpiDef; cur: Kpis; prev: Kpis }) {
  if (def.delta === 'none') return null
  const a = def.num(cur), b = def.num(prev)
  if (a === null || b === null) return <span className="text-xs text-ink-500">no prior data</span>
  let text: string
  let diff: number
  if (def.delta === 'pp') { diff = (a - b) * 100; text = `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} pp` }
  else if (def.delta === 'abs') { diff = a - b; text = `${diff >= 0 ? '+' : ''}${diff}` }
  else { if (b === 0) { diff = a > 0 ? 1 : 0; text = a > 0 ? 'new' : '0%' } else { diff = (a - b) / b; text = `${diff >= 0 ? '+' : ''}${Math.round(diff * 100)}%` } }
  const flat = Math.abs(diff) < 0.0005
  const good = flat ? null : (diff > 0) === (def.good === 'up')
  const Icon = flat ? Minus : diff > 0 ? ArrowUpRight : ArrowDownRight
  return (
    <span className={`inline-flex items-center gap-0.5 rounded px-1 text-xs font-semibold tabular-nums ${good === null ? 'bg-sand-100 text-ink-500' : good ? 'bg-sage-50 text-sage-700' : 'bg-danger-soft text-danger'}`} title="vs the previous 7 days">
      <Icon size={13} />{text}
    </span>
  )
}

const axis = { fontSize: 12, fill: 'var(--color-ink-500)' }

function ChartTip({ active, payload, label, money }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; money?: boolean }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg bg-surface px-3 py-2 text-xs shadow-lift ring-1 ring-sand-200">
      <p className="mb-1 font-semibold text-ink-900">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-ink-700">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
          <span className="flex-1">{p.name}</span>
          <span className="font-semibold tabular-nums">{money ? rupees(p.value) : p.value}</span>
        </p>
      ))}
    </div>
  )
}

export function Overview() {
  const db = useDb()
  const nav = useNavigate()
  const now = useNow(30_000)
  const [weeks, setWeeks] = useState<4 | 8 | 10>(10)
  const [entry, setEntry] = useState<EntryPoint | 'all'>('all')

  const cur = useMemo(() => kpisAt(db, now, entry), [db, now, entry])
  const prev = useMemo(() => kpisAt(db, now - WEEK, entry), [db, now, entry])
  const series = useMemo(() => weeklySeries(db, weeks, entry, now), [db, weeks, entry, now])
  const util = useMemo(() => therapistStats(db, now).filter((s) => s.status !== 'suspended').map((s) => ({ name: s.t.name.replace('Dr. ', ''), id: s.t.id, value: s.t.caseload, status: s.status })).sort((a, b) => b.value - a.value), [db, now])
  const ins = useMemo(() => insights(db, weeks, entry, now), [db, weeks, entry, now])
  const totals = series.reduce((s, r) => ({ sessions: s.sessions + r.total, gmv: s.gmv + r.gmv, take: s.take + r.take }), { sessions: 0, gmv: 0, take: 0 })
  const overdue = db.crises.filter((f) => f.status !== 'resolved' && !firstContact(f) && now - new Date(f.at).getTime() > SLA_MIN * 60000)

  return (
    <div>
      <PageHeader
        title="Overview"
        sub={`KPIs compare the last 7 days with the 7 days before. Charts cover the last ${weeks} weeks.`}
        actions={<>
          <Segmented label="Date range" value={weeks} onChange={setWeeks} options={[{ value: 4, label: '4 wk' }, { value: 8, label: '8 wk' }, { value: 10, label: '10 wk' }]} />
          <Select aria-label="Entry point" value={entry} onChange={(e) => setEntry(e.target.value as EntryPoint | 'all')} className="w-40">
            <option value="all">All entry points</option>
            {ENTRIES.map((e) => <option key={e} value={e}>{ENTRY_META[e].label}</option>)}
          </Select>
        </>}
      />

      {overdue.length > 0 && (
        <button onClick={() => nav('/admin/crisis')} className="mb-4 flex w-full items-center gap-3 rounded-xl bg-danger px-4 py-3 text-left text-white shadow-soft">
          <Siren size={18} className="shrink-0" />
          <span className="flex-1 text-sm"><b>{overdue.length} crisis {overdue.length === 1 ? 'flag has' : 'flags have'} passed the {SLA_MIN}-minute SLA</b> without human contact.</span>
          <span className="inline-flex items-center gap-1 text-sm font-semibold">Open crisis desk <ArrowRight size={15} /></span>
        </button>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {KPIS.map((k) => {
          const inner = (
            <>
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-semibold text-ink-500">{k.label}</p>
              </div>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <p className="text-2xl font-semibold tracking-tight tabular-nums text-ink-900">{k.value(cur)}</p>
                <Delta def={k} cur={cur} prev={prev} />
              </div>
              {k.sub && <p className="mt-1 text-xs text-ink-500">{k.sub(cur)}</p>}
              {k.target && <p className="mt-0.5 text-xs text-ink-500">{k.target}</p>}
            </>
          )
          return k.link
            ? <Link key={k.key} to={k.link} className="rounded-xl bg-surface p-4 ring-1 ring-sand-200 transition hover:ring-sand-300 hover:shadow-soft">{inner}</Link>
            : <div key={k.key} className="rounded-xl bg-surface p-4 ring-1 ring-sand-200">{inner}</div>
        })}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_360px]">
        <Panel>
          <PanelHeader title="Sessions per week by entry point" sub={`${totals.sessions} completed sessions in ${weeks} weeks`} />
          <div className="h-72 px-2 pb-2 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ left: -18, right: 8 }}>
                <CartesianGrid vertical={false} stroke="var(--k-grid, #efe8dc)" />
                <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
                <YAxis tick={axis} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<ChartTip />} cursor={{ fill: 'var(--color-sand-100)' }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: 'var(--color-ink-700)' }} />
                {ENTRIES.filter((e) => entry === 'all' || e === entry).map((e, i, arr) => (
                  <Bar key={e} dataKey={e} name={ENTRY_META[e].label} stackId="s" fill={ENTRY_META[e].color} radius={i === arr.length - 1 ? [4, 4, 0, 0] : 0} maxBarSize={36} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel className="flex flex-col">
          <PanelHeader title={<span className="inline-flex items-center gap-1.5"><Lightbulb size={15} className="text-warning" /> Insights</span>} sub="Generated from the current data" />
          <ul className="flex-1 divide-y divide-sand-100">
            {ins.length === 0 && <li className="px-4 py-8 text-center text-sm text-ink-500">Nothing unusual for this filter.</li>}
            {ins.map((x) => (
              <li key={x.id}>
                <Link to={x.link ?? '#'} className="block px-4 py-3.5 hover:bg-sand-50">
                  <div className="flex items-start gap-2">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${{ red: 'bg-danger', amber: 'bg-warning', blue: 'bg-campus', green: 'bg-sage-500' }[x.tone]}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink-900">{x.title}</p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-ink-500">{x.body}</p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Revenue trend" sub={`GMV ${rupees(totals.gmv)} \u00B7 platform take ${rupees(totals.take)} over ${weeks} weeks`} />
          <div className="h-64 px-2 pb-2 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ left: 4, right: 12 }}>
                <defs>
                  <linearGradient id="gmv" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--color-sage-500)" stopOpacity={0.25} /><stop offset="100%" stopColor="var(--color-sage-500)" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--k-grid, #efe8dc)" />
                <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
                <YAxis tick={axis} tickLine={false} axisLine={false} tickFormatter={(v: number) => fmtCompactINR(v)} width={56} />
                <Tooltip content={<ChartTip money />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="gmv" name="GMV" stroke="var(--color-sage-500)" strokeWidth={2} fill="url(#gmv)" />
                <Area type="monotone" dataKey="take" name="Platform take (25%)" stroke="var(--color-clay-500)" strokeWidth={2} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Utilisation by therapist"
            sub={`Caseload as a share of capacity. Red bars are above the ${OVERLOAD}% overload threshold.`}
            action={<Pill tone={util.filter((u) => u.value > OVERLOAD).length ? 'red' : 'green'}>{util.filter((u) => u.value > OVERLOAD).length} overloaded</Pill>}
          />
          <div className="px-2 pb-2 pt-3" style={{ height: Math.max(220, util.length * 22 + 40) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={util} layout="vertical" margin={{ left: 8, right: 24 }}>
                <CartesianGrid horizontal={false} stroke="var(--k-grid, #efe8dc)" />
                <XAxis type="number" domain={[0, 100]} tick={axis} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${v}%`} />
                <YAxis type="category" dataKey="name" tick={{ ...axis, fontSize: 11.5 }} tickLine={false} axisLine={false} width={118} />
                <Tooltip cursor={{ fill: 'var(--color-sand-100)' }} formatter={(v) => [`${v}%`, 'Utilisation']} contentStyle={{ borderRadius: 8, background: 'var(--color-surface)', border: '1px solid var(--color-sand-200)', fontSize: 12 }} />
                <ReferenceLine x={OVERLOAD} stroke="var(--color-danger)" strokeDasharray="4 3" label={{ value: `${OVERLOAD}%`, position: 'top', fill: 'var(--color-danger)', fontSize: 11 }} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={12} className="cursor-pointer" onClick={(d: unknown) => { const id = (d as { payload?: { id?: string } })?.payload?.id; if (id) nav(`/admin/therapists/${id}`) }}>
                  {util.map((u) => <Cell key={u.id} fill={u.value > OVERLOAD ? 'var(--color-danger)' : u.status === 'paused' ? 'var(--color-sand-300)' : 'var(--color-sage-500)'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  )
}
