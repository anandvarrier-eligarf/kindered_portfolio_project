import { CRISIS_TERMS } from '../data/concerns'
import { THERAPISTS, getTherapist } from '../data/therapists'
import { getDb, now, uid, update } from './db'
import { addDays, atTime, dateKey, fmtDayTime, startOfDay } from './time'
import type { Booking, Client, CrisisFlag, DB, ID, Message, Notification } from './types'

/** Platform commission: therapist keeps 75%. */
export const THERAPIST_SHARE = 0.75
/** Free reschedule / cancel window in hours. */
export const POLICY_HOURS = 12

// ------------------------------------------------------------------ selectors

export const me = (db: DB) => db.clients.find((c) => c.id === db.meId)!
export const clientById = (db: DB, id: ID) => db.clients.find((c) => c.id === id)
export const bookingsFor = (db: DB, q: { clientId?: ID; therapistId?: ID }) =>
  db.bookings.filter((b) => (!q.clientId || b.clientId === q.clientId) && (!q.therapistId || b.therapistId === q.therapistId))
export const threadFor = (db: DB, clientId: ID, therapistId: ID) =>
  db.messages.filter((m) => m.clientId === clientId && m.therapistId === therapistId).sort((a, b) => a.at.localeCompare(b.at))
export const notificationsFor = (db: DB, audience: Notification['audience'], targetId: ID) =>
  db.notifications.filter((n) => n.audience === audience && n.targetId === targetId).sort((a, b) => b.at.localeCompare(a.at))

/** Displayable name for a client; for family accounts shows the child. */
export function clientLabel(c: Client) {
  if (c.entry === 'family' && c.childName) return `${c.childName} (${c.childAge}) \u00B7 parent ${c.name.split(' ')[0]}`
  return c.name || 'You'
}

export interface Slot { time: string; iso: string; available: boolean }

/** Open slots for a therapist on a given day, based on weekly availability and existing bookings. */
export function slotsFor(db: DB, therapistId: ID, day: Date | string): Slot[] {
  const av = db.availability.find((a) => a.therapistId === therapistId)
  if (!av) return []
  const d = startOfDay(day)
  if (av.blockedDates.includes(dateKey(d))) return []
  const times = av.weekly[d.getDay()] ?? []
  const taken = new Set(
    db.bookings.filter((b) => b.therapistId === therapistId && b.status === 'confirmed').map((b) => new Date(b.start).getTime()),
  )
  const minStart = Date.now() + 60 * 60000 // can't book within the next hour
  return times.map((t) => {
    const s = atTime(d, t)
    return { time: t, iso: s.toISOString(), available: s.getTime() > minStart && !taken.has(s.getTime()) }
  })
}

/** Next available slot across the coming 14 days. */
export function nextAvailable(db: DB, therapistId: ID): Slot | null {
  for (let i = 0; i < 14; i++) {
    const s = slotsFor(db, therapistId, addDays(new Date(), i)).find((x) => x.available)
    if (s) return s
  }
  return null
}

export function hoursUntil(iso: string) {
  return (new Date(iso).getTime() - Date.now()) / 3600000
}

// ------------------------------------------------------------------ helpers used inside update()

export function pushNotification(draft: DB, n: Omit<Notification, 'id' | 'at' | 'read'>) {
  draft.notifications.unshift({ ...n, id: uid('no'), at: now(), read: false })
}

export function audit(draft: DB, actor: string, action: string, target?: string) {
  draft.audit.unshift({ id: uid('au'), at: now(), actor, action, target })
}

export function detectCrisis(text: string) {
  const t = text.toLowerCase()
  return CRISIS_TERMS.some((k) => t.includes(k))
}

// ------------------------------------------------------------------ actions

export function createBooking(input: Omit<Booking, 'id' | 'createdAt' | 'status' | 'durationMin'> & { durationMin?: number }): Booking {
  const b: Booking = { durationMin: input.kind === 'intro' ? 15 : 50, ...input, id: uid('b'), createdAt: now(), status: 'confirmed' }
  update((d) => {
    d.bookings.push(b)
    const c = d.clients.find((x) => x.id === b.clientId)
    if (c && b.paidWith === 'credits') c.credits = Math.max(0, c.credits - 1)
    const t = getTherapist(b.therapistId)
    pushNotification(d, {
      audience: 'therapist', targetId: b.therapistId,
      title: b.kind === 'intro' ? 'New intro call booked' : 'New session booked',
      body: `${c ? clientLabel(c) : 'A client'} \u00B7 ${fmtDayTime(b.start)}`, link: '/therapist/schedule',
    })
    pushNotification(d, {
      audience: 'client', targetId: b.clientId, title: 'Booking confirmed',
      body: `${t?.name ?? 'Your therapist'} \u00B7 ${fmtDayTime(b.start)}`, link: '/app/sessions',
    })
    audit(d, c?.name || 'Client', 'booked', b.id)
  })
  return b
}

