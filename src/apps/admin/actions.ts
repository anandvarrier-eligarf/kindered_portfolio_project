import { audit, cancelBooking, clientLabel, pushNotification, raiseCrisis } from '../../backend/actions'
import { delay, getDb, now, uid, update } from '../../backend/db'
import { fmtDayTime } from '../../backend/time'
import type { Application, CrisisFlag, DB, ID, Refund } from '../../backend/types'
import { getTherapist } from '../../data/therapists'

/** Admin-only actions. Every write goes through update() and leaves an audit trail. */

export const ADMIN_NAME = 'Neha Kapoor'
export const ADMIN_ROLE = 'Operations'
export const ADMIN_ACTOR = `${ADMIN_NAME} (Ops)`

/** Extra fields the admin portal stores on shared records (JSON is open-ended; other apps ignore them). */
export type RefundX = Refund & { note?: string; decidedBy?: string }
export type ApplicationX = Application & { checkedAt?: Partial<Record<CheckKey, string>> }

const nameOf = (d: DB, clientId: ID) => {
  const c = d.clients.find((x) => x.id === clientId)
  return c ? (c.name ? clientLabel(c) : 'Demo user') : 'Client'
}

// ------------------------------------------------------------------ crisis desk

function withFlag(id: ID, fn: (f: CrisisFlag, d: DB) => void) {
  update((d) => {
    const f = d.crises.find((x) => x.id === id)
    if (f) fn(f, d)
  })
}

function notifyTherapist(d: DB, f: CrisisFlag, title: string, body: string) {
  if (!f.therapistId) return
  pushNotification(d, { audience: 'therapist', targetId: f.therapistId, title, body, link: `/therapist/clients/${f.clientId}` })
}

export async function assignCrisis(id: ID) {
  await delay(450)
  withFlag(id, (f, d) => {
    f.status = 'in-progress'
    f.assignee = ADMIN_ACTOR
    f.log.push({ at: now(), by: ADMIN_ACTOR, text: 'Assigned to self. Calling client now.' })
    audit(d, ADMIN_ACTOR, 'crisis: assigned to self', f.id)
    notifyTherapist(d, f, 'Safety flag picked up', `${nameOf(d, f.clientId)} \u00B7 ${ADMIN_NAME} (on-duty ops) is contacting them now`)
    if (f.source === 'callback') {
      pushNotification(d, { audience: 'client', targetId: f.clientId, title: 'We\u2019re calling you shortly', body: 'Our on-duty counsellor will call within a few minutes.', link: '/app' })
    }
  })
}

export const CALL_TEMPLATES = [
  { label: 'Reached, safe', text: 'Reached client by phone. Client confirms they are safe right now. Reviewed safety plan and agreed a check-in tomorrow.' },
  { label: 'Reached, referred', text: 'Reached client by phone. Shared Tele-MANAS 14416 and the nearest 24/7 hospital. Client agreed to call if urges increase.' },
  { label: 'No answer', text: 'No answer. Left a neutral voicemail (no service name). Will retry in 10 minutes and send a discreet SMS.' },
  { label: 'Declined call', text: 'Client declined a call and preferred chat. Sent a check-in message; therapist asked to follow up today.' },
  { label: 'Parent informed', text: 'Minor account: spoke with the verified parent. Child is with family and supervised. Therapist briefed.' },
]

export async function logCallOutcome(id: ID, text: string) {
  await delay(500)
  withFlag(id, (f, d) => {
    if (f.status === 'open') { f.status = 'in-progress'; f.assignee = f.assignee ?? ADMIN_ACTOR }
    f.log.push({ at: now(), by: ADMIN_ACTOR, text: `Call outcome: ${text}` })
    audit(d, ADMIN_ACTOR, 'crisis: logged call outcome', f.id)
    notifyTherapist(d, f, 'Update on a safety flag', `${nameOf(d, f.clientId)} \u00B7 ${text.slice(0, 80)}`)
  })
}

export const ESCALATION_TARGETS = ['Emergency services (112)', 'Nominated emergency contact', 'Nearest partner hospital (24/7 psychiatry)'] as const

export async function escalateCrisis(id: ID, target: string, note: string) {
  await delay(700)
  withFlag(id, (f, d) => {
    f.status = 'in-progress'
    f.assignee = f.assignee ?? ADMIN_ACTOR
    f.log.push({ at: now(), by: ADMIN_ACTOR, text: `Escalated to ${target}. ${note}` })
    audit(d, ADMIN_ACTOR, `crisis: escalated to ${target}`, f.id)
    notifyTherapist(d, f, 'Safety flag escalated', `${nameOf(d, f.clientId)} \u00B7 escalated to ${target}. Please stay reachable.`)
    pushNotification(d, { audience: 'admin', targetId: 'admin', title: 'Crisis escalated', body: `${nameOf(d, f.clientId)} \u00B7 ${target}`, link: '/admin/crisis' })
  })
}

