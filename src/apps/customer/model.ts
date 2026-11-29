/**
 * Customer-app data layer over the shared mock backend.
 * Everything reads and writes `src/backend` so the therapist app and admin portal see changes live.
 * Customer-only fields (safety plan, switch credit, excluded therapists) live on the client record
 * through the `ClientExt` extension below; they are plain JSON so they persist with the DB.
 */
import { useEffect, useState } from 'react'
import { getDb, now, uid, update } from '../../backend/db'
import {
  POLICY_HOURS, audit, cancelBooking, hoursUntil, pushNotification, raiseCrisis, sendMessage,
} from '../../backend/actions'
import { addDays, atTime, startOfDay } from '../../backend/time'
import type { Assessment, Booking, Client, DB, ID, JournalEntry, Mood, Notification } from '../../backend/types'
import { THERAPISTS, getTherapist } from '../../data/therapists'
import type { Concern, EntryPoint, Language, SessionMode } from '../../data/types'
import { BRAND } from '../../brand'

// ------------------------------------------------------------------ extension types

export type SafetyStepId = 'warning' | 'coping' | 'distract' | 'helpers' | 'pros' | 'safe'
export interface SafetyPlan {
  steps: Record<SafetyStepId, string[]>
  reason?: string
  updatedAt: string
}

export interface ClientExt {
  safetyPlan?: SafetyPlan
  /** Therapists the user said were not the right fit. Hidden from matches. */
  excludedTherapists?: ID[]
  /** After a switch, the next first session with a new therapist is free. */
  switchCredit?: { fromId: ID; reason: string; at: string }
  phone?: string
}
export type Me = Client & ClientExt

export const ME = 'me'
export const getMe = (db: DB) => db.clients.find((c) => c.id === db.meId) as Me

export function updateMe(fn: (m: Me, d: DB) => void) {
  update((d) => {
    const m = d.clients.find((c) => c.id === d.meId) as Me | undefined
    if (m) fn(m, d)
  })
}
export const patchMe = (p: Partial<Me>) => updateMe((m) => { Object.assign(m, p) })

// ------------------------------------------------------------------ selectors

export const myBookings = (db: DB) =>
  db.bookings.filter((b) => b.clientId === db.meId).sort((a, b) => a.start.localeCompare(b.start))

const endOf = (b: Booking) => new Date(b.start).getTime() + b.durationMin * 60000

/** Confirmed bookings that haven't ended yet, soonest first. */
export const upcomingBookings = (db: DB) => myBookings(db).filter((b) => b.status === 'confirmed' && endOf(b) > Date.now())
/** Completed, no-show, cancelled, or confirmed-but-ended; newest first. */
export const pastBookings = (db: DB) =>
  myBookings(db).filter((b) => b.status !== 'confirmed' || endOf(b) <= Date.now()).reverse()

/** Therapists the user has a non-cancelled booking with (for Messages). */
export function myTherapistIds(db: DB) {
  const ids = new Set<string>()
  myBookings(db).forEach((b) => { if (b.status !== 'cancelled') ids.add(b.therapistId) })
  db.messages.forEach((m) => { if (m.clientId === db.meId) ids.add(m.therapistId) })
  return [...ids]
}

export const introBooking = (db: DB, therapistId: ID) =>
  myBookings(db).find((b) => b.therapistId === therapistId && b.kind === 'intro' && b.status !== 'cancelled')

export const hasSessionWith = (db: DB, therapistId: ID) =>
  myBookings(db).some((b) => b.therapistId === therapistId && b.kind === 'session' && b.status !== 'cancelled')

export const unreadMessages = (db: DB, therapistId?: ID) =>
  db.messages.filter((m) => m.clientId === db.meId && m.from !== 'client' && !m.readByClient && (!therapistId || m.therapistId === therapistId)).length

export const noteFor = (db: DB, bookingId: ID) => db.notes.find((n) => n.bookingId === bookingId)

export const myHomework = (db: DB) =>
  db.homework.filter((h) => h.clientId === db.meId).sort((a, b) => Number(!!a.doneAt) - Number(!!b.doneAt) || b.createdAt.localeCompare(a.createdAt))

export const myAssessments = (db: DB, kind?: Assessment['kind']) =>
  db.assessments.filter((a) => a.clientId === db.meId && (!kind || a.kind === kind)).sort((a, b) => a.at.localeCompare(b.at))

