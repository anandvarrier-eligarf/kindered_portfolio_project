import { THERAPIST_SHARE, clientLabel, slotsFor } from '../../backend/actions'
import { DAY, addDays } from '../../backend/time'
import type { Booking, Client, CrisisFlag, DB, Employer } from '../../backend/types'
import { CONCERNS } from '../../data/concerns'
import { THERAPISTS, getTherapist } from '../../data/therapists'
import type { Concern, EntryPoint, SessionMode, Therapist } from '../../data/types'

/** All operational metrics are derived from the shared mock DB here, so every screen agrees. */

export const WEEK = 7 * DAY
export const TAKE_RATE = 1 - THERAPIST_SHARE
export const OVERLOAD = 85
export const SLA_MIN = 5

export const ENTRY_META: Record<EntryPoint, { label: string; color: string }> = {
  direct: { label: 'Direct', color: 'var(--color-ink-500)' },
  family: { label: 'Family', color: 'var(--color-family)' },
  campus: { label: 'Campus', color: 'var(--color-campus)' },
  pride: { label: 'Pride', color: 'var(--color-pride)' },
  work: { label: 'Work', color: 'var(--color-sage-500)' },
}
export const ENTRIES = Object.keys(ENTRY_META) as EntryPoint[]

const t = (iso: string) => new Date(iso).getTime()

/** Gross value of a booking. Employer-credit sessions are valued at the therapist's list price (billed to the employer). */
export function bookingValue(b: Booking) {
  if (b.paidWith === 'credits') return getTherapist(b.therapistId)?.price ?? 0
  return b.price
}

/** Clients that represent real people (the customer-app demo user only counts once onboarded). */
export function realClients(db: DB) {
  return db.clients.filter((c) => c.id !== db.meId || c.onboarded)
}

export function displayClient(c: Client | undefined) {
  if (!c) return 'Unknown client'
  if (!c.name) return 'Demo user (customer app)'
  return clientLabel(c)
}

export function clientIndex(db: DB) {
  return new Map(db.clients.map((c) => [c.id, c]))
}

function filterByEntry(db: DB, entry: EntryPoint | 'all') {
  const idx = clientIndex(db)
  const ok = (cid: string) => entry === 'all' || idx.get(cid)?.entry === entry
  return {
    bookings: db.bookings.filter((b) => ok(b.clientId)),
    clients: realClients(db).filter((c) => entry === 'all' || c.entry === entry),
    crises: db.crises.filter((c) => ok(c.clientId)),
  }
}

const median = (xs: number[]) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** First time a human (not the System) acted on a flag. */
export function firstContact(f: CrisisFlag) {
  const e = f.log.find((l) => l.by !== 'System' && t(l.at) >= t(f.at) - 60000)
  return e ? t(e.at) : null
}

export function isEscalated(f: CrisisFlag) {
  return f.log.some((l) => l.text.startsWith('Escalated'))
}

export interface Kpis {
  sessions: number
  gmv: number
  take: number
  activeClients: number
  signupToFirstH: number | null
  rebookRate: number | null
  noShowRate: number | null
  cancelRate: number | null
  utilisation: number
  overloaded: number
  openCrises: number
  newCrises: number
  crisisResponseMin: number | null
}

