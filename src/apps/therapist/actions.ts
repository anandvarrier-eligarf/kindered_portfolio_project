import { audit, clientLabel, pushNotification, raiseCrisisDraft, THERAPIST_SHARE } from '../../backend/actions'
import { now, uid, update } from '../../backend/db'
import { addDays, fmtDayTime, startOfDay } from '../../backend/time'
import type { Application, Booking, Client, DB, Homework, ID, Note } from '../../backend/types'
import { getTherapist } from '../../data/therapists'

/* ------------------------------------------------------------------ selectors */

export const PLATFORM_FEE = 1 - THERAPIST_SHARE
export const NOTE_SLA_HOURS = 48

export const myTherapist = (db: DB) => getTherapist(db.activeTherapistId) ?? getTherapist('t3')!

export function myBookings(db: DB) {
  return db.bookings.filter((b) => b.therapistId === db.activeTherapistId)
}

/** Clients this therapist has (or had) bookings with. */
export function myClients(db: DB): Client[] {
  const ids = new Set(myBookings(db).map((b) => b.clientId))
  db.messages.forEach((m) => { if (m.therapistId === db.activeTherapistId) ids.add(m.clientId) })
  return db.clients.filter((c) => ids.has(c.id))
}

export function bookingEnd(b: Booking) {
  return new Date(b.start).getTime() + b.durationMin * 60000
}

/** Within the join window: from 10 min before start to the scheduled end. */
export function canJoin(b: Booking, at = Date.now()) {
  const s = new Date(b.start).getTime()
  return b.status === 'confirmed' && at >= s - 10 * 60000 && at <= bookingEnd(b)
}

/** What the therapist earns for a booking. Credits sessions are paid by the employer at the list price. */
export function grossFor(b: Booking) {
  if (b.price > 0) return b.price
  return getTherapist(b.therapistId)?.price ?? 0
}

export function weekStart(d: Date | string | number) {
  const x = startOfDay(d)
  const dow = (x.getDay() + 6) % 7 // Monday = 0
  return addDays(x, -dow)
}

export function lastSessionAt(db: DB, clientId: ID) {
  const past = myBookings(db).filter((b) => b.clientId === clientId && (b.status === 'completed' || b.status === 'no-show'))
  return past.length ? past.reduce((a, b) => (a.start > b.start ? a : b)).start : undefined
}

export function nextSessionFor(db: DB, clientId: ID) {
  const t = Date.now()
  return myBookings(db)
    .filter((b) => b.clientId === clientId && b.status === 'confirmed' && bookingEnd(b) > t)
    .sort((a, b) => a.start.localeCompare(b.start))[0]
}

export function openCrisisFor(db: DB, clientId: ID) {
  return db.crises.find((c) => c.clientId === clientId && c.status !== 'resolved')
}

export function isFlagged(db: DB, c: Client) {
  return c.risk === 'high' || c.risk === 'elevated' || !!openCrisisFor(db, c.id)
}

export function unreadFromClient(db: DB, clientId: ID) {
  return db.messages.filter((m) => m.clientId === clientId && m.therapistId === db.activeTherapistId && m.from === 'client' && !m.readByTherapist).length
}

export function shortName(c: Client) {
  if (c.entry === 'family' && c.childName) return c.childName
  return c.name || 'Client'
}

export { clientLabel }

/* ------------------------------------------------------------------ actions */

export function setActiveTherapist(id: ID) {
  update((d) => { d.activeTherapistId = id })
}

export function markNotificationRead(id: ID) {
  update((d) => { const n = d.notifications.find((x) => x.id === id); if (n) n.read = true })
}

export function setWeekly(therapistId: ID, weekly: Record<number, string[]>) {
  update((d) => {
    let av = d.availability.find((a) => a.therapistId === therapistId)
    if (!av) { av = { therapistId, weekly: {}, blockedDates: [], acceptingNew: true }; d.availability.push(av) }
    av.weekly = Object.fromEntries(Object.entries(weekly).map(([k, v]) => [k, [...v].sort()]))
    audit(d, getTherapist(therapistId)?.name ?? therapistId, 'updated weekly availability')
  })
}

export function setBlockedDates(therapistId: ID, dates: string[]) {
  update((d) => {
    const av = d.availability.find((a) => a.therapistId === therapistId)
    if (av) av.blockedDates = [...new Set(dates)].sort()
  })
}

export function setAcceptingNew(therapistId: ID, on: boolean) {
  update((d) => {
    const av = d.availability.find((a) => a.therapistId === therapistId)
    if (av) av.acceptingNew = on
    audit(d, getTherapist(therapistId)?.name ?? therapistId, on ? 'opened to new clients' : 'closed to new clients')
  })
}

export function setPracticeStatus(therapistId: ID, status: 'active' | 'paused') {
  update((d) => {
    d.therapistStatus[therapistId] = status
    audit(d, getTherapist(therapistId)?.name ?? therapistId, status === 'paused' ? 'paused practice' : 'resumed practice')
    pushNotification(d, {
      audience: 'admin', targetId: 'admin',
      title: status === 'paused' ? 'Therapist paused practice' : 'Therapist resumed practice',
      body: `${getTherapist(therapistId)?.name} \u00B7 ${status === 'paused' ? 'hidden from new matches' : 'visible in matches again'}`,
      link: '/admin',
    })
  })
}

function ensureNote(d: DB, b: Booking): Note {
  let n = d.notes.find((x) => x.bookingId === b.id)
  if (!n) {
    n = {
      id: uid('n'), bookingId: b.id, clientId: b.clientId, therapistId: b.therapistId,
      subjective: '', objective: '', assessment: '', plan: '', aiDrafted: false, aiConsent: false, updatedAt: now(),
    }
    d.notes.push(n)
  }
  return n
}