export const myMoods = (db: DB) => db.moods.filter((m) => m.clientId === db.meId).sort((a, b) => a.at.localeCompare(b.at))
export const myJournal = (db: DB) => db.journal.filter((j) => j.clientId === db.meId).sort((a, b) => b.at.localeCompare(a.at))

/** Most recent callback request that isn't resolved (or was resolved in the last 30 minutes). */
export function activeCallback(db: DB) {
  const c = db.crises.find((x) => x.clientId === db.meId && x.source === 'callback')
  if (!c) return null
  if (c.status === 'resolved') {
    const last = c.log[c.log.length - 1]?.at ?? c.at
    if (Date.now() - new Date(last).getTime() > 30 * 60000) return null
  }
  return c
}

/** Completed session from the last 3 days that the user hasn't rated yet. */
export const unratedRecent = (db: DB) =>
  pastBookings(db).find((b) => b.status === 'completed' && b.kind === 'session' && b.rating === undefined && Date.now() - new Date(b.start).getTime() < 3 * 86400000)

// ------------------------------------------------------------------ time and join window

export const JOIN_EARLY_MIN = 10

export type JoinState =
  | { phase: 'early'; minutesToOpen: number; minutesToStart: number }
  | { phase: 'open'; live: boolean; minutesToStart: number }
  | { phase: 'ended' }
  | { phase: 'closed' }

export function joinState(b: Booking, at = Date.now()): JoinState {
  if (b.status !== 'confirmed') return { phase: 'closed' }
  const start = new Date(b.start).getTime()
  if (at > endOf(b)) return { phase: 'ended' }
  const minutesToStart = Math.ceil((start - at) / 60000)
  if (at >= start - JOIN_EARLY_MIN * 60000) return { phase: 'open', live: at >= start, minutesToStart }
  return { phase: 'early', minutesToOpen: Math.ceil((start - JOIN_EARLY_MIN * 60000 - at) / 60000), minutesToStart }
}

/** "1 h 52 min", "3 days", "45 min". */
export function fmtDuration(min: number) {
  if (min < 1) return 'less than a minute'
  if (min < 60) return `${min} min`
  if (min < 60 * 24) {
    const h = Math.floor(min / 60)
    const m = min % 60
    return m ? `${h} h ${m} min` : `${h} h`
  }
  const d = Math.round(min / (60 * 24))
  return `${d} day${d === 1 ? '' : 's'}`
}

/** Re-renders every `ms` so countdowns stay current. */
export function useNow(ms = 15000) {
  const [t, setT] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setT(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return t
}

export const isLate = (b: Booking) => hoursUntil(b.start) < POLICY_HOURS
/** "Sana", "Dr. Meera". */
export const firstName = (name: string) => (name.startsWith('Dr.') ? name.split(' ').slice(0, 2).join(' ') : name.split(' ')[0])

export const MODE_LABEL: Record<SessionMode, string> = { video: 'Video', audio: 'Audio', chat: 'Chat' }

// ------------------------------------------------------------------ files

export function downloadFile(name: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const icsText = (s: string) => s.replace(/\\/g, '\\\\').replace(/[,;]/g, (m) => `\\${m}`).replace(/\n/g, '\\n')

/** Builds a standards-compliant .ics event with a 1-hour reminder and downloads it. */
export function downloadIcs(b: Booking, discreet: boolean) {
  const t = getTherapist(b.therapistId)
  const start = new Date(b.start)
  const end = new Date(start.getTime() + b.durationMin * 60000)
  const summary = discreet ? 'Daily Notes reminder' : `${b.kind === 'intro' ? 'Intro call' : 'Therapy session'} with ${t?.name ?? 'your therapist'}`
  const desc = discreet
    ? 'Open Daily Notes a few minutes early.'
    : `${MODE_LABEL[b.mode]} session on ${BRAND.name}. Open the app 10 minutes early to join the waiting room.\nNeed to change it? Free up to ${POLICY_HOURS} hours before.`
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${BRAND.name}//Customer app//EN`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:${b.id}@kindred.example`, `DTSTAMP:${icsDate(new Date())}`, `DTSTART:${icsDate(start)}`, `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsText(summary)}`, `DESCRIPTION:${icsText(desc)}`, `LOCATION:${icsText(discreet ? 'Online' : `${BRAND.name} app (online)`)}`,
    'BEGIN:VALARM', 'TRIGGER:-PT60M', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(discreet ? 'Reminder' : 'Your session starts in 1 hour')}`, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ]
  downloadFile(discreet ? 'reminder.ics' : `session-${start.toISOString().slice(0, 10)}.ics`, lines.join('\r\n'), 'text/calendar;charset=utf-8')
}

/** DPDP-style export of everything stored about the signed-in user. */
export function downloadMyData() {
  const db = getDb()
  const id = db.meId
  const data = {
    exportedAt: now(),
    about: `Data export from ${BRAND.name} (demo). Clinical notes are held by your therapist; request them from support.`,
    account: getMe(db),
    bookings: db.bookings.filter((b) => b.clientId === id),
    sessionSummaries: db.notes.filter((n) => n.clientId === id && n.sharedSummary).map((n) => ({ bookingId: n.bookingId, summary: n.sharedSummary, signedAt: n.signedAt })),
    messages: db.messages.filter((m) => m.clientId === id),
    homework: db.homework.filter((h) => h.clientId === id),
    checkIns: db.assessments.filter((a) => a.clientId === id),
    moods: db.moods.filter((m) => m.clientId === id),
    journal: db.journal.filter((j) => j.clientId === id),
    safetyRequests: db.crises.filter((c) => c.clientId === id),
    notifications: db.notifications.filter((n) => n.audience === 'client' && n.targetId === id),
  }
  downloadFile(`my-data-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), 'application/json')
}