export async function resolveCrisis(id: ID, summary: string) {
  await delay(550)
  withFlag(id, (f, d) => {
    f.status = 'resolved'
    f.assignee = f.assignee ?? ADMIN_ACTOR
    f.log.push({ at: now(), by: ADMIN_ACTOR, text: `Resolved. ${summary}` })
    const c = d.clients.find((x) => x.id === f.clientId)
    if (c && c.risk === 'high') c.risk = 'elevated'
    audit(d, ADMIN_ACTOR, 'crisis: resolved', f.id)
    notifyTherapist(d, f, 'Safety flag resolved', `${nameOf(d, f.clientId)} \u00B7 ${summary.slice(0, 80)}`)
  })
}

export async function reopenCrisis(id: ID) {
  withFlag(id, (f, d) => {
    f.status = 'in-progress'
    f.log.push({ at: now(), by: ADMIN_ACTOR, text: 'Reopened.' })
    audit(d, ADMIN_ACTOR, 'crisis: reopened', f.id)
  })
}

/** Demo helper: raise a realistic flag as if it came from the customer app. */
export function simulateCrisis() {
  const db = getDb()
  const pool = db.clients.filter((c) => c.id !== db.meId)
  const c = pool[Math.floor(Math.random() * pool.length)]
  const tId = db.bookings.find((b) => b.clientId === c.id)?.therapistId
  const samples: { source: CrisisFlag['source']; excerpt: string }[] = [
    { source: 'callback', excerpt: 'Requested a call from the on-duty counsellor' },
    { source: 'message', excerpt: 'I don\u2019t see the point anymore, I want to end it all' },
    { source: 'assessment', excerpt: 'PHQ-9 item 9 answered "Nearly every day"' },
    { source: 'intake', excerpt: 'Sometimes I think everyone would be better off dead without me' },
  ]
  const s = samples[Math.floor(Math.random() * samples.length)]
  raiseCrisis({ clientId: c.id, therapistId: tId, ...s })
}

// ------------------------------------------------------------------ bookings, refunds, messages

export async function adminCancel(bookingId: ID, reason: string) {
  await delay(600)
  cancelBooking(bookingId, 'admin', reason)
  update((d) => {
    const a = d.audit.find((x) => x.target === bookingId && x.actor === 'admin' && x.action === 'cancelled')
    if (a) { a.actor = ADMIN_ACTOR; a.action = `cancelled booking (${reason})` }
  })
}

/** Approves an open refund for the booking, or creates an approved one. Credits are returned for credit-paid sessions. */
export async function issueRefund(bookingId: ID, amount: number, note: string) {
  await delay(700)
  update((d) => {
    const b = d.bookings.find((x) => x.id === bookingId)
    if (!b) return
    let r = d.refunds.find((x) => x.bookingId === bookingId && x.status === 'open') as RefundX | undefined
    if (!r) {
      r = { id: uid('r'), bookingId, clientId: b.clientId, therapistId: b.therapistId, amount, reason: note || 'Goodwill refund (ops)', status: 'open', at: now() }
      d.refunds.unshift(r)
    }
    r.amount = amount
    r.status = 'approved'
    r.resolvedAt = now()
    r.note = note
    r.decidedBy = ADMIN_ACTOR
    if (b.paidWith === 'credits') {
      const c = d.clients.find((x) => x.id === b.clientId)
      if (c) c.credits += 1
    }
    pushNotification(d, {
      audience: 'client', targetId: b.clientId, title: 'Refund approved',
      body: b.paidWith === 'credits' ? 'One session credit is back in your account.' : `\u20B9${amount.toLocaleString('en-IN')} will reach your ${b.paidWith === 'upi' ? 'UPI account' : 'card'} in 5\u20137 working days.`,
      link: '/app/sessions',
    })
    audit(d, ADMIN_ACTOR, `refund approved \u20B9${amount}`, r.id)
  })
}

