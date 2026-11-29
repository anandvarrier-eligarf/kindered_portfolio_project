import { createContext, useContext } from 'react'

export interface AdminCtx {
  sound: boolean
  setSound: (v: boolean) => void
  /** Crisis flags that arrived while the portal was open (for the gentle pulse). */
  fresh: Set<string>
  openPalette: (q?: string) => void
}

export const Ctx = createContext<AdminCtx>({ sound: false, setSound: () => {}, fresh: new Set(), openPalette: () => {} })
export const useAdmin = () => useContext(Ctx)