// ------------------------------------------------------------------ actions

export function completeBooking(id: ID) {
  update((d) => {
    const b = d.bookings.find((x) => x.id === id)
    if (b && b.status === 'confirmed') b.status = 'completed'
  })
}

export function rateBooking(id: ID, rating: number, feedback: string) {
  update((d) => {
    const b = d.bookings.find((x) => x.id === id)
    if (!b) return
    b.rating = rating
    b.feedback = feedback.trim() || undefined
    audit(d, getMe(d).name || 'Client', `rated session ${rating}/5`, id)
  })
}

export function sendRunningLate(therapistId: ID, minutes: number) {
  return sendMessage(ME, therapistId, 'client', `Running about ${minutes} minutes late, sorry. I\u2019ll join as soon as I can.`)
}

export function autoReplyText(therapistId: ID) {
  const t = getTherapist(therapistId)
  return `${t ? firstName(t.name) : 'Your therapist'} usually replies within 24 hours. For urgent help, call ${BRAND.crisisLine.name} on ${BRAND.crisisLine.number} (free, 24/7) or tap \u201CGet help now\u201D.`
}

/** Adds the "usually replies within 24 hours" system message once per thread. */
export function ensureAutoReply(therapistId: ID) {
  const db = getDb()
  const thread = db.messages.filter((m) => m.clientId === db.meId && m.therapistId === therapistId)
  if (thread.some((m) => m.from === 'system')) return
  const lastClient = [...thread].reverse().find((m) => m.from === 'client')
  if (!lastClient) return
  if (thread.some((m) => m.from === 'therapist' && m.at > lastClient.at)) return
  sendMessage(db.meId, therapistId, 'system', autoReplyText(therapistId))
}

/** Saves today's mood (one per day, latest wins). Returns an undo function. */
export function saveMood(value: Mood['value']) {
  const db = getDb()
  const today = startOfDay(new Date()).getTime()
  const prev = db.moods.find((m) => m.clientId === db.meId && startOfDay(m.at).getTime() === today)
  const prevCopy = prev ? { ...prev } : null
  const newId = uid('mo')
  update((d) => {
    d.moods = d.moods.filter((m) => !(m.clientId === d.meId && startOfDay(m.at).getTime() === today))
    d.moods.push({ id: newId, clientId: d.meId, value, at: now() })
  })
  return () => update((d) => {
    d.moods = d.moods.filter((m) => m.id !== newId)
    if (prevCopy) d.moods.push(prevCopy)
  })
}