export function cancelBooking(id: ID, by: 'client' | 'therapist' | 'admin', reason: string) {
  update((d) => {
    const b = d.bookings.find((x) => x.id === id)
    if (!b) return
    b.status = 'cancelled'
    b.cancelledBy = by
    b.cancelReason = reason
    const c = d.clients.find((x) => x.id === b.clientId)
    const late = hoursUntil(b.start) < POLICY_HOURS
    if (c && b.paidWith === 'credits' && (!late || by !== 'client')) c.credits += 1
    if (by !== 'therapist') {
      pushNotification(d, { audience: 'therapist', targetId: b.therapistId, title: 'Session cancelled', body: `${c ? clientLabel(c) : 'Client'} \u00B7 ${fmtDayTime(b.start)} \u00B7 ${reason}`, link: '/therapist/schedule' })
    }
    if (by !== 'client') {
      pushNotification(d, { audience: 'client', targetId: b.clientId, title: 'Your session was cancelled', body: `${getTherapist(b.therapistId)?.name} \u00B7 ${fmtDayTime(b.start)}. You won\u2019t be charged.`, link: '/app/sessions' })
    }
    audit(d, by, 'cancelled', b.id)
  })
}

export function rescheduleBooking(id: ID, newStart: string, by: 'client' | 'therapist') {
  update((d) => {
    const b = d.bookings.find((x) => x.id === id)
    if (!b) return
    b.rescheduledFrom = b.start
    b.start = newStart
    const c = d.clients.find((x) => x.id === b.clientId)
    pushNotification(d, by === 'client'
      ? { audience: 'therapist', targetId: b.therapistId, title: 'Session rescheduled', body: `${c ? clientLabel(c) : 'Client'} moved to ${fmtDayTime(newStart)}`, link: '/therapist/schedule' }
      : { audience: 'client', targetId: b.clientId, title: 'Session moved', body: `${getTherapist(b.therapistId)?.name} moved your session to ${fmtDayTime(newStart)}`, link: '/app/sessions' })
    audit(d, by, 'rescheduled', b.id)
  })
}

export function sendMessage(clientId: ID, therapistId: ID, from: Message['from'], text: string) {
  const crisis = from === 'client' && detectCrisis(text)
  update((d) => {
    d.messages.push({
      id: uid('m'), clientId, therapistId, from, text, at: now(),
      readByClient: from === 'client', readByTherapist: from === 'therapist',
    })
    const c = d.clients.find((x) => x.id === clientId)
    if (from === 'client') {
      pushNotification(d, { audience: 'therapist', targetId: therapistId, title: `New message from ${c?.name || 'a client'}`, body: text.slice(0, 90), link: `/therapist/messages/${clientId}` })
    } else if (from === 'therapist') {
      pushNotification(d, { audience: 'client', targetId: clientId, title: `${getTherapist(therapistId)?.name} replied`, body: text.slice(0, 90), link: `/app/messages/${therapistId}` })
    }
    if (crisis) raiseCrisisDraft(d, { clientId, therapistId, source: 'message', excerpt: text.slice(0, 140) })
  })
  return { crisis }
}

export function markThreadRead(clientId: ID, therapistId: ID, reader: 'client' | 'therapist') {
  update((d) => {
    d.messages.forEach((m) => {
      if (m.clientId === clientId && m.therapistId === therapistId) {
        if (reader === 'client') m.readByClient = true
        else m.readByTherapist = true
      }
    })
  })
}

export function raiseCrisisDraft(d: DB, f: Pick<CrisisFlag, 'clientId' | 'source' | 'excerpt'> & { therapistId?: ID }) {
  const c = d.clients.find((x) => x.id === f.clientId)
  if (c) c.risk = 'high'
  d.crises.unshift({ ...f, id: uid('cr'), at: now(), status: 'open', log: [{ at: now(), by: 'System', text: `Auto-flag from ${f.source}` }] })
  pushNotification(d, { audience: 'admin', targetId: 'admin', title: `Crisis flag: ${f.source}`, body: `${c?.name || 'Client'} \u00B7 contact within 5 minutes`, link: '/admin/crisis' })
  if (f.therapistId) {
    pushNotification(d, { audience: 'therapist', targetId: f.therapistId, title: 'Safety flag on a client', body: `${c?.name || 'Client'} \u00B7 on-duty counsellor has been alerted`, link: `/therapist/clients/${f.clientId}` })
  }
}

export function raiseCrisis(f: Pick<CrisisFlag, 'clientId' | 'source' | 'excerpt'> & { therapistId?: ID }) {
  update((d) => raiseCrisisDraft(d, f))
}

export function markNotificationsRead(audience: Notification['audience'], targetId: ID) {
  update((d) => d.notifications.forEach((n) => { if (n.audience === audience && n.targetId === targetId) n.read = true }))
}

/** All therapists with live status, for lists. */
export function activeTherapists(db: DB) {
  return THERAPISTS.filter((t) => (db.therapistStatus[t.id] ?? 'active') === 'active')
}

export const ON_DUTY = 'Dr. Aparna Sen (on-duty)'

export { getDb }