/** KPIs for the 7-day window ending at `end` (ms). */
export function kpisAt(db: DB, end: number, entry: EntryPoint | 'all'): Kpis {
  const { bookings, clients, crises } = filterByEntry(db, entry)
  const start = end - WEEK
  const inWin = bookings.filter((b) => t(b.start) >= start && t(b.start) < end)
  const done = inWin.filter((b) => b.status === 'completed')
  const ns = inWin.filter((b) => b.status === 'no-show')
  const gmv = [...done, ...ns].reduce((s, b) => s + bookingValue(b), 0)

  const active = new Set(bookings.filter((b) => b.status !== 'cancelled' && t(b.start) >= end - 4 * WEEK && t(b.start) < end).map((b) => b.clientId))

  const byClient = new Map<string, Booking[]>()
  bookings.filter((b) => b.status !== 'cancelled').forEach((b) => { const l = byClient.get(b.clientId) ?? []; l.push(b); byClient.set(b.clientId, l) })
  const lags: number[] = []
  let eligible = 0
  let rebooked = 0
  clients.forEach((c) => {
    const list = (byClient.get(c.id) ?? []).sort((a, b) => a.start.localeCompare(b.start))
    const firstDone = list.find((b) => b.status === 'completed' && t(b.start) < end)
    if (!firstDone) return
    const signup = Math.min(t(c.createdAt), ...list.map((b) => t(b.createdAt)))
    lags.push((t(firstDone.start) - signup) / 3600000)
    if (t(firstDone.start) < end - WEEK) {
      eligible++
      if (list.some((b) => b.id !== firstDone.id && t(b.start) > t(firstDone.start) && t(b.createdAt) < end)) rebooked++
    }
  })

  const responses = crises
    .filter((f) => t(f.at) < end)
    .map((f) => { const c = firstContact(f); return c && c < end ? (c - t(f.at)) / 60000 : null })
    .filter((x): x is number => x !== null)

  const live = THERAPISTS.filter((th) => (db.therapistStatus[th.id] ?? 'active') === 'active')
  return {
    sessions: done.length,
    gmv,
    take: Math.round(gmv * TAKE_RATE),
    activeClients: active.size,
    signupToFirstH: median(lags),
    rebookRate: eligible ? rebooked / eligible : null,
    noShowRate: done.length + ns.length ? ns.length / (done.length + ns.length) : null,
    cancelRate: inWin.length ? inWin.filter((b) => b.status === 'cancelled').length / inWin.length : null,
    utilisation: live.length ? live.reduce((s, th) => s + th.caseload, 0) / live.length : 0,
    overloaded: live.filter((th) => th.caseload > OVERLOAD).length,
    openCrises: crises.filter((f) => f.status !== 'resolved' && t(f.at) < end).length,
    newCrises: crises.filter((f) => t(f.at) >= start && t(f.at) < end).length,
    crisisResponseMin: median(responses),
  }
}

export interface WeekRow { label: string; start: number; total: number; gmv: number; take: number; [entry: string]: number | string }

export function weeklySeries(db: DB, weeks: number, entry: EntryPoint | 'all', end = Date.now()): WeekRow[] {
  const { bookings } = filterByEntry(db, entry)
  const idx = clientIndex(db)
  const rows: WeekRow[] = []
  for (let k = weeks - 1; k >= 0; k--) {
    const e = end - k * WEEK
    const s = e - WEEK
    const row: WeekRow = { label: new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), start: s, total: 0, gmv: 0, take: 0 }
    ENTRIES.forEach((en) => { row[en] = 0 })
    bookings.forEach((b) => {
      const x = t(b.start)
      if (x < s || x >= e) return
      if (b.status === 'completed') {
        const en = idx.get(b.clientId)?.entry ?? 'direct'
        row[en] = (row[en] as number) + 1
        row.total++
      }
      if (b.status === 'completed' || b.status === 'no-show') row.gmv += bookingValue(b)
    })
    row.take = Math.round(row.gmv * TAKE_RATE)
    rows.push(row)
  }
  return rows
}

/* ------------------------------------------------------------------ therapists */

export interface TherapistStats {
  t: Therapist
  status: 'active' | 'paused' | 'suspended'
  sessions4w: number
  upcoming: number
  noShowRate: number | null
  earnings4w: number
  rating: number
  ratingCount: number
  clients: number
  openSlots7d: number
}