export function addJournal(prompt: string, text: string, shared: boolean) {
  const entry: JournalEntry = { id: uid('j'), clientId: ME, prompt, text: text.trim(), at: now(), shared }
  update((d) => {
    d.journal.push({ ...entry, clientId: d.meId })
    if (shared) {
      const tid = upcomingBookings(d)[0]?.therapistId ?? pastBookings(d)[0]?.therapistId
      if (tid) pushNotification(d, { audience: 'therapist', targetId: tid, title: 'A client shared a journal entry', body: text.slice(0, 90), link: `/therapist/clients/${d.meId}` })
    }
  })
  return entry
}

export function setJournalShared(id: ID, shared: boolean) {
  update((d) => { const j = d.journal.find((x) => x.id === id); if (j) j.shared = shared })
}

export function deleteJournal(id: ID) {
  const entry = getDb().journal.find((j) => j.id === id)
  update((d) => { d.journal = d.journal.filter((j) => j.id !== id) })
  return () => { if (entry) update((d) => { d.journal.push(entry) }) }
}

export function completeHomework(id: ID, reflection: string) {
  update((d) => {
    const h = d.homework.find((x) => x.id === id)
    if (!h) return
    h.doneAt = now()
    h.reflection = reflection.trim() || undefined
    const m = getMe(d)
    pushNotification(d, { audience: 'therapist', targetId: h.therapistId, title: 'Homework completed', body: `${m.name || 'A client'} finished \u201C${h.title}\u201D`, link: `/therapist/clients/${d.meId}` })
  })
}

export function undoHomework(id: ID) {
  update((d) => {
    const h = d.homework.find((x) => x.id === id)
    if (h) { h.doneAt = undefined; h.reflection = undefined }
  })
}

export function submitAssessment(kind: Assessment['kind'], answers: number[], shared: boolean) {
  const a: Assessment = { id: uid('as'), clientId: ME, kind, answers, score: answers.reduce((s, x) => s + x, 0), at: now(), shared }
  update((d) => { d.assessments.push({ ...a, clientId: d.meId }) })
  const risk = kind === 'PHQ-9' && (answers[8] ?? 0) > 0
  if (risk) {
    const db = getDb()
    const tid = upcomingBookings(db)[0]?.therapistId ?? pastBookings(db)[0]?.therapistId
    const label = ['', 'Several days', 'More than half the days', 'Nearly every day'][answers[8]]
    raiseCrisis({ clientId: db.meId, therapistId: tid, source: 'assessment', excerpt: `PHQ-9 item 9 answered \u201C${label}\u201D` })
  }
  return { id: a.id, risk }
}

export function setAssessmentShared(id: ID, shared: boolean) {
  update((d) => {
    const a = d.assessments.find((x) => x.id === id)
    if (!a) return
    a.shared = shared
    if (shared) {
      const tid = upcomingBookings(d)[0]?.therapistId ?? pastBookings(d)[0]?.therapistId
      if (tid) pushNotification(d, { audience: 'therapist', targetId: tid, title: `${a.kind} shared with you`, body: `${getMe(d).name || 'A client'} scored ${a.score}`, link: `/therapist/clients/${d.meId}` })
    }
  })
}

export function requestSwitch(fromId: ID, reason: string, cancelIds: ID[]) {
  updateMe((m, d) => {
    m.excludedTherapists = Array.from(new Set([...(m.excludedTherapists ?? []), fromId]))
    m.switchCredit = { fromId, reason, at: now() }
    pushNotification(d, { audience: 'admin', targetId: 'admin', title: 'Therapist switch requested', body: `${m.name || 'Client'} \u00B7 reason: ${reason}`, link: '/admin/bookings' })
    audit(d, m.name || 'Client', 'requested therapist switch', fromId)
  })
  cancelIds.forEach((id) => cancelBooking(id, 'client', 'Client is continuing with another therapist'))
}

export function undoExclude(therapistId: ID) {
  updateMe((m) => { m.excludedTherapists = (m.excludedTherapists ?? []).filter((x) => x !== therapistId) })
}

export function markNotificationRead(id: ID) {
  update((d) => { const n = d.notifications.find((x) => x.id === id); if (n) n.read = true })
}

/** Neutral wording on shared devices. */
export function notificationView(n: Notification, discreet: boolean) {
  if (!discreet) return { title: n.title, body: n.body }
  return { title: /message|replied/i.test(n.title) ? 'You have a new note' : 'You have a reminder', body: 'Open the app to see details.' }
}

