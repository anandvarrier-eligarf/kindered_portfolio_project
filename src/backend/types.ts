import type { Concern, EntryPoint, Language, SessionMode } from '../data/types'

/** Shared mock-backend entities. All four apps read and write these. */

export type ID = string
export type ISO = string

export type BookingStatus = 'confirmed' | 'completed' | 'cancelled' | 'no-show'

export interface Booking {
  id: ID
  clientId: ID
  therapistId: ID
  start: ISO
  durationMin: number
  mode: SessionMode
  kind: 'session' | 'intro'
  price: number
  paidWith: 'upi' | 'card' | 'credits' | 'free'
  status: BookingStatus
  createdAt: ISO
  cancelledBy?: 'client' | 'therapist' | 'admin'
  cancelReason?: string
  rescheduledFrom?: ISO
  rating?: number
  feedback?: string
}

export interface Client {
  id: ID
  name: string
  pronouns: string
  entry: EntryPoint
  age: number
  city: string
  childName?: string
  childAge?: number
  consent: 'not-needed' | 'pending' | 'given' | 'verified'
  languages: Language[]
  concerns: Concern[]
  wantsAffirming: boolean
  discreet: boolean
  onboarded: boolean
  employerId?: ID
  credits: number
  createdAt: ISO
  risk: 'none' | 'low' | 'elevated' | 'high'
  intakeText?: string
}

export interface Message {
  id: ID
  clientId: ID
  therapistId: ID
  from: 'client' | 'therapist' | 'system'
  text: string
  at: ISO
  readByClient: boolean
  readByTherapist: boolean
}

export interface Note {
  id: ID
  bookingId: ID
  clientId: ID
  therapistId: ID
  subjective: string
  objective: string
  assessment: string
  plan: string
  aiDrafted: boolean
  aiConsent: boolean
  signedAt?: ISO
  /** Short, client-facing summary. Visible to the client (and parent, if a minor agrees). */
  sharedSummary?: string
  updatedAt: ISO
}

export interface Homework {
  id: ID
  clientId: ID
  therapistId: ID
  title: string
  detail: string
  due?: ISO
  doneAt?: ISO
  reflection?: string
  createdAt: ISO
}

export interface Assessment {
  id: ID
  clientId: ID
  kind: 'PHQ-9' | 'GAD-7'
  answers: number[]
  score: number
  at: ISO
  shared: boolean
}

export interface Mood { id: ID; clientId: ID; value: 1 | 2 | 3 | 4 | 5; note?: string; at: ISO }

export interface JournalEntry { id: ID; clientId: ID; prompt: string; text: string; at: ISO; shared: boolean }

export interface CrisisFlag {
  id: ID
  clientId: ID
  therapistId?: ID
  source: 'intake' | 'message' | 'assessment' | 'journal' | 'callback'
  excerpt: string
  at: ISO
  status: 'open' | 'in-progress' | 'resolved'
  assignee?: string
  log: { at: ISO; by: string; text: string }[]
}

export interface Notification {
  id: ID
  audience: 'client' | 'therapist' | 'admin'
  /** clientId, therapistId, or 'admin' */
  targetId: ID
  title: string
  body: string
  at: ISO
  read: boolean
  link?: string
}

export interface Application {
  id: ID
  name: string
  email: string
  phone: string
  title: string
  qualification: string
  registration: string
  yearsExp: number
  languages: Language[]
  specialties: Concern[]
  city: string
  submittedAt: ISO
  status: 'pending' | 'needs-info' | 'approved' | 'rejected'
  checks: { registry: boolean | null; degree: boolean | null; identity: boolean | null; reference: boolean | null; interview: boolean | null }
  reviewerNote?: string
}

export interface Employer {
  id: ID
  name: string
  industry: string
  seats: number
  creditsTotal: number
  creditsUsed: number
  activeEmployees: number
  renewal: ISO
  contact: string
  plan: 'Starter' | 'Growth' | 'Enterprise'
}

export interface Refund {
  id: ID
  bookingId: ID
  clientId: ID
  therapistId: ID
  amount: number
  reason: string
  status: 'open' | 'approved' | 'denied'
  at: ISO
  resolvedAt?: ISO
}

export interface Availability {
  therapistId: ID
  /** 0 = Sunday ... 6 = Saturday -> list of 'HH:MM' start times */
  weekly: Record<number, string[]>
  blockedDates: string[]
  acceptingNew: boolean
}

export interface Payout {
  id: ID
  therapistId: ID
  amount: number
  periodStart: ISO
  periodEnd: ISO
  status: 'scheduled' | 'paid'
  paidAt?: ISO
}

export interface AuditEvent { id: ID; at: ISO; actor: string; action: string; target?: string }

export interface DB {
  version: number
  seededAt: ISO
  /** The demo customer account used by the customer app. */
  meId: ID
  /** Therapist the therapist app is signed in as. */
  activeTherapistId: ID
  clients: Client[]
  bookings: Booking[]
  messages: Message[]
  notes: Note[]
  homework: Homework[]
  assessments: Assessment[]
  moods: Mood[]
  journal: JournalEntry[]
  crises: CrisisFlag[]
  notifications: Notification[]
  applications: Application[]
  employers: Employer[]
  refunds: Refund[]
  availability: Availability[]
  payouts: Payout[]
  audit: AuditEvent[]
  therapistStatus: Record<ID, 'active' | 'paused' | 'suspended'>
}
