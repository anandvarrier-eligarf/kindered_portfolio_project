import { useMemo, useState, type ReactNode } from 'react'
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Download, IndianRupee, Wallet } from 'lucide-react'
import { delay, useDb } from '../../backend/db'
import { THERAPIST_SHARE } from '../../backend/actions'
import { addDays, fmtDay, fmtTime } from '../../backend/time'
import { Button, cn, rupees } from '../../components/ui'
import { Empty, PageHeader, Panel, Pill, Segmented, Spinner, useToast } from './kit'
import { grossFor, myBookings, myTherapist, PLATFORM_FEE, shortName, weekStart } from './actions'
import { paidLabel } from './shared'

const monthStart = (offset: number) => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); d.setMonth(d.getMonth() + offset); return d }

export function Earnings() {
  const db = useDb()
  const t = myTherapist(db)
  const toast = useToast()
  const [month, setMonth] = useState<'this' | 'last'>('this')
  const [all, setAll] = useState(false)
  const [busy, setBusy] = useState(false)

  const data = useMemo(() => {
    const done = myBookings(db).filter((b) => b.status === 'completed')
    const inMonth = (off: number) => done.filter((b) => { const s = new Date(b.start); return s >= monthStart(off) && s < monthStart(off + 1) }).sort((a, b) => b.start.localeCompare(a.start))
    const sum = (list: typeof done) => list.reduce((s, b) => s + grossFor(b), 0)
    const thisM = inMonth(0)
    const lastM = inMonth(-1)
    const ws = weekStart(new Date())
    const weeks = Array.from({ length: 10 }, (_, i) => {
      const s = addDays(ws, -7 * (9 - i))
      const e = addDays(s, 7)
      const list = done.filter((b) => { const d = new Date(b.start); return d >= s && d < e })
      return { week: s.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), sessions: list.length, net: Math.round(sum(list) * THERAPIST_SHARE) }
    })
    const payouts = db.payouts.filter((p) => p.therapistId === t.id).sort((a, b) => b.periodEnd.localeCompare(a.periodEnd))
    return { thisM, lastM, thisGross: sum(thisM), lastGross: sum(lastM), weeks, payouts }
  }, [db, t.id])

  const list = month === 'this' ? data.thisM : data.lastM
  const thisNet = Math.round(data.thisGross * THERAPIST_SHARE)
  const lastNet = Math.round(data.lastGross * THERAPIST_SHARE)
  const delta = lastNet ? Math.round(((thisNet - lastNet) / lastNet) * 100) : 0
  const nextPayout = data.payouts.find((p) => p.status === 'scheduled')
  const monthName = (off: number) => monthStart(off).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

  const download = async () => {
    setBusy(true)
    await delay(800)
    const rows = [['Date', 'Time', 'Client', 'Mode', 'Paid with', 'Gross (INR)', `Platform fee ${Math.round(PLATFORM_FEE * 100)}% (INR)`, 'Net (INR)']]
    list.slice().reverse().forEach((b) => {
      const c = db.clients.find((x) => x.id === b.clientId)
      const g = grossFor(b)
      rows.push([new Date(b.start).toLocaleDateString('en-IN'), fmtTime(b.start), c ? shortName(c) : 'Client', b.mode, paidLabel(b), String(g), String(Math.round(g * PLATFORM_FEE)), String(Math.round(g * THERAPIST_SHARE))])
    })
    const g = list.reduce((s, b) => s + grossFor(b), 0)
    rows.push(['Total', '', '', '', '', String(g), String(Math.round(g * PLATFORM_FEE)), String(Math.round(g * THERAPIST_SHARE))])
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `kindred-statement-${t.name.replace(/[^a-z]+/gi, '-').toLowerCase()}-${monthStart(month === 'this' ? 0 : -1).toISOString().slice(0, 7)}.csv`
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setBusy(false)
    toast(`Statement for ${monthName(month === 'this' ? 0 : -1)} downloaded`)
  }

  return (
    <div>
      <PageHeader title="Earnings" sub={`You keep ${Math.round(THERAPIST_SHARE * 100)}% of every session. Payouts go to your bank fortnightly.`}
        actions={<Button size="sm" variant="secondary" onClick={download} disabled={busy || !list.length}>{busy ? <Spinner /> : <Download size={15} />} Download statement</Button>} />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label={`${monthName(0).split(' ')[0]} so far`} value={rupees(thisNet)} sub={<>{data.thisM.length} sessions{lastNet ? <span className={cn('ml-1.5 font-semibold', delta >= 0 ? 'text-success' : 'text-danger')}>{delta >= 0 ? '+' : ''}{delta}% vs last month</span> : null}</>} />
        <Kpi label={monthName(-1).split(' ')[0]} value={rupees(lastNet)} sub={`${data.lastM.length} sessions · gross ${rupees(data.lastGross)}`} />
        <Kpi label="Next payout" value={nextPayout ? rupees(nextPayout.amount) : '—'} sub={nextPayout ? `${shortDate(nextPayout.periodStart)} – ${shortDate(nextPayout.periodEnd)} · arrives ${shortDate(addDays(nextPayout.periodEnd, 3))}` : 'Nothing scheduled'} />
        <Kpi label="Avg. per session" value={rupees(Math.round(t.price * THERAPIST_SHARE))} sub={`List price ${rupees(t.price)}`} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Panel title="Last 10 weeks" action={<div className="flex items-center gap-3 text-[11px] text-ink-500"><span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-sage-200" />Sessions</span><span className="inline-flex items-center gap-1"><span className="h-0.5 w-3 bg-clay-500" />Net ₹</span></div>}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data.weeks} margin={{ top: 8, right: 0, bottom: 0, left: -12 }}>
                <CartesianGrid stroke="var(--color-sand-200)" strokeDasharray="3 4" vertical={false} />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: 'var(--color-ink-500)' }} tickLine={false} axisLine={{ stroke: 'var(--color-sand-300)' }} interval="preserveStartEnd" />
                <YAxis yAxisId="s" allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--color-ink-500)' }} tickLine={false} axisLine={false} width={36} />
                <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11, fill: 'var(--color-ink-500)' }} tickLine={false} axisLine={false} width={52} tickFormatter={(v) => { const k = Number(v) / 1000; return `₹${Number.isInteger(k) ? k : k.toFixed(1)}k` }} />
                <Tooltip contentStyle={{ borderRadius: 10, background: 'var(--color-surface)', border: '1px solid var(--color-sand-200)', fontSize: 12 }} formatter={(v, name) => (name === 'net' ? [rupees(Number(v)), 'Net'] : [String(v), 'Sessions'])} />
                <Bar yAxisId="s" dataKey="sessions" fill="var(--color-sage-200)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                <Line yAxisId="r" dataKey="net" stroke="var(--color-clay-500)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--color-clay-500)', strokeWidth: 0 }} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Payouts" bodyClass="p-0">
          {data.payouts.length === 0 ? <Empty icon={<Wallet size={18} />} title="No payouts yet" /> : (
            <table className="w-full text-sm">
              <thead className="border-b border-sand-200 text-left text-xs font-semibold uppercase tracking-wide text-ink-500"><tr><th className="px-4 py-2">Period</th><th className="px-2 py-2 text-right">Amount</th><th className="px-4 py-2 text-right">Status</th></tr></thead>
              <tbody className="divide-y divide-sand-100">
                {data.payouts.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 text-ink-700">{new Date(p.periodStart).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – {new Date(p.periodEnd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                    <td className="px-2 py-2.5 text-right font-semibold tabular-nums text-ink-900">{rupees(p.amount)}</td>
                    <td className="px-4 py-2.5 text-right">{p.status === 'paid'
                      ? <Pill tone="sage">Paid {p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}</Pill>
                      : <Pill tone="warning">Scheduled</Pill>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="border-t border-sand-200 px-4 py-2.5 text-xs text-ink-500">Paid to HDFC Bank ••••4821 via NEFT, 3 days after each fortnight closes.</p>
        </Panel>
      </div>

      <Panel className="mt-5" title="Per-session breakdown" bodyClass="p-0"
        action={<Segmented size="sm" value={month} onChange={(v) => { setMonth(v); setAll(false) }} options={[{ value: 'this', label: 'This month' }, { value: 'last', label: 'Last month' }]} />}>
        {list.length === 0 ? <Empty icon={<IndianRupee size={18} />} title="No completed sessions in this month yet" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="border-b border-sand-200 bg-sand-50/60 text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
                <tr><th className="px-4 py-2">Session</th><th className="px-3 py-2">Client</th><th className="px-3 py-2">Paid with</th><th className="px-3 py-2 text-right">Gross</th><th className="px-3 py-2 text-right">Fee 25%</th><th className="px-4 py-2 text-right">Net</th></tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {(all ? list : list.slice(0, 10)).map((b) => {
                  const c = db.clients.find((x) => x.id === b.clientId)
                  const g = grossFor(b)
                  return (
                    <tr key={b.id}>
                      <td className="whitespace-nowrap px-4 py-2.5 text-ink-700">{fmtDay(b.start)}, {fmtTime(b.start)}</td>
                      <td className="px-3 py-2.5 font-medium text-ink-900">{c ? shortName(c) : 'Client'}</td>
                      <td className="px-3 py-2.5 text-ink-500">{paidLabel(b)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-ink-700">{rupees(g)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-ink-500">−{rupees(Math.round(g * PLATFORM_FEE))}</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-ink-900">{rupees(Math.round(g * THERAPIST_SHARE))}</td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot className="border-t border-sand-200 bg-sand-50/60 font-semibold">
                {(() => { const g = list.reduce((s, b) => s + grossFor(b), 0); return (
                  <tr><td className="px-4 py-2.5 text-ink-900" colSpan={3}>{list.length} sessions</td><td className="px-3 py-2.5 text-right tabular-nums">{rupees(g)}</td><td className="px-3 py-2.5 text-right tabular-nums text-ink-500">−{rupees(Math.round(g * PLATFORM_FEE))}</td><td className="px-4 py-2.5 text-right tabular-nums text-ink-900">{rupees(Math.round(g * THERAPIST_SHARE))}</td></tr>
                ) })()}
              </tfoot>
            </table>
            {list.length > 10 && <button onClick={() => setAll(!all)} className="w-full border-t border-sand-200 py-2.5 text-sm font-semibold text-sage-700 hover:bg-sand-50">{all ? 'Show fewer' : `Show all ${list.length}`}</button>}
          </div>
        )}
      </Panel>
    </div>
  )
}

function shortDate(d: string | Date) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function Kpi({ label, value, sub }: { label: string; value: string; sub: ReactNode }) {
  return (
    <div className="rounded-xl bg-surface p-4 ring-1 ring-sand-200">
      <p className="text-xs font-medium text-ink-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-ink-900">{value}</p>
      <p className="mt-1 text-xs text-ink-500">{sub}</p>
    </div>
  )
}