// ------------------------------------------------------------------ demo profiles

interface DemoProfile {
  name: string; pronouns: string; age: number; city: string; concerns: Concern[]; languages: Language[]
  therapist: ID; mode: SessionMode; intake: string; childName?: string; childAge?: number
  summary: string; homework: [string, string]; opener: string
}

export const DEMO_PROFILES: Record<EntryPoint, DemoProfile> = {
  pride: {
    name: 'Riya', pronouns: 'she/they', age: 24, city: 'Delhi', concerns: ['identity', 'family', 'anxiety'], languages: ['English', 'Hindi'],
    therapist: 't3', mode: 'video',
    intake: 'I want to come out to my parents but I\u2019m scared of how they\u2019ll react. I\u2019d like to talk in Hindi sometimes.',
    summary: 'We mapped who in your family feels safest to talk to first, and noticed how much of your worry is about your mother\u2019s reaction. You don\u2019t have to decide a date. This week, just notice when the worry shows up.',
    homework: ['Write the letter you won\u2019t send', 'Write to your parents about what you wish they understood. You don\u2019t have to send it, or show anyone.'],
    opener: 'Hi Riya, it was good to meet you. Whatever pace you choose for this is the right one.',
  },
  direct: {
    name: 'Aditi', pronouns: 'she/her', age: 29, city: 'Bengaluru', concerns: ['anxiety', 'relationships', 'self-esteem'], languages: ['English', 'Hindi'],
    therapist: 't3', mode: 'video',
    intake: 'I overthink everything at night, I feel like I\u2019m not good enough at work and it\u2019s affecting my relationship.',
    summary: 'We looked at the \u201Cnot good enough\u201D voice and where it shows up: late at night and before meetings. You tried a 3-minute grounding exercise in session and rated your worry lower afterwards.',
    homework: ['Catch the critic', 'Twice this week, write down one thing the inner critic said and one kinder, truer response.'],
    opener: 'Hi Aditi, thanks for today. You did something hard by naming that voice out loud.',
  },
  family: {
    name: 'Nisha Gupta', pronouns: 'she/her', age: 38, city: 'Pune', concerns: ['child-behaviour', 'anxiety', 'academics'], languages: ['English', 'Hindi', 'Marathi'],
    therapist: 't4', mode: 'video', childName: 'Aarav', childAge: 9,
    intake: 'My son is 9, he has tantrums before school and refuses to go some days since a classmate started teasing him.',
    summary: 'Aarav drew his \u201Cworry monster\u201D and named two things that make mornings hard. With his agreement: he\u2019d like a calmer start to the day, so we planned a 10-minute morning routine together.',
    homework: ['Try the calm-morning routine', 'For 4 school days, follow the picture routine with Aarav and note one thing that went well each morning.'],
    opener: 'Hello Nisha, Aarav did really well today. I\u2019ve shared a short summary he was happy for you to see.',
  },
  campus: {
    name: 'Tara', pronouns: 'she/her', age: 20, city: 'Mumbai', concerns: ['academics', 'anxiety', 'loneliness'], languages: ['English', 'Hindi'],
    therapist: 't2', mode: 'chat',
    intake: 'Placements are next month, I\u2019m anxious all the time and I feel lonely in the hostel.',
    summary: 'We broke placement prep into three small daily blocks and talked about how lonely the hostel has felt since your roommate left. You chose one person to message this week.',
    homework: ['Three small blocks', 'Each day, do three 25-minute prep blocks with a 5-minute walk in between. Tick them off, don\u2019t judge them.'],
    opener: 'Hey Tara, good session. Remember the 3-breath reset before mock interviews.',
  },
  work: {
    name: 'Karan Mehta', pronouns: 'he/him', age: 32, city: 'Gurugram', concerns: ['work-burnout', 'sleep', 'stress'], languages: ['English', 'Hindi'],
    therapist: 't5', mode: 'video',
    intake: 'My manager keeps adding deadlines, I\u2019m burnt out, I can\u2019t sleep and I\u2019m snapping at my partner.',
    summary: 'We talked about how late-night email is eating into your sleep. You agreed to try a hard stop at 9:30 PM on three nights and notice what happens to the next morning.',
    homework: ['9:30 PM hard stop', 'On three nights this week, close the laptop at 9:30 PM. Note your sleep and mood the next morning.'],
    opener: 'Hi Karan, good to meet you today. Small boundaries first, we\u2019ll build from there.',
  },
}

