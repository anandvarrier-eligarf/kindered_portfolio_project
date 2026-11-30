import { createContext, useContext } from 'react'
import { DEFAULT_THEME, type ThemeId } from './themes'

export interface ThemeCtx {
  theme: ThemeId
  setTheme: (id: ThemeId) => void
  /** The floating "Look" switcher is visible (exploration mode). */
  switcherOn: boolean
  setSwitcherOn: (on: boolean) => void
}

const noop = () => {}
export const ThemeContext = createContext<ThemeCtx>({ theme: DEFAULT_THEME, setTheme: noop, switcherOn: true, setSwitcherOn: noop })

export function useTheme() {
  return useContext(ThemeContext)
}