export function setBookingStatus(id: ID, status: 'completed' | 'no-show') {
  update((d) => {
    const b = d.bookings.find((x) => x.id === id)
    if (!b) return
    b.status = status
    if (status === 'completed') ensureNote(d, b)
    const c = d.clients.find((x) => x.id === b.clientId)
    if (status === 'no-show') {
      pushNotification(d, { audience: 'client', targetId: b.clientId, title: 'We missed you today', body: `${getTherapist(b.therapistId)?.name} \u00B7 ${fmtDayTime(b.start)}. Book again when you\u2019re ready.`, link: '/app/sessions' })
    }
    audit(d, getTherapist(b.therapistId)?.name ?? 'Therapist', status === 'no-show' ? 'marked no-show' : 'completed session', c ? `${b.id} \u00B7 ${c.name}` : b.id)
  })
}

/** Creates (or returns) the note for a booking and returns its id. */
export function noteForBooking(bookingId: ID): ID {
  let id = ''
  update((d) => {
    const b = d.bookings.find((x) => x.id === bookingId)
    if (b) id = ensureNote(d, b).id
  })
  return id
}

export type NotePatch = Partial<Pick<Note, 'subjective' | 'objective' | 'assessment' | 'plan' | 'aiDrafted' | 'aiConsent' | 'sharedSummary'>>

export function saveNote(bookingId: ID, patch: NotePatch) {
  update((d) => {
    const b = d.bookings.find((x) => x.id === bookingId)
    if (!b) return
    const n = ensureNote(d, b)
    if (n.signedAt) {
      // Signed notes are locked; only the shared summary may still change.
      if (patch.sharedSummary !== undefined) n.sharedSummary = patch.sharedSummary
      return
    }
    Object.assign(n, patch)
    n.updatedAt = now()
  })
}

export function signNote(noteId: ID) {
  update((d) => {
    const n = d.notes.find((x) => x.id === noteId)
    if (!n || n.signedAt) return
    n.signedAt = now()
    n.updatedAt = now()
    audit(d, getTherapist(n.therapistId)?.name ?? 'Therapist', 'signed note', n.id)
  })
}

export function shareSummary(noteId: ID, text: string) {
  update((d) => {
    const n = d.notes.find((x) => x.id === noteId)
    if (!n) return
    n.sharedSummary = text
    pushNotification(d, { audience: 'client', targetId: n.clientId, title: 'Session summary from your therapist', body: text.slice(0, 90), link: '/app/sessions' })
    audit(d, getTherapist(n.therapistId)?.name ?? 'Therapist', 'shared session summary', n.id)
  })
}

export function assignHomework(h: Pick<Homework, 'clientId' | 'therapistId' | 'title' | 'detail' | 'due'>): Homework {
  const hw: Homework = { ...h, id: uid('h'), createdAt: now() }
  update((d) => {
    d.homework.push(hw)
    pushNotification(d, { audience: 'client', targetId: h.clientId, title: 'New between-session exercise', body: h.title, link: '/app' })
    audit(d, getTherapist(h.therapistId)?.name ?? 'Therapist', 'assigned homework', h.clientId)
  })
  return hw
}

export function removeHomework(id: ID) {
  let removed: Homework | undefined
  update((d) => {
    const i = d.homework.findIndex((h) => h.id === id)
    if (i >= 0) removed = d.homework.splice(i, 1)[0]
  })
  return removed
}

export function restoreHomework(h: Homework) {
  update((d) => { if (!d.homework.some((x) => x.id === h.id)) d.homework.push(h) })
}

export function setRisk(clientId: ID, risk: Client['risk'], reason: string, escalate: boolean, therapistId: ID) {
  update((d) => {
    const c = d.clients.find((x) => x.id === clientId)
    if (!c) return
    const from = c.risk
    c.risk = risk
    audit(d, getTherapist(therapistId)?.name ?? 'Therapist', `set risk ${from} \u2192 ${risk}: ${reason}`, clientId)
    if (escalate) {
      raiseCrisisDraft(d, { clientId, therapistId, source: 'assessment', excerpt: `Therapist flag: ${reason}`.slice(0, 140) })
      c.risk = risk // raiseCrisisDraft sets high; keep the therapist's choice
    }
  })
}

export function flagFromSession(clientId: ID, therapistId: ID, excerpt: string) {
  update((d) => {
    raiseCrisisDraft(d, { clientId, therapistId, source: 'assessment', excerpt: `In-session: ${excerpt}`.slice(0, 140) })
    audit(d, getTherapist(therapistId)?.name ?? 'Therapist', 'raised crisis flag from session', clientId)
  })
}

export function requestCheckIn(clientId: ID, therapistId: ID, kind: 'PHQ-9' | 'GAD-7') {
  update((d) => {
    pushNotification(d, { audience: 'client', targetId: clientId, title: 'A short check-in from your therapist', body: `${getTherapist(therapistId)?.name} asked you to complete a ${kind}. It takes about 2 minutes.`, link: '/app' })
    audit(d, getTherapist(therapistId)?.name ?? 'Therapist', `requested ${kind}`, clientId)
  })
}

export function submitApplication(a: Omit<Application, 'id' | 'submittedAt' | 'status' | 'checks'>): ID {
  const id = uid('ap')
  update((d) => {
    d.applications.unshift({
      ...a, id, submittedAt: now(), status: 'pending',
      checks: { registry: null, degree: null, identity: null, reference: null, interview: null },
    })
    pushNotification(d, { audience: 'admin', targetId: 'admin', title: 'New therapist application', body: `${a.name} \u00B7 ${a.title}`, link: '/admin/verification' })
    audit(d, a.name, 'submitted application', id)
  })
  return id
}