export function therapistStats(db: DB, now = Date.now()): TherapistStats[] {
  return THERAPISTS.map((th) => {
    const bs = db.bookings.filter((b) => b.therapistId === th.id)
    const recent = bs.filter((b) => b.status === 'completed' && t(b.start) >= now - 4 * WEEK && t(b.start) < now)
    const past = bs.filter((b) => b.status === 'completed' || b.status === 'no-show')
    const ns = past.filter((b) => b.status === 'no-show').length
    const rated = bs.filter((b) => b.rating)
    let open = 0
    for (let i = 0; i < 7; i++) open += slotsFor(db, th.id, addDays(new Date(now), i)).filter((s) => s.available).length
    return {
      t: th,
      status: db.therapistStatus[th.id] ?? 'active',
      sessions4w: recent.length,
      upcoming: bs.filter((b) => b.status === 'confirmed' && t(b.start) > now).length,
      noShowRate: past.length ? ns / past.length : null,
      earnings4w: Math.round(recent.reduce((s, b) => s + bookingValue(b), 0) * THERAPIST_SHARE),
      rating: rated.length ? rated.reduce((s, b) => s + (b.rating ?? 0), 0) / rated.length : th.rating,
      ratingCount: rated.length,
      clients: new Set(bs.map((b) => b.clientId)).size,
      openSlots7d: open,
    }
  })
}

/* ------------------------------------------------------------------ insights */

export interface Insight { id: string; tone: 'red' | 'amber' | 'blue' | 'green'; title: string; body: string; link?: string; score: number }

const pct = (x: number) => `${Math.round(x * 100)}%`

