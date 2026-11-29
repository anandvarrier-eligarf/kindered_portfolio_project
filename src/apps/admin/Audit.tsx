import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, FileClock, Search } from 'lucide-react'
import { useDb } from '../../backend/db'
import { dateKey, fmtDayTime } from '../../backend/time'
import type { DB } from '../../backend/types'
import { THERAPISTS, getTherapist } from '../../data/therapists'
import { DataTable, Empty, PageHeader, Pager, Panel, Pill, Segmented, Select, TextInput, Btn, downloadCsv, usePaged, useToast, type Col, type Tone } from './kit'
import { displayClient } from './metrics'

type ActorKind = 'ops' | 'system' | 'client' | 'therapist'
type Category = 'crisis' | 'booking' | 'refund' | 'verification' | 'therapist' | 'employer' | 'client'
interface Ev { id: string; at: string; actor: string; kind: ActorKind; action: string; category: Category; target?: string; link?: string; derived: boolean }

const KIND: Record<ActorKind, { label: string; tone: Tone }> = {
  ops: { label: 'Ops', tone: 'purple' }, system: { label: 'System', tone: 'neutral' }, client: { label: 'Client', tone: 'blue' }, therapist: { label: 'Therapist', tone: 'green' },
}
const CATS: Category[] = ['crisis', 'booking', 'refund', 'verification', 'therapist', 'employer', 'client']

function resolveTarget(db: DB, target?: string): { label?: string; link?: string; category?: Category } {
  if (!target) return {}
  const b = db.bookings.find((x) => x.id === target)
  if (b) return { label: `${target} · ${displayClient(db.clients.find((c) => c.id === b.clientId))}`, link: `/admin/bookings?id=${b.id}`, category: 'booking' }
  const f = db.crises.find((x) => x.id === target)
  if (f) return { label: `Flag · ${displayClient(db.clients.find((c) => c.id === f.clientId))}`, link: `/admin/crisis?flag=${f.id}`, category: 'crisis' }
  const r = db.refunds.find((x) => x.id === target)
  if (r) return { label: `Refund · ${displayClient(db.clients.find((c) => c.id === r.clientId))}`, link: '/admin/refunds?status=all', category: 'refund' }
  const c = db.clients.find((x) => x.id === target)
  if (c) return { label: displayClient(c), link: `/admin/clients/${c.id}`, category: 'client' }
  const t = THERAPISTS.find((x) => x.name === target)
  if (t) return { label: t.name, link: `/admin/therapists/${t.id}`, category: 'therapist' }
  const a = db.applications.find((x) => x.name === target)
  if (a) return { label: `Application · ${a.name}`, link: `/admin/verification/${a.id}`, category: 'verification' }
  const e = db.employers.find((x) => x.name === target)
  if (e) return { label: e.name, link: `/admin/employers/${e.id}`, category: 'employer' }
  return { label: target }
}

function kindOf(actor: string): ActorKind {
  if (/\(Ops\)|^admin$|on-duty/i.test(actor)) return 'ops'
  if (actor === 'System') return 'system'
  if (actor === 'therapist' || THERAPISTS.some((t) => t.name === actor)) return 'therapist'
  return 'client'
}

export function buildEvents(db: DB): Ev[] {
  const out: Ev[] = []
  const booked = new Set(db.audit.filter((a) => a.action === 'booked').map((a) => a.target))
  db.audit.forEach((a) => {
    const r = resolveTarget(db, a.target)
    const cat: Category = a.action.startsWith('crisis') ? 'crisis' : a.action.startsWith('refund') ? 'refund' : a.action.startsWith('verification') || a.action.startsWith('application') ? 'verification' : a.action.startsWith('therapist') ? 'therapist' : a.action.includes('credit') ? 'employer' : r.category ?? 'client'
    out.push({ id: a.id, at: a.at, actor: a.actor === 'admin' ? 'Ops (system action)' : a.actor === 'client' || a.actor === 'therapist' ? `${a.actor[0].toUpperCase()}${a.actor.slice(1)}` : a.actor, kind: kindOf(a.actor), action: a.action, category: cat, target: r.label, link: r.link, derived: false })
  })
  const now = new Date().toISOString()
  db.bookings.forEach((b) => {
    const c = db.clients.find((x) => x.id === b.clientId)
    const label = `${b.id} · ${displayClient(c)}`
    const link = `/admin/bookings?id=${b.id}`
    if (!booked.has(b.id)) out.push({ id: `d-${b.id}-c`, at: b.createdAt, actor: displayClient(c), kind: 'client', action: `booked ${b.kind} with ${getTherapist(b.therapistId)?.name}`, category: 'booking', target: label, link, derived: true })
    if (b.start < now && (b.status === 'completed' || b.status === 'no-show')) {
      out.push({ id: `d-${b.id}-s`, at: b.start, actor: 'System', kind: 'system', action: b.status === 'completed' ? 'session completed' : 'marked no-show', category: 'booking', target: label, link, derived: true })
    }
  })
  db.crises.forEach((f) => {
    if (!db.audit.some((a) => a.target === f.id)) {
      const first = f.log[0]
      if (first) out.push({ id: `d-${f.id}`, at: first.at, actor: 'System', kind: 'system', action: `crisis flag raised (${f.source})`, category: 'crisis', target: resolveTarget(db, f.id).label, link: `/admin/crisis?flag=${f.id}`, derived: true })
    }
  })
  return out.sort((a, b) => b.at.localeCompare(a.at))
}

