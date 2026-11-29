import { useSyncExternalStore } from 'react'
import { seed } from './seed'
import type { DB, ID } from './types'

/**
 * Mock backend. One JSON document in localStorage, shared by all four apps.
 * - Same tab: subscribers are notified on every update.
 * - Other tabs / iframes: the `storage` event keeps them in sync live, so a booking
 *   made in the customer app appears in the therapist app and admin portal instantly.
 */

const KEY = 'kindred.db.v2'
const VERSION = 2

let state: DB = load()
const listeners = new Set<() => void>()

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DB
      if (parsed.version === VERSION) return parsed
    }
  } catch {
    /* fall through to seed */
  }
  const fresh = seed()
  persist(fresh)
  return fresh
}

function persist(db: DB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {
    /* storage full or blocked: keep in memory */
  }
}

function emit() {
  listeners.forEach((l) => l())
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY || !e.newValue) return
    try {
      state = JSON.parse(e.newValue)
      emit()
    } catch {
      /* ignore */
    }
  })
}

export function getDb() {
  return state
}

/** Mutate a draft copy; the result is saved and broadcast. */
export function update(fn: (draft: DB) => void) {
  const draft = structuredClone(state)
  fn(draft)
  state = draft
  persist(state)
  emit()
}

export function resetDb() {
  state = seed()
  persist(state)
  emit()
}

export function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** React hook: returns the whole DB (stable reference until the next update). Derive with useMemo. */
export function useDb() {
  return useSyncExternalStore(subscribe, getDb, getDb)
}

let counter = 0
export function uid(prefix: string): ID {
  counter = (counter + 1) % 1000
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 5)}`
}

export const now = () => new Date().toISOString()

/** Simulated network latency so loading states are real and visible. */
export function delay(ms = 600) {
  return new Promise<void>((r) => setTimeout(r, ms))
}
