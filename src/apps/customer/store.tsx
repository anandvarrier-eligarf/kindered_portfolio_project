import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Concern, EntryPoint, Language, SessionMode } from '../../data/types'

export interface Booking {
  id: string
  therapistId: string
  day: string
  time: string
  mode: SessionMode
  price: number
  paidWith: 'card' | 'upi' | 'credits'
  status: 'upcoming' | 'completed'
}

export interface Profile {
  name: string
  pronouns: string
  entry: EntryPoint
  childName?: string
  childAge?: number
  consentGiven: boolean
  languages: Language[]
  concerns: Concern[]
  wantsAffirming: boolean
  discreet: boolean
  onboarded: boolean
}

export interface Mood { date: string; value: number }

interface State {
  profile: Profile
  bookings: Booking[]
  moods: Mood[]
  credits: number
}

const initial: State = {
  profile: {
    name: '', pronouns: '', entry: 'direct', consentGiven: false, languages: ['English'],
    concerns: [], wantsAffirming: false, discreet: false, onboarded: false,
  },
  bookings: [
    { id: 'b0', therapistId: 't2', day: 'Last Tue', time: '7:00 PM', mode: 'video', price: 1200, paidWith: 'upi', status: 'completed' },
  ],
  moods: [
    { date: 'Mon', value: 2 }, { date: 'Tue', value: 3 }, { date: 'Wed', value: 2 },
    { date: 'Thu', value: 3 }, { date: 'Fri', value: 4 }, { date: 'Sat', value: 3 },
  ],
  credits: 6,
}

const KEY = 'kindred.customer.v1'

interface Ctx extends State {
  updateProfile: (p: Partial<Profile>) => void
  addBooking: (b: Booking) => void
  logMood: (v: number) => void
  reset: () => void
}

const StoreCtx = createContext<Ctx | null>(null)

export function CustomerStore({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(() => {
    try {
      const raw = localStorage.getItem(KEY)
      return raw ? { ...initial, ...JSON.parse(raw) } : initial
    } catch {
      return initial
    }
  })

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state))
  }, [state])

  const value: Ctx = {
    ...state,
    updateProfile: (p) => setState((s) => ({ ...s, profile: { ...s.profile, ...p } })),
    addBooking: (b) =>
      setState((s) => ({
        ...s,
        bookings: [b, ...s.bookings],
        credits: b.paidWith === 'credits' ? s.credits - 1 : s.credits,
      })),
    logMood: (v) => setState((s) => ({ ...s, moods: [...s.moods.slice(-6), { date: 'Today', value: v }] })),
    reset: () => setState(initial),
  }

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const c = useContext(StoreCtx)
  if (!c) throw new Error('useStore must be used inside CustomerStore')
  return c
}