export async function decideRefund(id: ID, decision: 'approved' | 'denied', note: string) {
  await delay(650)
  update((d) => {
    const r = d.refunds.find((x) => x.id === id) as RefundX | undefined
    if (!r) return
    r.status = decision
    r.resolvedAt = now()
    r.note = note
    r.decidedBy = ADMIN_ACTOR
    const b = d.bookings.find((x) => x.id === r.bookingId)
    if (decision === 'approved') {
      if (b?.paidWith === 'credits') { const c = d.clients.find((x) => x.id === r.clientId); if (c) c.credits += 1 }
      pushNotification(d, { audience: 'client', targetId: r.clientId, title: 'Refund approved', body: `\u20B9${r.amount.toLocaleString('en-IN')} will reach you in 5\u20137 working days. ${note}`.trim(), link: '/app/sessions' })
      pushNotification(d, { audience: 'therapist', targetId: r.therapistId, title: 'Refund issued for a session', body: `${b ? fmtDayTime(b.start) : ''} \u00B7 your share is adjusted in the next payout`, link: '/therapist/earnings' })
    } else {
      pushNotification(d, { audience: 'client', targetId: r.clientId, title: 'Update on your refund request', body: note || 'We couldn\u2019t approve this refund. Reply to this message if you\u2019d like us to look again.', link: '/app/sessions' })
    }
    audit(d, ADMIN_ACTOR, `refund ${decision}${note ? ` (${note})` : ''}`, r.id)
  })
}

/** Sends a system message into the client's thread with their therapist and notifies the client. */
export async function contactClient(clientId: ID, therapistId: ID, text: string) {
  await delay(600)
  update((d) => {
    d.messages.push({ id: uid('m'), clientId, therapistId, from: 'system', text: `${ADMIN_NAME} (${BRAND_TEAM}): ${text}`, at: now(), readByClient: false, readByTherapist: true })
    pushNotification(d, { audience: 'client', targetId: clientId, title: 'Message from the support team', body: text.slice(0, 90), link: `/app/messages/${therapistId}` })
    audit(d, ADMIN_ACTOR, 'messaged client (system message)', clientId)
  })
}
const BRAND_TEAM = 'Support'

// ------------------------------------------------------------------ therapists

export async function setTherapistStatus(id: ID, status: 'active' | 'paused' | 'suspended', reason: string, cancelUpcoming: boolean) {
  await delay(700)
  const upcoming = getDb().bookings.filter((b) => b.therapistId === id && b.status === 'confirmed' && new Date(b.start).getTime() > Date.now()).map((b) => b.id)
  if (cancelUpcoming) upcoming.forEach((bid) => cancelBooking(bid, 'admin', 'Therapist unavailable'))
  update((d) => {
    const prev = d.therapistStatus[id] ?? 'active'
    d.therapistStatus[id] = status
    const t = getTherapist(id)
    const verb = status === 'active' ? 'reactivated' : status
    pushNotification(d, {
      audience: 'therapist', targetId: id, title: status === 'active' ? 'Your profile is live again' : `Your profile has been ${verb}`,
      body: status === 'active' ? 'Clients can find and book you again.' : `Reason: ${reason}. Contact ops@kindred.example with questions.`, link: '/therapist',
    })
    audit(d, ADMIN_ACTOR, `therapist ${prev} \u2192 ${status}: ${reason}${cancelUpcoming && upcoming.length ? ` (${upcoming.length} sessions cancelled)` : ''}`, t?.name ?? id)
    if (cancelUpcoming) {
      d.audit.forEach((a) => { if (upcoming.includes(a.target ?? '') && a.actor === 'admin' && a.action === 'cancelled') { a.actor = ADMIN_ACTOR; a.action = 'cancelled booking (therapist unavailable)' } })
    }
  })
}

// ------------------------------------------------------------------ verification

export type CheckKey = keyof Application['checks']
export const CHECKS: { key: CheckKey; label: string; desc: string }[] = [
  { key: 'identity', label: 'Identity', desc: 'Aadhaar-based eKYC with liveness selfie' },
  { key: 'degree', label: 'Degree', desc: 'University verification of the highest qualification' },
  { key: 'registry', label: 'RCI / NMC registry', desc: 'Registration number looked up in the public register' },
  { key: 'reference', label: 'Professional reference', desc: 'Two references from supervisors or colleagues' },
  { key: 'interview', label: 'Clinical interview', desc: '45-minute panel interview with a case vignette' },
]