export function AuditLog() {
  const db = useDb()
  const toast = useToast()
  const all = useMemo(() => buildEvents(db), [db])
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<'all' | ActorKind>('all')
  const [cat, setCat] = useState<'all' | Category>('all')
  const [range, setRange] = useState<'all' | '1' | '7' | '30'>('all')
  const [showDerived, setShowDerived] = useState(true)

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    const since = range === 'all' ? '' : new Date(Date.now() - Number(range) * 86400000).toISOString()
    return all.filter((e) => (kind === 'all' || e.kind === kind) && (cat === 'all' || e.category === cat) && (!since || e.at >= since) && (showDerived || !e.derived) && (!s || `${e.actor} ${e.action} ${e.target ?? ''}`.toLowerCase().includes(s)))
  }, [all, q, kind, cat, range, showDerived])
  const pg = usePaged(rows, 25, `${q}${kind}${cat}${range}${showDerived}`)

  const cols: Col<Ev>[] = [
    { key: 'at', header: 'Time', cell: (e) => <span className="whitespace-nowrap tabular-nums text-ink-900">{fmtDayTime(e.at)}</span> },
    { key: 'actor', header: 'Actor', cell: (e) => <span className="flex items-center gap-2"><Pill tone={KIND[e.kind].tone}>{KIND[e.kind].label}</Pill><span className="truncate">{e.actor}</span></span> },
    { key: 'action', header: 'Action', cell: (e) => <span className="text-ink-900">{e.action}{e.derived && <span className="ml-1.5 text-xs text-ink-500">(derived)</span>}</span> },
    { key: 'target', header: 'Target', cell: (e) => e.link ? <Link to={e.link} onClick={(x) => x.stopPropagation()} className="text-sage-700 hover:underline">{e.target}</Link> : <span>{e.target ?? '\u2014'}</span> },
    { key: 'cat', header: 'Area', wide: true, cell: (e) => <span className="capitalize text-ink-500">{e.category}</span> },
  ]

  const exportCsv = () => {
    downloadCsv(`kindred-audit-${dateKey(new Date())}.csv`, [['time', 'actor_type', 'actor', 'action', 'target', 'area', 'derived'], ...rows.map((e) => [new Date(e.at).toLocaleString('en-IN'), e.kind, e.actor, e.action, e.target, e.category, e.derived ? 'yes' : 'no'])])
    toast.push({ tone: 'success', title: `Exported ${rows.length} events` })
  }

  return (
    <div>
      <PageHeader
        title="Audit log"
        sub={`${db.audit.length} recorded actions plus events derived from bookings and flags. Kept for 3 years (DPDP Rules).`}
        actions={<Btn onClick={exportCsv} disabled={!rows.length}><Download size={15} /> Export CSV</Btn>}
      />
      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-sand-200 p-3">
          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-500" />
            <TextInput aria-label="Search audit log" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Actor, action or target" className="pl-8" />
          </div>
          <Segmented label="Actor" value={kind} onChange={setKind} options={[{ value: 'all', label: 'All' }, ...(['ops', 'system', 'client', 'therapist'] as const).map((k) => ({ value: k, label: KIND[k].label }))]} />
          <Select aria-label="Area" value={cat} onChange={(e) => setCat(e.target.value as 'all' | Category)} className="w-auto">
            <option value="all">All areas</option>{CATS.map((c) => <option key={c} value={c}>{c[0].toUpperCase() + c.slice(1)}</option>)}
          </Select>
          <Select aria-label="Time range" value={range} onChange={(e) => setRange(e.target.value as typeof range)} className="w-auto">
            <option value="all">All time</option><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option>
          </Select>
          <label className="flex items-center gap-1.5 text-[13px] text-ink-700"><input type="checkbox" checked={showDerived} onChange={(e) => setShowDerived(e.target.checked)} className="h-4 w-4 accent-[#284f3b]" /> Derived events</label>
          <span className="ml-auto text-[13px] tabular-nums text-ink-500">{rows.length} events</span>
        </div>
        <DataTable rows={pg.slice} cols={cols} rowKey={(e) => e.id} cardTitle="action"
          empty={<Empty icon={<FileClock size={20} />} title="No events match" body="Actions you take in the portal are recorded here instantly." />} />
        <Pager {...pg} onPage={pg.setPage} />
      </Panel>
    </div>
  )
}