export function insights(db: DB, weeks: number, entry: EntryPoint | 'all', now = Date.now()): Insight[] {
  const out: Insight[] = []
  const { bookings } = filterByEntry(db, entry)
  const idx = clientIndex(db)
  const stats = therapistStats(db, now)

  // 1. Capacity: the most loaded active therapist, and where to route new clients instead.
  const live = stats.filter((s) => s.status === 'active')
  const over = live.filter((s) => s.t.caseload > OVERLOAD).sort((a, b) => b.t.caseload - a.t.caseload)
  if (over.length) {
    const top = over[0]
    const theirClients = new Set(bookings.filter((b) => b.therapistId === top.t.id && b.status === 'confirmed' && t(b.start) > now).map((b) => b.clientId))
    const fam = [...theirClients].filter((id) => idx.get(id)?.entry === 'family').length
    const peers = live
      .filter((s) => s.t.id !== top.t.id && s.t.caseload <= OVERLOAD && (s.t.badges.some((b) => top.t.badges.includes(b)) || s.t.concerns.some((c) => top.t.concerns.includes(c))))
      .sort((a, b) => b.openSlots7d - a.openSlots7d)
    const alt = peers[0]
    const accepting = db.availability.find((a) => a.therapistId === top.t.id)?.acceptingNew
    out.push({
      id: 'capacity', tone: 'red', score: 90 + top.t.caseload - OVERLOAD,
      title: `${top.t.name} is at ${top.t.caseload}% capacity`,
      body: `${theirClients.size ? `${theirClients.size} client${theirClients.size === 1 ? '' : 's'} with upcoming sessions here${fam ? ` (${fam} family)` : ''}. ` : ''}${accepting ? 'Still accepting new clients' : 'Closed to new clients'}. ${over.length} of ${live.length} active therapists are above ${OVERLOAD}% (target under 10%).${alt ? ` Route new matches to ${alt.t.name} (${alt.t.caseload}%, ${alt.openSlots7d} open slots in 7 days).` : ''}`,
      link: `/admin/therapists/${top.t.id}`,
    })
  }

  // 2. No-show rate by session mode over the selected range.
  const since = now - weeks * WEEK
  const past = bookings.filter((b) => (b.status === 'completed' || b.status === 'no-show') && t(b.start) >= since && t(b.start) < now)
  const modes: SessionMode[] = ['video', 'audio', 'chat']
  const rates = modes.map((m) => {
    const xs = past.filter((b) => b.mode === m)
    const n = xs.filter((b) => b.status === 'no-show').length
    return { m, n, total: xs.length, r: xs.length ? n / xs.length : 0 }
  }).filter((x) => x.total >= 5)
  if (rates.length >= 2) {
    const hi = [...rates].sort((a, b) => b.r - a.r)[0]
    const lo = [...rates].sort((a, b) => a.r - b.r)[0]
    if (hi.r > lo.r) {
      const ratio = lo.r > 0 ? hi.r / lo.r : null
      out.push({
        id: 'noshow', tone: hi.r > 0.08 ? 'amber' : 'blue', score: 60 + Math.min(25, (ratio ?? 3) * 6),
        title: ratio ? `No-show rate for ${hi.m} sessions is ${ratio.toFixed(1)}\u00D7 ${lo.m}` : `${cap(hi.m)} sessions drive no-shows; ${lo.m} had none`,
        body: `${pct(hi.r)} of ${hi.total} ${hi.m} sessions vs ${pct(lo.r)} of ${lo.total} ${lo.m} sessions in the last ${weeks} weeks. Consider a 2-hour reminder for ${hi.m} bookings.`,
        link: `/admin/bookings?status=no-show&mode=${hi.m}`,
      })
    }
  }

  // 3. Fastest-moving entry point (last 4 weeks vs the 4 before).
  if (entry === 'all') {
    const half = Math.min(4, Math.floor(weeks / 2))
    const win = (a: number, b: number) => bookings.filter((x) => x.status === 'completed' && t(x.start) >= now - a * WEEK && t(x.start) < now - b * WEEK)
    const cur = win(half, 0), prev = win(half * 2, half)
    const moves = ENTRIES.map((en) => {
      const c = cur.filter((b) => idx.get(b.clientId)?.entry === en).length
      const p = prev.filter((b) => idx.get(b.clientId)?.entry === en).length
      return { en, c, p, d: p ? (c - p) / p : 0 }
    }).filter((x) => x.p >= 3)
    const big = moves.sort((a, b) => Math.abs(b.d) - Math.abs(a.d))[0]
    if (big && Math.abs(big.d) >= 0.1) {
      out.push({
        id: 'entry', tone: big.d > 0 ? 'green' : 'amber', score: 50 + Math.abs(big.d) * 20,
        title: `${ENTRY_META[big.en].label} sessions ${big.d > 0 ? 'up' : 'down'} ${pct(Math.abs(big.d))} vs the prior ${half} weeks`,
        body: `${big.c} completed sessions in the last ${half} weeks, compared with ${big.p} in the ${half} weeks before.`,
        link: `/admin/bookings?entry=${big.en}`,
      })
    }
  }

  // 4. Employer renewals at risk (credits nearly exhausted close to renewal).
  if (entry === 'all' || entry === 'work') {
    const soon = db.employers
      .map((e) => ({ e, days: Math.ceil((t(e.renewal) - now) / DAY), used: e.creditsUsed / e.creditsTotal }))
      .filter((x) => x.days <= 30)
      .sort((a, b) => a.days - b.days)[0]
    if (soon) {
      out.push({
        id: 'renewal', tone: 'amber', score: 55 + soon.used * 20,
        title: `${soon.e.name} renews in ${soon.days} days`,
        body: `${pct(soon.used)} of ${soon.e.creditsTotal.toLocaleString('en-IN')} credits used, ${soon.e.activeEmployees} active employees of ${soon.e.seats.toLocaleString('en-IN')} seats. Plan the renewal call with a credit top-up.`,
        link: `/admin/employers/${soon.e.id}`,
      })
    }
  }

  return out.sort((a, b) => b.score - a.score).slice(0, 3)
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

/* ------------------------------------------------------------------ employers (aggregate, anonymised) */

export const K_ANON = 10

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
function prng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let x = Math.imul(a ^ (a >>> 15), 1 | a)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

const WORK_CONCERNS: Concern[] = ['work-burnout', 'stress', 'anxiety', 'sleep', 'relationships', 'low-mood', 'self-esteem', 'family', 'grief', 'adhd']
export type EmpPeriod = '30d' | '90d' | 'term'
export const PERIOD_LABEL: Record<EmpPeriod, string> = { '30d': 'Last 30 days', '90d': 'Last 90 days', term: 'Contract to date' }

/**
 * Concern counts for an employer's employees. Employer populations are larger than the demo client sample, so the
 * distribution is modelled deterministically from the account's active-employee total, plus the real demo clients
 * linked to the employer. Each concern bucket is only shown when at least K_ANON employees contributed.
 */
export function employerConcerns(db: DB, e: Employer, period: EmpPeriod) {
  const factor = { '30d': 0.3, '90d': 0.65, term: 1 }[period]
  const contributors = Math.round(e.activeEmployees * factor)
  const r = prng(hash(e.id + 'concerns'))
  const weights = WORK_CONCERNS.map((c, i) => ({ c, w: (r() * 0.7 + 0.3) * (1 - i * 0.07) }))
  const sum = weights.reduce((s, x) => s + x.w, 0)
  const linked = realClients(db).filter((c) => c.employerId === e.id)
  const rows = weights.map(({ c, w }) => {
    const modelled = Math.round(contributors * (w / sum) * 1.7)
    const real = linked.filter((x) => x.concerns.includes(c)).length
    return { concern: c, label: CONCERNS[c].label, count: Math.min(contributors, modelled + real) }
  }).sort((a, b) => b.count - a.count)
  return { contributors, rows, hiddenAll: contributors < K_ANON }
}

/** Credits used per month since the contract started. Sums exactly to `creditsUsed`. */
export function employerMonthly(e: Employer, now = Date.now()) {
  const startMs = t(e.renewal) - 365 * DAY
  const months = Math.max(1, Math.min(12, Math.ceil((now - startMs) / (30.4 * DAY))))
  const r = prng(hash(e.id + 'monthly'))
  const w = Array.from({ length: months }, (_, i) => (0.55 + i / months) * (0.75 + r() * 0.5))
  const sum = w.reduce((s, x) => s + x, 0)
  const vals = w.map((x) => Math.floor((x / sum) * e.creditsUsed))
  vals[vals.length - 1] += e.creditsUsed - vals.reduce((s, x) => s + x, 0)
  const pace = Math.round(e.creditsTotal / 12)
  return vals.map((v, i) => {
    const d = new Date(startMs + i * 30.4 * DAY)
    return { label: d.toLocaleDateString('en-IN', { month: 'short' }), used: v, pace }
  })
}

export function daysUntil(iso: string, now = Date.now()) {
  return Math.ceil((t(iso) - now) / DAY)
}

/* ------------------------------------------------------------------ formatting */

export function fmtDuration(min: number | null) {
  if (min === null) return '\u2014'
  if (min < 1) return `${Math.max(1, Math.round(min * 60))} s`
  if (min < 60) return `${Math.round(min)} min`
  const h = min / 60
  if (h < 48) return `${h.toFixed(h < 10 ? 1 : 0)} h`
  return `${(h / 24).toFixed(1)} days`
}

export function fmtPct(x: number | null, digits = 0) {
  return x === null ? '\u2014' : `${(x * 100).toFixed(digits)}%`
}

export function fmtCompactINR(n: number) {
  if (n >= 1e7) return `\u20B9${(n / 1e7).toFixed(2)} Cr`
  if (n >= 1e5) return `\u20B9${(n / 1e5).toFixed(2)} L`
  if (n >= 1e3) return `\u20B9${(n / 1e3).toFixed(1)}k`
  return `\u20B9${n}`
}

export function fmtClock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = s % 60
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`
}

export function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
