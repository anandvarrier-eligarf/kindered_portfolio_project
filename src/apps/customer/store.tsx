import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ON_DUTY } from '../../backend/actions'
import { useDb, update } from '../../backend/db'
import type { DB } from '../../backend/types'
import { BRAND } from '../../brand'
import { ToastProvider } from '../../components/Toast'
import { CrisisSheet } from './CrisisSheet'
import { getMe, type Me } from './model'

/**
 * The customer app has no local data store any more: everything lives in the shared backend.
 * This provider only holds UI-level state that several screens need: the crisis sheet,
 * bookings that are waiting out their 5-second "Undo" window, and the discreet-mode title.
 */
interface Ctx {
  openCrisis: () => void
  pendingCancels: string[]
  setPendingCancel: (id: string, on: boolean) => void
}
const StoreCtx = createContext<Ctx | null>(null)

const CALLBACK_PICKUP_MS = 12000

export function CustomerStore({ children }: { children: ReactNode }) {
  const db = useDb()
  const me = getMe(db)
  const [crisis, setCrisis] = useState(false)
  const [pendingCancels, setPending] = useState<string[]>([])

  // Discreet mode: neutral tab title on shared devices.
  useEffect(() => {
    const prev = document.title
    document.title = me?.discreet ? 'Daily Notes' : `${BRAND.name} \u00B7 ${BRAND.tagline}`
    return () => { document.title = prev }
  }, [me?.discreet])

  // Simulated on-duty desk: if nobody in the admin portal has picked up a callback request
  // after a few seconds, the on-duty counsellor accepts it (status -> in-progress).
  const openCallback = db.crises.find((c) => c.clientId === db.meId && c.source === 'callback' && c.status === 'open')
  useEffect(() => {
    if (!openCallback) return
    const wait = Math.max(0, CALLBACK_PICKUP_MS - (Date.now() - new Date(openCallback.at).getTime()))
    const t = setTimeout(() => {
      update((d) => {
        const c = d.crises.find((x) => x.id === openCallback.id)
        if (!c || c.status !== 'open') return
        c.status = 'in-progress'
        c.assignee = ON_DUTY
        c.log.push({ at: new Date().toISOString(), by: ON_DUTY, text: 'Picked up callback request. Calling client now.' })
      })
    }, wait)
    return () => clearTimeout(t)
  }, [openCallback])

  const openCrisis = useCallback(() => setCrisis(true), [])
  const setPendingCancel = useCallback((id: string, on: boolean) => {
    setPending((l) => (on ? [...l.filter((x) => x !== id), id] : l.filter((x) => x !== id)))
  }, [])
  const value = useMemo(() => ({ openCrisis, pendingCancels, setPendingCancel }), [openCrisis, pendingCancels, setPendingCancel])

  return (
    <ToastProvider offsetClass="bottom-[76px] lg:bottom-6">
      <StoreCtx.Provider value={value}>
        {children}
        <CrisisSheet open={crisis} onClose={() => setCrisis(false)} />
      </StoreCtx.Provider>
    </ToastProvider>
  )
}

/** Live DB, the signed-in client, and shared UI actions. */
export function useStore(): Ctx & { db: DB; me: Me } {
  const c = useContext(StoreCtx)
  const db = useDb()
  if (!c) throw new Error('useStore must be used inside CustomerStore')
  return { ...c, db, me: getMe(db) }
}
