import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Activity, ArrowLeft, BookOpen, CircleCheck, ClipboardList, EyeOff, Lock, MessageSquare, NotebookPen, Search, Send, ShieldAlert, Trash2, Users,
} from 'lucide-react'
import { delay, useDb } from '../../backend/db'
import { fmtAgo, fmtDay, fmtTime } from '../../backend/time'
import type { Assessment, Client } from '../../backend/types'
import { CONCERNS } from '../../data/concerns'
import { Button, cn } from '../../components/ui'
import {
  ClientAvatar, Confirm, Empty, ENTRY_META, inputCls, PageHeader, Panel, Pill, RISK_META, Segmented, STATUS_META, textareaCls, useToast,
} from './kit'
import {
  clientLabel, isFlagged, lastSessionAt, myBookings, myClients, myTherapist, nextSessionFor, openCrisisFor, removeHomework, requestCheckIn,
  restoreHomework, setRisk, unreadFromClient,
} from './actions'
import { intakeFallback, severityBand } from './copilot'
import { HomeworkDialog } from './shared'

/* ------------------------------------------------------------------ list */

type EntryFilter = 'all' | Client['entry']

export function ClientsList() {
  const db = useDb()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [entry, setEntry] = useState<EntryFilter>('all')
  const [flagged, setFlagged] = useState(false)
  const [sort, setSort] = useState<'next' | 'last' | 'name'>('next')

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return myClients(db)
      .filter((c) => entry === 'all' || c.entry === entry)
      .filter((c) => !flagged || isFlagged(db, c))
      .filter((c) => !s || `${c.name} ${c.childName ?? ''} ${c.city} ${c.concerns.map((k) => CONCERNS[k].label).join(' ')}`.toLowerCase().includes(s))
      .map((c) => ({ c, last: lastSessionAt(db, c.id), next: nextSessionFor(db, c.id), unread: unreadFromClient(db, c.id), flag: isFlagged(db, c) }))
      .sort((a, b) => sort === 'name' ? clientLabel(a.c).localeCompare(clientLabel(b.c))
        : sort === 'last' ? (b.last ?? '').localeCompare(a.last ?? '')
          : (a.next?.start ?? '9').localeCompare(b.next?.start ?? '9'))
  }, [db, q, entry, flagged, sort])

  const all = myClients(db)
  const active = all.filter((c) => nextSessionFor(db, c.id)).length

  return (
    <div>
      <PageHeader title="Clients" sub={`${all.length} on your caseload · ${active} with upcoming sessions`} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, city or concern" aria-label="Filter clients" className={cn(inputCls, 'pl-9')} />
        </div>
        <div className="scrollbar-none flex max-w-full gap-1 overflow-x-auto">
          {(['all', 'direct', 'family', 'campus', 'pride', 'work'] as const).map((e) => (
            <button key={e} onClick={() => setEntry(e)} aria-pressed={entry === e}
              className={cn('shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 transition-colors', entry === e ? 'bg-ink-900 text-white ring-ink-900' : 'bg-surface text-ink-700 ring-sand-300 hover:bg-sand-50')}>
              {e === 'all' ? 'All entry points' : ENTRY_META[e].label}
            </button>
          ))}
        </div>
        <button onClick={() => setFlagged(!flagged)} aria-pressed={flagged}
          className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ring-1', flagged ? 'bg-danger text-white ring-danger' : 'bg-surface text-ink-700 ring-sand-300 hover:bg-sand-50')}>
          <ShieldAlert size={13} /> Flagged only
        </button>
        <label className="ml-auto flex items-center gap-2 text-xs font-medium text-ink-500">
          Sort
          <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-8 rounded-lg bg-surface px-2 text-sm text-ink-900 ring-1 ring-sand-300 outline-none focus:ring-2 focus:ring-sage-500">
            <option value="next">Next session</option><option value="last">Last session</option><option value="name">Name</option>
          </select>
        </label>
      </div>

      <div className="overflow-hidden rounded-xl bg-surface ring-1 ring-sand-200">
        {rows.length === 0 ? (
          <Empty icon={<Users size={18} />} title="No clients match" body="Try clearing a filter." action={<Button size="sm" variant="secondary" onClick={() => { setQ(''); setEntry('all'); setFlagged(false) }}>Clear filters</Button>} />
        ) : (
          <table className="w-full text-sm">
            <thead className="hidden border-b border-sand-200 bg-sand-50/60 text-left text-xs font-semibold uppercase tracking-wide text-ink-500 md:table-header-group">
              <tr><th className="px-4 py-2.5">Client</th><th className="px-3 py-2.5">Entry</th><th className="hidden px-3 py-2.5 xl:table-cell">Concerns</th><th className="px-3 py-2.5">Risk</th><th className="px-3 py-2.5">Last session</th><th className="px-3 py-2.5">Next session</th></tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {rows.map(({ c, last, next, unread, flag }) => (
                <tr key={c.id} onClick={() => nav(`/therapist/clients/${c.id}`)} className="cursor-pointer hover:bg-sand-50">
                  <td className="px-4 py-3">
                    <Link to={`/therapist/clients/${c.id}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-3">
                      <ClientAvatar c={c} size={34} />
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 font-semibold text-ink-900">
                          <span className="truncate">{clientLabel(c)}</span>
                          {flag && <ShieldAlert size={14} className="shrink-0 text-danger" aria-label="Safety flag" />}
                          {unread > 0 && <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-clay-100 px-1.5 text-[11px] font-bold text-clay-700"><MessageSquare size={10} />{unread}</span>}
                        </span>
                        <span className="block text-xs text-ink-500">{c.pronouns} · {c.age} · {c.city}</span>
                        <span className="mt-1 flex flex-wrap gap-1 md:hidden">
                          <Pill tone={ENTRY_META[c.entry].tone}>{ENTRY_META[c.entry].label}</Pill>
                          {c.risk !== 'none' && <Pill tone={RISK_META[c.risk].tone}>{RISK_META[c.risk].label}</Pill>}
                          <span className="text-xs text-ink-500">{next ? `Next ${fmtDay(next.start)}` : 'No upcoming'}</span>
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="hidden px-3 py-3 md:table-cell"><Pill tone={ENTRY_META[c.entry].tone}>{ENTRY_META[c.entry].label}</Pill></td>
                  <td className="hidden px-3 py-3 text-ink-700 xl:table-cell">{c.concerns.slice(0, 2).map((k) => CONCERNS[k].label).join(', ')}{c.concerns.length > 2 && <span className="text-ink-500"> +{c.concerns.length - 2}</span>}</td>
                  <td className="hidden px-3 py-3 md:table-cell">{c.risk === 'none' ? <span className="text-ink-500">—</span> : <Pill tone={RISK_META[c.risk].tone}>{RISK_META[c.risk].label}</Pill>}</td>
                  <td className="hidden whitespace-nowrap px-3 py-3 text-ink-700 md:table-cell">{last ? fmtDay(last) : <span className="text-ink-500">—</span>}</td>
                  <td className="hidden whitespace-nowrap px-3 py-3 md:table-cell">{next ? <span className="font-medium text-ink-900">{fmtDay(next.start)}, {fmtTime(next.start)}</span> : <span className="text-ink-500">None booked</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ detail */

const BANDS: Record<Assessment['kind'], { y1: number; y2: number; label: string; fill: string }[]> = {
  'PHQ-9': [
    { y1: 0, y2: 4, label: 'Minimal', fill: 'var(--color-sage-50)' }, { y1: 4, y2: 9, label: 'Mild', fill: 'var(--k-band-mild, #f5f1e4)' },
    { y1: 9, y2: 14, label: 'Moderate', fill: 'var(--color-family-soft)' }, { y1: 14, y2: 19, label: 'Mod. severe', fill: 'var(--color-clay-100)' }, { y1: 19, y2: 27, label: 'Severe', fill: 'var(--color-danger-soft)' },
  ],
  'GAD-7': [
    { y1: 0, y2: 4, label: 'Minimal', fill: 'var(--color-sage-50)' }, { y1: 4, y2: 9, label: 'Mild', fill: 'var(--k-band-mild, #f5f1e4)' },
    { y1: 9, y2: 14, label: 'Moderate', fill: 'var(--color-family-soft)' }, { y1: 14, y2: 21, label: 'Severe', fill: 'var(--color-danger-soft)' },
  ],
}

export function ClientDetail() {
  const { id } = useParams()
  const db = useDb()
  const nav = useNavigate()
  const toast = useToast()
  const t = myTherapist(db)
  const c = db.clients.find((x) => x.id === id)
  const [hwOpen, setHwOpen] = useState(false)
  const [kind, setKind] = useState<Assessment['kind']>('PHQ-9')
  const [riskDraft, setRiskDraft] = useState<Client['risk'] | null>(null)
  const [riskReason, setRiskReason] = useState('')
  const [escalate, setEscalate] = useState(false)

  const data = useMemo(() => {
    if (!c) return null
    const sessions = myBookings(db).filter((b) => b.clientId === c.id).sort((a, b) => b.start.localeCompare(a.start))
    const notes = db.notes.filter((n) => n.clientId === c.id && n.therapistId === t.id)
    const hw = db.homework.filter((h) => h.clientId === c.id && h.therapistId === t.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const assessments = db.assessments.filter((a) => a.clientId === c.id && a.shared).sort((a, b) => a.at.localeCompare(b.at))
    const journalAll = db.journal.filter((j) => j.clientId === c.id)
    const journal = journalAll.filter((j) => j.shared).sort((a, b) => b.at.localeCompare(a.at))
    const moods = db.moods.filter((m) => m.clientId === c.id).sort((a, b) => a.at.localeCompare(b.at))
    const crises = db.crises.filter((x) => x.clientId === c.id).sort((a, b) => b.at.localeCompare(a.at))
    return { sessions, notes, hw, assessments, journal, privateCount: journalAll.length - journal.length, moods, crises }
  }, [db, c, t.id])

  if (!c || !data) {
    return <Empty icon={<Users size={18} />} title="Client not found" body="They may have been removed from your caseload." action={<Button size="sm" variant="secondary" onClick={() => nav('/therapist/clients')}>Back to clients</Button>} />
  }

  const series = data.assessments.filter((a) => a.kind === kind).map((a) => ({ date: new Date(a.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), score: a.score }))
  const latest = (k: Assessment['kind']) => data.assessments.filter((a) => a.kind === k).at(-1)
  const open = openCrisisFor(db, c.id)
  const next = nextSessionFor(db, c.id)
  const completed = data.sessions.filter((b) => b.status === 'completed').length
  const max = kind === 'PHQ-9' ? 27 : 21

  return (
    <div>
      <Link to="/therapist/clients" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-500 hover:text-ink-900"><ArrowLeft size={15} /> Clients</Link>

      {isFlagged(db, c) && (
        <div className={cn('mb-4 flex flex-wrap items-center gap-2 rounded-xl px-4 py-3 text-sm', open ? 'bg-danger-soft text-danger' : 'bg-family-soft text-[#7a4f10]')}>
          <ShieldAlert size={16} />
          <span className="font-semibold">{open ? `Open crisis flag (${open.status})` : RISK_META[c.risk].label}</span>
          <span className="text-ink-700">{open ? `Raised ${fmtAgo(open.at)} from ${open.source}. The on-duty counsellor is handling first contact.` : data.crises[0] ? `Last ${data.crises[0].source} flag resolved ${fmtAgo(data.crises[0].log.at(-1)?.at ?? data.crises[0].at)}${data.crises[0].assignee ? ` by ${data.crises[0].assignee}` : ''}. Review the safety plan at each session.` : 'Set by clinician. Review the safety plan at each session.'}</span>
        </div>
      )}

      {/* Header */}
      <section className="mb-5 flex flex-wrap items-start gap-4 rounded-xl bg-surface p-5 ring-1 ring-sand-200">
        <ClientAvatar c={c} size={60} />
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-2xl text-ink-900">{c.entry === 'family' && c.childName ? c.childName : c.name}</h1>
          <p className="mt-0.5 text-sm text-ink-500">
            {c.entry === 'family' && c.childName ? `${c.childAge} yrs · booked by parent ${c.name}` : `${c.pronouns} · ${c.age} yrs`} · {c.city} · {c.languages.join(', ')}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Pill tone={ENTRY_META[c.entry].tone}>{ENTRY_META[c.entry].label} entry</Pill>
            <Pill tone={RISK_META[c.risk].tone}>{RISK_META[c.risk].label}</Pill>
            {c.entry === 'family' && <Pill tone={c.consent === 'verified' || c.consent === 'given' ? 'sage' : 'warning'}><Lock size={11} /> Parental consent: {c.consent}</Pill>}
            {c.discreet && <Pill><EyeOff size={11} /> Discreet mode on</Pill>}
            {c.employerId && <Pill tone="sage">Employer-paid · {c.credits} credits left</Pill>}
            <Pill>Client since {new Date(c.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</Pill>
          </div>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Button size="sm" variant="secondary" onClick={() => nav(`/therapist/messages/${c.id}`)}><MessageSquare size={15} /> Message</Button>
          <Button size="sm" onClick={() => setHwOpen(true)}><ClipboardList size={15} /> Assign homework</Button>
        </div>
        <dl className="grid w-full grid-cols-3 gap-px overflow-hidden rounded-lg bg-sand-200 text-sm ring-1 ring-sand-200 sm:grid-cols-4">
          {[
            ['Sessions', String(completed)],
            ['Next', next ? `${fmtDay(next.start)}, ${fmtTime(next.start)}` : 'None booked'],
            ['PHQ-9', latest('PHQ-9') ? `${latest('PHQ-9')!.score} · ${severityBand('PHQ-9', latest('PHQ-9')!.score)}` : '—'],
            ['GAD-7', latest('GAD-7') ? `${latest('GAD-7')!.score} · ${severityBand('GAD-7', latest('GAD-7')!.score)}` : '—'],
          ].map(([k, v], i) => (
            <div key={k} className={cn('bg-surface px-3 py-2', i === 3 && 'hidden sm:block')}><dt className="text-xs text-ink-500">{k}</dt><dd className="truncate font-semibold text-ink-900">{v}</dd></div>
          ))}
        </dl>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          <Panel title="Intake">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">In their words</p>
            <blockquote className="mt-1 border-l-2 border-sage-200 pl-3 text-[15px] leading-relaxed text-ink-700">{c.intakeText || intakeFallback(c)}</blockquote>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-500">Concerns</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">{c.concerns.map((k) => <Pill key={k} tone="sage">{CONCERNS[k].label}</Pill>)}</div>
            <p className="mt-3 text-xs text-ink-500">{c.wantsAffirming ? 'Asked for a queer-affirmative therapist. ' : ''}Prefers {c.languages.join(' or ')}.</p>
          </Panel>

          <Panel title="Progress" action={<div className="flex items-center gap-2">
            <Segmented size="sm" value={kind} onChange={setKind} options={[{ value: 'PHQ-9', label: 'PHQ-9' }, { value: 'GAD-7', label: 'GAD-7' }]} />
          </div>}>
            {series.length === 0 ? (
              <Empty icon={<Activity size={18} />} title={`No ${kind} scores shared yet`} body="Ask the client to complete a short check-in. It takes about two minutes."
                action={<Button size="sm" variant="secondary" onClick={async () => { await delay(400); requestCheckIn(c.id, t.id, kind); toast(`${kind} check-in sent to ${c.name.split(' ')[0]}`) }}><Send size={14} /> Request {kind}</Button>} />
            ) : (
              <>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={series} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                      {BANDS[kind].map((b) => <ReferenceArea key={b.label} y1={b.y1} y2={b.y2} fill={b.fill} fillOpacity={1} strokeOpacity={0} ifOverflow="hidden" />)}
                      <CartesianGrid stroke="var(--color-sand-200)" strokeDasharray="3 4" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--color-ink-500)' }} tickLine={false} axisLine={{ stroke: 'var(--color-sand-300)' }} />
                      <YAxis domain={[0, max]} ticks={kind === 'PHQ-9' ? [0, 5, 10, 15, 20, 27] : [0, 5, 10, 15, 21]} tick={{ fontSize: 11, fill: 'var(--color-ink-500)' }} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={{ borderRadius: 10, background: 'var(--color-surface)', border: '1px solid var(--color-sand-200)', fontSize: 12 }} formatter={(v) => [`${v} · ${severityBand(kind, Number(v))}`, kind]} />
                      <Line type="monotone" dataKey="score" stroke="var(--color-sage-700)" strokeWidth={2.5} dot={{ r: 4, fill: 'var(--color-sage-700)', strokeWidth: 0 }} activeDot={{ r: 6 }} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ink-500">
                    {BANDS[kind].map((b) => <span key={b.label} className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm ring-1 ring-sand-300" style={{ background: b.fill }} />{b.label}</span>)}
                  </div>
                  <button onClick={async () => { await delay(400); requestCheckIn(c.id, t.id, kind); toast(`${kind} check-in sent`) }} className="inline-flex items-center gap-1 text-xs font-semibold text-sage-700 hover:underline"><Send size={12} /> Request new {kind}</button>
                </div>
              </>
            )}
          </Panel>

          <Panel title={`Sessions & notes · ${data.sessions.length}`} bodyClass="p-0">
            {data.sessions.length === 0 ? <Empty icon={<NotebookPen size={18} />} title="No sessions yet" /> : (
              <ul className="max-h-[420px] divide-y divide-sand-100 overflow-y-auto">
                {data.sessions.map((b) => {
                  const n = data.notes.find((x) => x.bookingId === b.id)
                  return (
                    <li key={b.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
                      <span className="w-36 shrink-0 font-medium text-ink-900">{fmtDay(b.start)}, {fmtTime(b.start)}</span>
                      <Pill tone={STATUS_META[b.status].tone}>{STATUS_META[b.status].label}</Pill>
                      <span className="min-w-0 flex-1 truncate text-ink-500">{n?.sharedSummary ?? (b.status === 'cancelled' ? b.cancelReason : '')}</span>
                      {n && (
                        <Link to={`/therapist/notes/${n.id}`} className={cn('inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold', n.signedAt ? 'text-ink-500 hover:bg-sand-100' : 'bg-clay-50 text-clay-700 hover:bg-clay-100')}>
                          {n.signedAt ? <><Lock size={11} /> Signed note</> : <><NotebookPen size={11} /> Sign note</>}
                        </Link>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </Panel>
        </div>

        <div className="min-w-0 space-y-5">
          <Panel title="Risk & safety">
            <p className="mb-2 text-sm text-ink-500">Current level</p>
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-sand-100 p-0.5" role="radiogroup" aria-label="Risk level">
              {(['none', 'low', 'elevated', 'high'] as const).map((r) => (
                <button key={r} role="radio" aria-checked={c.risk === r} onClick={() => { if (r !== c.risk) { setRiskDraft(r); setRiskReason(''); setEscalate(r === 'high' && !open) } }}
                  className={cn('rounded-md py-1.5 text-xs font-semibold capitalize transition-colors', c.risk === r
                    ? r === 'high' ? 'bg-danger text-white' : r === 'elevated' ? 'bg-warning text-white' : 'bg-surface text-ink-900 shadow-soft'
                    : 'text-ink-500 hover:text-ink-900')}>
                  {r}
                </button>
              ))}
            </div>
            {data.crises.length > 0 && (
              <div className="mt-4">
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500">Flag history</p>
                <ul className="space-y-2">
                  {data.crises.slice(0, 3).map((x) => (
                    <li key={x.id} className="rounded-lg bg-sand-50 px-3 py-2 text-sm">
                      <div className="flex items-center justify-between gap-2"><span className="font-medium capitalize text-ink-900">{x.source}</span><Pill tone={x.status === 'resolved' ? 'sage' : 'danger'}>{x.status}</Pill></div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-ink-700">&ldquo;{x.excerpt}&rdquo;</p>
                      <p className="mt-1 text-xs text-ink-500">{fmtAgo(x.at)}{x.assignee ? ` · ${x.assignee}` : ''}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Panel>

          <Panel title={`Homework · ${data.hw.filter((h) => !h.doneAt).length} open`} action={<button onClick={() => setHwOpen(true)} className="text-xs font-semibold text-sage-700 hover:underline">+ Assign</button>} bodyClass="p-0">
            {data.hw.length === 0 ? (
              <Empty icon={<ClipboardList size={18} />} title="No homework yet" body="Assign a short exercise to practise between sessions." />
            ) : (
              <ul className="divide-y divide-sand-100">
                {data.hw.map((h) => {
                  const overdue = !h.doneAt && h.due && new Date(h.due).getTime() < Date.now()
                  return (
                    <li key={h.id} className="group px-4 py-3">
                      <div className="flex items-start gap-2">
                        <span className={cn('mt-0.5 shrink-0', h.doneAt ? 'text-success' : 'text-ink-300')}><CircleCheck size={16} /></span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-ink-900">{h.title}</p>
                          <p className="text-xs text-ink-500">{h.doneAt ? `Done ${fmtAgo(h.doneAt)}` : h.due ? `Due ${fmtDay(h.due)}` : 'No due date'} · assigned {fmtAgo(h.createdAt)}</p>
                          {h.reflection && <p className="mt-1.5 rounded-md bg-sage-50 px-2 py-1.5 text-xs text-sage-900">&ldquo;{h.reflection}&rdquo;</p>}
                        </div>
                        {overdue && <Pill tone="warning">Overdue</Pill>}
                        <button aria-label={`Remove ${h.title}`} onClick={() => {
                          const removed = removeHomework(h.id)
                          if (removed) toast(`Removed \u201C${h.title}\u201D`, { action: { label: 'Undo', onClick: () => restoreHomework(removed) } })
                        }} className="rounded p-1 text-ink-500 opacity-0 hover:bg-sand-100 hover:text-danger focus:opacity-100 group-hover:opacity-100 max-md:opacity-100"><Trash2 size={14} /></button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </Panel>

          <Panel title="Shared by client">
            {data.journal.length === 0 && data.moods.length === 0 ? (
              <div className="flex gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sand-100 text-ink-500"><Lock size={16} /></span>
                <div>
                  <p className="text-sm font-semibold text-ink-900">Nothing shared yet</p>
                  <p className="mt-0.5 text-sm text-ink-500">Mood check-ins and journal entries stay private unless {c.name.split(' ')[0] || 'the client'} chooses to share them with you. {data.privateCount > 0 && `${data.privateCount} private entr${data.privateCount > 1 ? 'ies are' : 'y is'} hidden.`}</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {data.moods.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">Mood check-ins · last {Math.min(14, data.moods.length)}</p>
                    <div className="mt-2 flex h-12 items-end gap-1">
                      {data.moods.slice(-14).map((m) => <span key={m.id} title={`${fmtDay(m.at)}: ${m.value}/5`} className="flex-1 rounded-sm bg-sage-500" style={{ height: `${m.value * 20}%`, opacity: 0.4 + m.value * 0.12 }} />)}
                    </div>
                  </div>
                )}
                {data.journal.slice(0, 3).map((j) => (
                  <div key={j.id} className="rounded-lg bg-sand-50 px-3 py-2">
                    <p className="flex items-center gap-1 text-xs font-semibold text-ink-500"><BookOpen size={12} /> {j.prompt} · {fmtAgo(j.at)}</p>
                    <p className="mt-1 line-clamp-3 text-sm text-ink-700">{j.text}</p>
                  </div>
                ))}
                {data.privateCount > 0 && <p className="flex items-center gap-1.5 text-xs text-ink-500"><Lock size={12} /> {data.privateCount} private entr{data.privateCount > 1 ? 'ies' : 'y'} not shown.</p>}
              </div>
            )}
          </Panel>
        </div>
      </div>

      <HomeworkDialog open={hwOpen} onClose={() => setHwOpen(false)} clientId={c.id} therapistId={t.id} />
      <Confirm open={!!riskDraft} onClose={() => setRiskDraft(null)} danger={riskDraft === 'high'}
        title={`Change risk to \u201C${riskDraft ?? ''}\u201D?`}
        body="This is recorded in the audit log with your name and reason."
        confirmLabel="Update risk level"
        onConfirm={async () => {
          if (!riskDraft) return
          if (!riskReason.trim()) { toast('Add a short reason first', { tone: 'error' }); return }
          await delay(600)
          setRisk(c.id, riskDraft, riskReason.trim(), escalate, t.id)
          toast(escalate ? 'Risk updated and on-duty counsellor alerted' : `Risk set to ${riskDraft}`)
          setRiskDraft(null)
        }}>
        <label htmlFor="risk-reason" className="text-sm font-medium text-ink-700">Reason</label>
        <textarea id="risk-reason" rows={3} value={riskReason} onChange={(e) => setRiskReason(e.target.value)} className={cn(textareaCls, 'mt-1')} placeholder="e.g. Disclosed passive ideation in session; no plan or intent." />
        {(riskDraft === 'high' || riskDraft === 'elevated') && !open && (
          <label className="mt-3 flex items-start gap-2 rounded-lg bg-danger-soft/60 px-3 py-2.5 text-sm text-ink-700">
            <input type="checkbox" checked={escalate} onChange={(e) => setEscalate(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#b4443a]" />
            <span><b className="text-danger">Also raise a crisis flag.</b> The on-duty counsellor is alerted and aims to contact the client within 5 minutes.</span>
          </label>
        )}
      </Confirm>
    </div>
  )
}
