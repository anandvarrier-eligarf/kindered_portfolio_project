import { THERAPISTS } from '../data/therapists'
import type { Concern, EntryPoint, Language, SessionMode } from '../data/types'
import { addDays, atTime, startOfDay } from './time'
import type {
  Application, Assessment, Availability, Booking, Client, CrisisFlag, DB, Employer, Homework, Message, Mood, Note,
  Notification, Payout, Refund,
} from './types'

/** Deterministic PRNG so every fresh demo looks the same. */
function rng(seedNum: number) {
  let a = seedNum
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CLIENT_SEED: [string, string, EntryPoint, number, string, Concern[], Language[]][] = [
  ['Aisha Khan', 'she/her', 'campus', 21, 'Delhi', ['academics', 'anxiety', 'loneliness'], ['English', 'Hindi']],
  ['Rahul Verma', 'he/him', 'work', 31, 'Bengaluru', ['work-burnout', 'sleep', 'stress'], ['English', 'Hindi']],
  ['Ishaan', 'they/them', 'pride', 24, 'Mumbai', ['identity', 'family', 'anxiety'], ['English', 'Hindi']],
  ['Priya Nair', 'she/her', 'direct', 29, 'Kochi', ['low-mood', 'relationships'], ['English', 'Malayalam']],
  ['Karthik S', 'he/him', 'work', 35, 'Chennai', ['anxiety', 'work-burnout'], ['English', 'Tamil']],
  ['Meghna Das', 'she/her', 'family', 38, 'Kolkata', ['child-behaviour', 'parenting'], ['English', 'Bengali']],
  ['Zoya Mirza', 'she/they', 'pride', 22, 'Hyderabad', ['identity', 'self-esteem'], ['English', 'Hindi', 'Telugu']],
  ['Arnav Gupta', 'he/him', 'campus', 19, 'Pune', ['academics', 'adhd', 'stress'], ['English', 'Hindi', 'Marathi']],
  ['Sneha Kulkarni', 'she/her', 'direct', 33, 'Pune', ['grief', 'low-mood'], ['English', 'Marathi']],
  ['Dev Patel', 'he/him', 'work', 27, 'Ahmedabad', ['stress', 'relationships'], ['English', 'Gujarati']],
  ['Ananya Rao', 'she/her', 'campus', 20, 'Bengaluru', ['loneliness', 'anxiety'], ['English', 'Kannada']],
  ['Farhan Ali', 'he/him', 'direct', 41, 'Lucknow', ['trauma', 'sleep'], ['English', 'Hindi']],
  ['Ritika Sharma', 'she/her', 'family', 36, 'Gurugram', ['child-behaviour', 'academics'], ['English', 'Hindi']],
  ['Nikhil Joshi', 'he/they', 'pride', 26, 'Delhi', ['identity', 'relationships', 'loneliness'], ['English', 'Hindi']],
  ['Tanvi Iyer', 'she/her', 'work', 30, 'Mumbai', ['anxiety', 'self-esteem'], ['English', 'Tamil']],
  ['Harsh Malik', 'he/him', 'campus', 22, 'Chandigarh', ['academics', 'low-mood'], ['English', 'Punjabi', 'Hindi']],
  ['Lavanya Reddy', 'she/her', 'direct', 28, 'Hyderabad', ['relationships', 'anxiety'], ['English', 'Telugu']],
  ['Samar Bose', 'he/him', 'work', 44, 'Kolkata', ['work-burnout', 'low-mood'], ['English', 'Bengali']],
  ['Kavya Menon', 'she/her', 'family', 40, 'Chennai', ['parenting', 'anxiety'], ['English', 'Tamil', 'Malayalam']],
  ['Rohan Kapoor', 'he/him', 'direct', 32, 'Delhi', ['relationships', 'stress'], ['English', 'Hindi']],
  ['Mira Thomas', 'she/her', 'campus', 23, 'Kochi', ['self-esteem', 'loneliness'], ['English', 'Malayalam']],
  ['Aditya Singh', 'he/him', 'work', 29, 'Noida', ['anxiety', 'sleep'], ['English', 'Hindi']],
  ['Pooja Desai', 'she/her', 'direct', 34, 'Surat', ['grief', 'family'], ['English', 'Gujarati']],
  ['Sid', 'they/them', 'pride', 20, 'Bengaluru', ['identity', 'academics'], ['English', 'Kannada']],
  ['Neeraj Pillai', 'he/him', 'work', 38, 'Bengaluru', ['work-burnout', 'relationships'], ['English', 'Malayalam']],
  ['Simran Kaur', 'she/her', 'campus', 21, 'Amritsar', ['academics', 'anxiety'], ['English', 'Punjabi']],
  ['Vivek Menon', 'he/him', 'direct', 45, 'Trivandrum', ['low-mood', 'sleep'], ['English', 'Malayalam']],
  ['Deepa Rao', 'she/her', 'family', 42, 'Mangaluru', ['child-behaviour', 'adhd'], ['English', 'Kannada']],
]

const CHILD_NAMES = ['Aarav', 'Diya', 'Vihaan', 'Anika', 'Kabir', 'Myra']

/** Which therapists a seeded client sees, chosen by entry point so caseloads look plausible. */
function pickTherapist(entry: EntryPoint, r: () => number) {
  const pool = THERAPISTS.filter((t) =>
    entry === 'family' ? t.ageGroups.includes('children')
      : entry === 'pride' ? t.badges.includes('affirming')
        : entry === 'campus' ? t.badges.includes('campus') || t.price <= 1600
          : entry === 'work' ? t.badges.includes('workplace') || t.ageGroups.includes('adults')
            : t.ageGroups.includes('adults'),
  )
  return pool[Math.floor(r() * pool.length)]
}

const WEEKLY_TEMPLATES: Record<number, string[]>[] = [
  { 1: ['10:00', '11:00', '17:00', '18:00', '19:00'], 2: ['10:00', '11:00', '18:00', '19:00', '20:30'], 3: ['17:00', '18:00', '19:00', '20:30'], 4: ['10:00', '11:00', '18:00', '19:00'], 5: ['17:00', '18:00', '19:00'], 6: ['10:00', '11:00', '12:00'] },
  { 1: ['08:00', '09:00', '13:00', '20:00', '21:00'], 2: ['08:00', '09:00', '20:00', '21:00'], 3: ['08:00', '13:00', '20:00', '21:00'], 4: ['08:00', '09:00', '20:00'], 5: ['08:00', '09:00', '13:00'], 0: ['11:00', '12:00'] },
  { 1: ['16:00', '17:00', '18:00', '20:30'], 2: ['16:00', '17:00', '18:00'], 3: ['16:00', '17:00', '18:00', '20:30'], 4: ['16:00', '17:00', '20:30'], 5: ['16:00', '17:00', '18:00'], 6: ['11:00', '12:00', '16:00'] },
]

export function seed(): DB {
  const r = rng(20250401)
  const nowD = new Date()
  const today = startOfDay(nowD)
  const iso = (d: Date) => d.toISOString()

  // ---------- clients ----------
  const clients: Client[] = CLIENT_SEED.map(([name, pronouns, entry, age, city, concerns, languages], i) => ({
    id: `c${i + 1}`,
    name, pronouns, entry, age, city, concerns, languages,
    childName: entry === 'family' ? CHILD_NAMES[i % CHILD_NAMES.length] : undefined,
    childAge: entry === 'family' ? 7 + (i % 9) : undefined,
    consent: entry === 'family' ? 'verified' : 'not-needed',
    wantsAffirming: entry === 'pride',
    discreet: entry === 'pride' && i % 2 === 0,
    onboarded: true,
    employerId: entry === 'work' ? ['e1', 'e2', 'e3', 'e4'][i % 4] : undefined,
    credits: entry === 'work' ? 4 + (i % 5) : 0,
    createdAt: iso(addDays(today, -70 + i)),
    risk: i === 2 ? 'elevated' : i === 11 ? 'low' : 'none',
  }))

  const me: Client = {
    id: 'me', name: '', pronouns: '', entry: 'direct', age: 0, city: '', consent: 'not-needed',
    languages: ['English'], concerns: [], wantsAffirming: false, discreet: false, onboarded: false, credits: 6,
    createdAt: iso(nowD), risk: 'none',
  }

  // ---------- availability ----------
  const availability: Availability[] = THERAPISTS.map((t, i) => ({
    therapistId: t.id,
    weekly: WEEKLY_TEMPLATES[i % WEEKLY_TEMPLATES.length],
    blockedDates: [],
    acceptingNew: t.caseload < 93,
  }))

  // ---------- bookings: 10 weeks back, 2 weeks ahead ----------
  const bookings: Booking[] = []
  const modes: SessionMode[] = ['video', 'video', 'video', 'audio', 'chat']
  const assignment = new Map<string, string>()
  clients.forEach((c) => assignment.set(c.id, pickTherapist(c.entry, r).id))
  // Make sure the "default" demo therapist (Sana, t3) has a full, interesting day today.
  ;['c3', 'c7', 'c14', 'c24'].forEach((cid) => assignment.set(cid, 't3'))

  let bid = 1
  for (const c of clients) {
    const tId = assignment.get(c.id)!
    const t = THERAPISTS.find((x) => x.id === tId)!
    const av = availability.find((a) => a.therapistId === tId)!
    const weekday = Object.keys(av.weekly).map(Number)[Math.floor(r() * Object.keys(av.weekly).length)]
    const slot = av.weekly[weekday][Math.floor(r() * av.weekly[weekday].length)]
    const startWeeksAgo = 2 + Math.floor(r() * 9)
    for (let w = -startWeeksAgo; w <= 2; w++) {
      if (r() < 0.12) continue // skipped week
      const base = addDays(today, w * 7)
      const delta = (weekday - base.getDay() + 7) % 7
      const day = addDays(base, delta)
      const start = atTime(day, slot)
      const past = start.getTime() < nowD.getTime() - 50 * 60000
      const roll = r()
      const status: Booking['status'] = past ? (roll < 0.06 ? 'no-show' : roll < 0.11 ? 'cancelled' : 'completed') : (roll < 0.04 ? 'cancelled' : 'confirmed')
      const paidWith: Booking['paidWith'] = c.entry === 'work' ? 'credits' : r() < 0.7 ? 'upi' : 'card'
      bookings.push({
        id: `b${bid++}`, clientId: c.id, therapistId: tId, start: iso(start), durationMin: 50,
        mode: modes[Math.floor(r() * modes.length)], kind: 'session',
        price: paidWith === 'credits' ? 0 : t.price, paidWith, status,
        createdAt: iso(addDays(start, -3)),
        cancelledBy: status === 'cancelled' ? (r() < 0.75 ? 'client' : 'therapist') : undefined,
        cancelReason: status === 'cancelled' ? 'Schedule clash' : undefined,
        rating: status === 'completed' && r() < 0.4 ? (r() < 0.85 ? 5 : 4) : undefined,
      })
    }
  }

  // Guaranteed sessions today for t3 (Sana) so the therapist app demo always has a schedule.
  const todaySlots: [string, string, SessionMode][] = [['c7', '10:00', 'video'], ['c14', '13:00', 'audio'], ['c3', '18:00', 'video'], ['c24', '20:30', 'chat']]
  todaySlots.forEach(([cid, hhmm, mode]) => {
    const start = atTime(today, hhmm)
    const done = start.getTime() < nowD.getTime() - 50 * 60000
    // remove any other t3 booking for this client today
    for (let i = bookings.length - 1; i >= 0; i--) {
      const b = bookings[i]
      if (b.clientId === cid && startOfDay(b.start).getTime() === today.getTime()) bookings.splice(i, 1)
    }
    bookings.push({
      id: `b${bid++}`, clientId: cid, therapistId: 't3', start: iso(start), durationMin: 50, mode, kind: 'session',
      price: 1600, paidWith: 'upi', status: done ? 'completed' : 'confirmed', createdAt: iso(addDays(today, -4)),
    })
  })

  bookings.sort((a, b) => a.start.localeCompare(b.start))

  // ---------- notes for completed sessions (latest few per client signed, some unsigned) ----------
  const notes: Note[] = []
  const completed = bookings.filter((b) => b.status === 'completed')
  completed.forEach((b, i) => {
    const c = clients.find((x) => x.id === b.clientId)!
    const recent = new Date(b.start).getTime() > nowD.getTime() - 3 * 86400000
    notes.push({
      id: `n${i + 1}`, bookingId: b.id, clientId: b.clientId, therapistId: b.therapistId,
      subjective: `${c.name.split(' ')[0]} reports ${c.concerns[0].replace('-', ' ')} has been ${r() < 0.5 ? 'slightly better' : 'about the same'} this week.`,
      objective: 'Engaged, good eye contact, affect congruent. No risk indicators observed.',
      assessment: 'Progressing toward goals. Using coping strategies between sessions.',
      plan: 'Continue weekly sessions. Practise thought record twice before next session.',
      aiDrafted: r() < 0.6, aiConsent: true,
      signedAt: recent && r() < 0.6 ? undefined : b.start,
      sharedSummary: 'We talked about what made this week hard and practised a grounding exercise. Try the thought record twice before we meet again.',
      updatedAt: b.start,
    })
  })

  // ---------- messages ----------
  const messages: Message[] = []
  const thread = (cid: string, tid: string, lines: [Message['from'], string, number][]) => {
    lines.forEach(([from, text, minsAgo], i) => {
      messages.push({
        id: `m${messages.length + 1}`, clientId: cid, therapistId: tid, from, text,
        at: new Date(nowD.getTime() - minsAgo * 60000).toISOString(),
        readByClient: from !== 'therapist' || i < lines.length - 1,
        readByTherapist: from !== 'client' || minsAgo > 300,
      })
    })
  }
  thread('c3', 't3', [
    ['client', 'Hi Sana, my parents found out before I could tell them. Can we talk about it on Thursday?', 1500],
    ['therapist', 'I\u2019m really glad you reached out. Yes, let\u2019s make that our focus. Are you safe at home right now?', 1440],
    ['client', 'Yes, it\u2019s tense but I\u2019m okay. Staying at a friend\u2019s place tonight.', 1430],
    ['client', 'Is it okay if I bring my partner to one session sometime?', 45],
  ])
  thread('c7', 't3', [
    ['therapist', 'Here\u2019s the worksheet we discussed. No pressure to finish it all.', 2900],
    ['client', 'Thanks! Did the first two parts.', 600],
  ])
  thread('c14', 't3', [
    ['client', 'Can we move tomorrow\u2019s session to the evening?', 200],
  ])
  thread('c1', 't2', [['therapist', 'Good luck with the mid-sems. Remember the 3-breath reset.', 3000], ['client', 'Thank you!! It helped', 2800]])

  // ---------- homework ----------
  const homework: Homework[] = [
    { id: 'h1', clientId: 'c3', therapistId: 't3', title: 'Write the letter you won\u2019t send', detail: 'Write to your parents about what you wish they understood. You don\u2019t have to send it.', createdAt: iso(addDays(today, -6)), due: iso(addDays(today, 1)) },
    { id: 'h2', clientId: 'c7', therapistId: 't3', title: 'Thought record x2', detail: 'Use the worksheet to catch one anxious thought on two different days.', createdAt: iso(addDays(today, -7)), doneAt: iso(addDays(today, -2)), reflection: 'Noticed I catastrophise at night.' },
  ]

  // ---------- assessments (PHQ-9 trend for a few clients) ----------
  const assessments: Assessment[] = []
  ;[['c3', [14, 13, 11, 10, 9]], ['c7', [11, 10, 9, 7, 6]], ['c2', [12, 12, 10, 9, 8]]].forEach(([cid, scores]) => {
    ;(scores as number[]).forEach((s, i) => {
      assessments.push({
        id: `a${assessments.length + 1}`, clientId: cid as string, kind: 'PHQ-9', answers: [], score: s,
        at: iso(addDays(today, -28 + i * 7)), shared: true,
      })
    })
  })

  const moods: Mood[] = []
  const journal: DB['journal'] = []

  // ---------- crises ----------
  const crises: CrisisFlag[] = [
    {
      id: 'cr1', clientId: 'c3', therapistId: 't3', source: 'message', excerpt: 'My parents found out before I could tell them\u2026',
      at: iso(new Date(nowD.getTime() - 1500 * 60000)), status: 'resolved', assignee: 'Dr. Aparna (on-duty)',
      log: [
        { at: iso(new Date(nowD.getTime() - 1498 * 60000)), by: 'System', text: 'Flagged: family conflict + housing risk keywords' },
        { at: iso(new Date(nowD.getTime() - 1490 * 60000)), by: 'Dr. Aparna (on-duty)', text: 'Called client. Safe, staying with a friend. Therapist informed.' },
        { at: iso(new Date(nowD.getTime() - 1400 * 60000)), by: 'Dr. Aparna (on-duty)', text: 'Resolved. Follow-up in Thursday session.' },
      ],
    },
    {
      id: 'cr2', clientId: 'c12', therapistId: THERAPISTS[0].id, source: 'assessment', excerpt: 'PHQ-9 item 9 answered "More than half the days"',
      at: iso(new Date(nowD.getTime() - 38 * 60000)), status: 'open',
      log: [{ at: iso(new Date(nowD.getTime() - 38 * 60000)), by: 'System', text: 'Auto-flag from PHQ-9 item 9 (thoughts of self-harm)' }],
    },
  ]

  // ---------- applications ----------
  const app = (id: string, name: string, title: string, qualification: string, registration: string, yearsExp: number, city: string, languages: Language[], specialties: Concern[], daysAgo: number, status: Application['status'], checks: Partial<Application['checks']>): Application => ({
    id, name, email: `${name.split(' ')[0].toLowerCase()}@example.in`, phone: '+91 98xxx xxx21', title, qualification, registration, yearsExp, city, languages, specialties,
    submittedAt: iso(addDays(nowD, -daysAgo)), status,
    checks: { registry: null, degree: null, identity: null, reference: null, interview: null, ...checks },
  })
  const applications: Application[] = [
    app('ap1', 'Dr. Nandini Rao', 'Clinical Psychologist', 'M.Phil Clinical Psychology, NIMHANS', 'RCI A-52210 (sample)', 7, 'Bengaluru', ['English', 'Kannada', 'Telugu'], ['anxiety', 'trauma'], 1, 'pending', { identity: true }),
    app('ap2', 'Imran Shaikh', 'Counselling Psychologist', 'M.A. Counselling Psychology, TISS', 'RCI CRR-40112 (sample)', 3, 'Mumbai', ['English', 'Hindi'], ['academics', 'stress'], 2, 'pending', { identity: true, degree: true }),
    app('ap3', 'Ritu Agarwal', 'Child & Adolescent Counsellor', 'M.Sc Child Development, Lady Irwin College', 'RCI CRR-39877 (sample)', 5, 'Jaipur', ['English', 'Hindi'], ['child-behaviour', 'parenting'], 4, 'needs-info', { identity: true, degree: true, registry: false }),
    app('ap4', 'Alex D\u2019Souza', 'Counselling Psychologist', 'M.Sc Psychology, St. Xavier\u2019s', 'RCI CRR-41205 (sample)', 4, 'Goa', ['English'], ['identity', 'relationships'], 0, 'pending', {}),
    app('ap5', 'Dr. Suresh Menon', 'Psychiatrist', 'MD Psychiatry, JIPMER', 'NMC 74-1190 (sample)', 12, 'Puducherry', ['English', 'Tamil', 'Malayalam'], ['low-mood', 'sleep'], 9, 'approved', { identity: true, degree: true, registry: true, reference: true, interview: true }),
    app('ap6', 'Kriti Bansal', 'Counsellor', 'B.A. Psychology', '\u2014', 1, 'Indore', ['English', 'Hindi'], ['stress'], 6, 'rejected', { identity: true, degree: false, registry: false }),
  ]
  applications[5].reviewerNote = 'Does not meet minimum qualification (Master\u2019s + RCI registration).'

  // ---------- employers ----------
  const employers: Employer[] = [
    { id: 'e1', name: 'Northwind Fintech', industry: 'Financial services', seats: 1200, creditsTotal: 3600, creditsUsed: 1412, activeEmployees: 214, renewal: iso(addDays(today, 110)), contact: 'hr@northwind.example', plan: 'Enterprise' },
    { id: 'e2', name: 'Lumen Retail', industry: 'Retail', seats: 650, creditsTotal: 1300, creditsUsed: 902, activeEmployees: 96, renewal: iso(addDays(today, 32)), contact: 'people@lumen.example', plan: 'Growth' },
    { id: 'e3', name: 'Kestrel Labs', industry: 'SaaS', seats: 180, creditsTotal: 540, creditsUsed: 121, activeEmployees: 31, renewal: iso(addDays(today, 210)), contact: 'ops@kestrel.example', plan: 'Growth' },
    { id: 'e4', name: 'Ganga Logistics', industry: 'Logistics', seats: 2400, creditsTotal: 2400, creditsUsed: 2210, activeEmployees: 188, renewal: iso(addDays(today, 12)), contact: 'wellbeing@ganga.example', plan: 'Starter' },
  ]

  // ---------- refunds ----------
  const pastPaid = bookings.filter((b) => b.status !== 'confirmed' && b.paidWith !== 'credits').slice(-30)
  const refunds: Refund[] = [
    { id: 'r1', bookingId: pastPaid[3].id, clientId: pastPaid[3].clientId, therapistId: pastPaid[3].therapistId, amount: pastPaid[3].price, reason: 'Therapist joined 20 minutes late', status: 'open', at: iso(addDays(nowD, -1)) },
    { id: 'r2', bookingId: pastPaid[8].id, clientId: pastPaid[8].clientId, therapistId: pastPaid[8].therapistId, amount: pastPaid[8].price, reason: 'Video dropped repeatedly, session cut short', status: 'open', at: iso(addDays(nowD, -2)) },
    { id: 'r3', bookingId: pastPaid[12].id, clientId: pastPaid[12].clientId, therapistId: pastPaid[12].therapistId, amount: pastPaid[12].price, reason: 'Cancelled within 12 hours due to a family emergency', status: 'open', at: iso(addDays(nowD, -3)) },
    { id: 'r4', bookingId: pastPaid[16].id, clientId: pastPaid[16].clientId, therapistId: pastPaid[16].therapistId, amount: pastPaid[16].price, reason: 'Charged twice', status: 'approved', at: iso(addDays(nowD, -9)), resolvedAt: iso(addDays(nowD, -8)) },
  ]

  // ---------- payouts (fortnightly, 75% to therapist) ----------
  const payouts: Payout[] = []
  THERAPISTS.forEach((t) => {
    for (let k = 4; k >= 1; k--) {
      const end = addDays(today, -14 * (k - 1) - 1)
      const start = addDays(end, -13)
      const sessions = bookings.filter((b) => b.therapistId === t.id && b.status === 'completed' && new Date(b.start) >= start && new Date(b.start) <= end).length
      const gross = sessions * t.price
      payouts.push({
        id: `p_${t.id}_${k}`, therapistId: t.id, amount: Math.round(gross * 0.75), periodStart: iso(start), periodEnd: iso(end),
        status: k === 1 ? 'scheduled' : 'paid', paidAt: k === 1 ? undefined : iso(addDays(end, 3)),
      })
    }
  })

  const notifications: Notification[] = [
    { id: 'no1', audience: 'therapist', targetId: 't3', title: 'New message from Ishaan', body: 'Is it okay if I bring my partner to one session sometime?', at: iso(new Date(nowD.getTime() - 45 * 60000)), read: false, link: '/therapist/messages/c3' },
    { id: 'no2', audience: 'therapist', targetId: 't3', title: '2 notes awaiting signature', body: 'Sign notes within 48 hours of a session.', at: iso(new Date(nowD.getTime() - 120 * 60000)), read: false, link: '/therapist/notes' },
    { id: 'no3', audience: 'admin', targetId: 'admin', title: 'Crisis flag: PHQ-9 item 9', body: 'Farhan Ali \u00B7 needs on-duty contact within 5 minutes', at: iso(new Date(nowD.getTime() - 38 * 60000)), read: false, link: '/admin/crisis' },
    { id: 'no4', audience: 'admin', targetId: 'admin', title: 'New therapist application', body: 'Alex D\u2019Souza \u00B7 Counselling Psychologist', at: iso(new Date(nowD.getTime() - 300 * 60000)), read: false, link: '/admin/verification' },
  ]

  const therapistStatus: DB['therapistStatus'] = Object.fromEntries(THERAPISTS.map((t) => [t.id, 'active' as const]))

  return {
    version: 2,
    seededAt: iso(nowD),
    meId: 'me',
    activeTherapistId: 't3',
    clients: [me, ...clients],
    bookings, messages, notes, homework, assessments, moods, journal, crises, notifications, applications,
    employers, refunds, availability, payouts, audit: [], therapistStatus,
  }
}