/** Deterministic simulated lookup. ap3's registry check always fails (name mismatch); unqualified applicants fail degree and registry. */
export function checkOutcome(a: Application, key: CheckKey): { pass: boolean; detail: string } {
  const unqualified = !/^(M\.|MD|Ph\.D|M\.Phil|M\.Sc|M\.A)/.test(a.qualification)
  const reg = a.registration.replace(' (sample)', '')
  const body = reg.startsWith('NMC') ? 'NMC' : 'RCI'
  const year = 2026 + (a.yearsExp % 3)
  switch (key) {
    case 'identity':
      return { pass: true, detail: `eKYC matched: name and date of birth match the PAN and Aadhaar on file; liveness score 0.97 (simulated).` }
    case 'degree':
      return unqualified
        ? { pass: false, detail: `${a.qualification} is below the minimum (Master\u2019s in clinical or counselling psychology). University confirmed the degree, but it does not qualify (simulated).` }
        : { pass: true, detail: `Confirmed with ${a.qualification.split(',').pop()?.trim()}: ${a.qualification.split(',')[0]}, awarded ${new Date().getFullYear() - a.yearsExp - 1}, transcript on file (simulated).` }
    case 'registry':
      if (a.id === 'ap3') return { pass: false, detail: `${body} registry: number ${reg} found, but it is registered to \u201CRitu Agrawal\u201D (different spelling) and expired Mar 2024. Ask for a renewed certificate and a name-change affidavit (simulated).` }
      if (unqualified || reg === '\u2014') return { pass: false, detail: `${body} registry: no registration number supplied. Clinical practice requires an active ${body} registration (simulated).` }
      return { pass: true, detail: `${body} registry: number ${reg} found, name matches, valid till ${year} (simulated).` }
    case 'reference':
      return { pass: true, detail: `2 of 2 references returned. Both rate clinical judgement 5/5 and confirm ${a.yearsExp} years of supervised practice (simulated).` }
    case 'interview':
      return { pass: true, detail: `Panel scorecard 4.4/5: strong risk assessment and boundaries; vignette handled with a clear safety plan (simulated).` }
  }
}

export async function runCheck(appId: ID, key: CheckKey) {
  const a = getDb().applications.find((x) => x.id === appId)
  if (!a) throw new Error('Application not found')
  await delay(1000 + Math.random() * 900)
  const res = checkOutcome(a, key)
  update((d) => {
    const x = d.applications.find((y) => y.id === appId) as ApplicationX | undefined
    if (!x) return
    x.checks[key] = res.pass
    x.checkedAt = { ...(x.checkedAt ?? {}), [key]: now() }
    audit(d, ADMIN_ACTOR, `verification: ${key} check ${res.pass ? 'passed' : 'failed'}`, x.name)
  })
  return res
}

export async function decideApplication(appId: ID, status: 'approved' | 'needs-info' | 'rejected', note: string) {
  await delay(700)
  update((d) => {
    const a = d.applications.find((x) => x.id === appId)
    if (!a) return
    a.status = status
    a.reviewerNote = note
    pushNotification(d, {
      audience: 'therapist', targetId: a.id,
      title: status === 'approved' ? 'Application approved' : status === 'rejected' ? 'Application update' : 'More information needed',
      body: note.slice(0, 120), link: '/therapist/application',
    })
    audit(d, ADMIN_ACTOR, `application ${status}${note ? `: ${note.slice(0, 80)}` : ''}`, a.name)
  })
}

// ------------------------------------------------------------------ employers, clients

export async function addCredits(empId: ID, n: number, note: string) {
  await delay(600)
  update((d) => {
    const e = d.employers.find((x) => x.id === empId)
    if (!e) return
    e.creditsTotal += n
    audit(d, ADMIN_ACTOR, `added ${n} credits${note ? ` (${note})` : ''}`, e.name)
  })
}

export function undoAddCredits(empId: ID, n: number) {
  update((d) => {
    const e = d.employers.find((x) => x.id === empId)
    if (!e) return
    e.creditsTotal = Math.max(e.creditsUsed, e.creditsTotal - n)
    audit(d, ADMIN_ACTOR, `undid credit top-up (${n})`, e.name)
  })
}

export async function verifyConsent(clientId: ID) {
  await delay(650)
  update((d) => {
    const c = d.clients.find((x) => x.id === clientId)
    if (!c) return
    c.consent = 'verified'
    pushNotification(d, { audience: 'client', targetId: c.id, title: 'Parental consent verified', body: `Sessions for ${c.childName ?? 'your child'} can now go ahead.`, link: '/app/profile' })
    audit(d, ADMIN_ACTOR, 'verified parental consent (DPDP s.9)', c.id)
  })
}

export function undoVerifyConsent(clientId: ID, prev: 'pending' | 'given') {
  update((d) => {
    const c = d.clients.find((x) => x.id === clientId)
    if (!c) return
    c.consent = prev
    audit(d, ADMIN_ACTOR, 'undid consent verification', c.id)
  })
}