function answersFor(score: number, n: number, protectLast: boolean) {
  const a = Array<number>(n).fill(0)
  let s = score
  let i = 0
  const span = protectLast ? n - 1 : n
  while (s > 0 && i < 200) {
    const idx = (i * 3) % span
    if (a[idx] < 3) { a[idx]++; s-- }
    i++
  }
  return a
}

/** Replaces the signed-in user's records with a believable, onboarded profile for an entry point. */
function isSameDayLocal(a: Date, b: Date) {
  return a.toDateString() === b.toDateString()
}

export function setupDemo(entry: EntryPoint) {
  const p = DEMO_PROFILES[entry]
  const t = THERAPISTS.find((x) => x.id === p.therapist)!
  const nowD = new Date()
  const today = startOfDay(nowD)
  const iso = (d: Date) => d.toISOString()
  const minsAgo = (m: number) => iso(new Date(nowD.getTime() - m * 60000))

  update((d) => {
    const id = d.meId
    d.bookings = d.bookings.filter((b) => b.clientId !== id)
    d.messages = d.messages.filter((m) => m.clientId !== id)
    d.notes = d.notes.filter((n) => n.clientId !== id)
    d.homework = d.homework.filter((h) => h.clientId !== id)
    d.assessments = d.assessments.filter((a) => a.clientId !== id)
    d.moods = d.moods.filter((m) => m.clientId !== id)
    d.journal = d.journal.filter((j) => j.clientId !== id)
    d.crises = d.crises.filter((c) => c.clientId !== id)
    d.notifications = d.notifications.filter((n) => !(n.audience === 'client' && n.targetId === id))
    d.therapistStatus[t.id] = 'active'

    const meIdx = d.clients.findIndex((c) => c.id === id)
    const fresh: Me = {
      id, name: p.name, pronouns: p.pronouns, entry, age: p.age, city: p.city,
      childName: p.childName, childAge: p.childAge, consent: entry === 'family' ? 'given' : 'not-needed',
      languages: p.languages, concerns: p.concerns, wantsAffirming: entry === 'pride', discreet: false, onboarded: true,
      employerId: entry === 'work' ? 'e1' : undefined, credits: entry === 'work' ? 5 : 0,
      createdAt: iso(addDays(today, -12)), risk: 'none', intakeText: p.intake,
    }
    if (meIdx >= 0) d.clients[meIdx] = fresh
    else d.clients.unshift(fresh)

    const paidWith: Booking['paidWith'] = entry === 'work' ? 'credits' : 'upi'
    const price = paidWith === 'credits' ? 0 : t.price

    // Intro call 10 days ago, first session 7 days ago.
    const intro: Booking = {
      id: uid('b'), clientId: id, therapistId: t.id, start: iso(atTime(addDays(today, -10), '18:00')), durationMin: 15, mode: 'video',
      kind: 'intro', price: 0, paidWith: 'free', status: 'completed', createdAt: iso(addDays(today, -11)),
    }
    const past: Booking = {
      id: uid('b'), clientId: id, therapistId: t.id, start: iso(atTime(addDays(today, -7), '18:00')), durationMin: 50, mode: p.mode,
      kind: 'session', price, paidWith, status: 'completed', createdAt: iso(addDays(today, -9)), rating: 5,
    }
    // Upcoming in about 2 hours, on a free half-hour.
    let start = new Date(nowD.getTime() + 120 * 60000)
    start.setSeconds(0, 0)
    start.setMinutes(start.getMinutes() < 30 ? 30 : 60)
    // Keep demo sessions at believable hours (8 AM–10 PM); otherwise use tomorrow evening.
    if (start.getHours() < 8 || start.getHours() >= 22 || !isSameDayLocal(start, nowD)) start = atTime(addDays(today, 1), '18:30')
    const taken = new Set(d.bookings.filter((b) => b.therapistId === t.id && b.status === 'confirmed').map((b) => new Date(b.start).getTime()))
    while (taken.has(start.getTime())) start = new Date(start.getTime() + 30 * 60000)
    const upcoming: Booking = {
      id: uid('b'), clientId: id, therapistId: t.id, start: iso(start), durationMin: 50, mode: p.mode,
      kind: 'session', price, paidWith, status: 'confirmed', createdAt: iso(addDays(today, -6)),
    }
    d.bookings.push(intro, past, upcoming)
    d.bookings.sort((a, b) => a.start.localeCompare(b.start))

    d.notes.push({
      id: uid('n'), bookingId: past.id, clientId: id, therapistId: t.id,
      subjective: `${p.name.split(' ')[0]} describes ${p.concerns[0].replace('-', ' ')} as the main concern this week.`,
      objective: 'Engaged and reflective. No risk indicators.', assessment: 'Good early alliance. Motivated for change.',
      plan: 'Weekly sessions. Between-session task agreed.', aiDrafted: true, aiConsent: true,
      signedAt: iso(new Date(new Date(past.start).getTime() + 70 * 60000)), sharedSummary: p.summary, updatedAt: past.start,
    })

    d.homework.push({
      id: uid('h'), clientId: id, therapistId: t.id, title: p.homework[0], detail: p.homework[1],
      createdAt: iso(new Date(new Date(past.start).getTime() + 75 * 60000)), due: iso(atTime(addDays(today, 2), '21:00')),
    })

    ;[[2, 12], [3, 11], [2, 10], [3, 9], [3, 8], [4, 6], [3, 5], [2, 4], [3, 3], [4, 2], [4, 1]].forEach(([v, ago]) => {
      d.moods.push({ id: uid('mo'), clientId: id, value: v as Mood['value'], at: iso(atTime(addDays(today, -ago), '21:15')) })
    })

    const phq = [12, 9]
    const gad = [13, 10]
    ;[21, 7].forEach((ago, i) => {
      d.assessments.push({ id: uid('as'), clientId: id, kind: 'PHQ-9', answers: answersFor(phq[i], 9, true), score: phq[i], at: iso(atTime(addDays(today, -ago), '20:00')), shared: true })
      d.assessments.push({ id: uid('as'), clientId: id, kind: 'GAD-7', answers: answersFor(gad[i], 7, false), score: gad[i], at: iso(atTime(addDays(today, -ago), '20:05')), shared: true })
    })

    d.journal.push({
      id: uid('j'), clientId: id, prompt: 'Name one small thing that went okay.', shared: false, at: iso(atTime(addDays(today, -3), '22:10')),
      text: entry === 'family' ? 'Aarav put his shoes on without a fight today. We both noticed.' : 'Made tea, sat on the balcony for ten minutes without my phone. It helped more than I expected.',
    })

    const msg = (from: 'client' | 'therapist', text: string, at: string, read = true) =>
      d.messages.push({ id: uid('m'), clientId: id, therapistId: t.id, from, text, at, readByClient: from === 'client' || read, readByTherapist: true })
    msg('therapist', p.opener, iso(new Date(new Date(past.start).getTime() + 80 * 60000)))
    msg('client', 'Thank you. It felt easier than I expected. See you next week.', iso(new Date(new Date(past.start).getTime() + 140 * 60000)))
    msg('therapist', `See you ${start.getHours() >= 17 ? 'this evening' : 'later today'}. If anything comes up before then, message me here.`, minsAgo(55), false)

    const n = (title: string, body: string, at: string, link: string, read: boolean) =>
      d.notifications.push({ id: uid('no'), audience: 'client', targetId: id, title, body, at, read, link })
    n(`${t.name} replied`, `See you ${start.getHours() >= 17 ? 'this evening' : 'later today'}\u2026`, minsAgo(55), `/app/messages/${t.id}`, false)
    n('Session today', `${t.name} \u00B7 starts in about 2 hours`, minsAgo(20), '/app/sessions', false)
    n('New homework', `${t.name} added \u201C${p.homework[0]}\u201D`, iso(new Date(new Date(past.start).getTime() + 76 * 60000)), '/app', true)
    n('Session summary shared', `${t.name} shared notes from your last session`, iso(new Date(new Date(past.start).getTime() + 72 * 60000)), '/app/sessions', true)
    d.notifications.sort((a, b) => b.at.localeCompare(a.at))
  })
}
