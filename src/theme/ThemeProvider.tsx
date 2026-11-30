import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { ThemeContext } from './context'
import { LookSwitcher } from './LookSwitcher'
import { DEFAULT_THEME, SWITCHER_KEY, THEME_KEY, isThemeId, loadThemeFonts, themeMeta, type ThemeId } from './themes'

function read<T>(key: string, fallback: T, parse: (v: string) => T | null): T {
  try {
    const v = localStorage.getItem(key)
    return v == null ? fallback : parse(v) ?? fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* storage blocked: theme stays in memory */ }
}

/** `?theme=` overrides the stored theme (and is persisted) so screenshots and links can force a look. */
function themeFromUrl(search: string): ThemeId | null {
  const v = new URLSearchParams(search).get('theme')
  return isThemeId(v) ? v : null
}

let originalChrome: string | null = null

function apply(id: ThemeId) {
  const root = document.documentElement
  root.dataset.theme = id
  const meta = themeMeta(id)
  root.style.colorScheme = meta.dark ? 'dark' : ''
  loadThemeFonts(id)
  // Browser UI colour follows the canvas. The original value from index.html is restored for Sage.
  const tag = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (tag) {
    if (originalChrome == null) originalChrome = tag.content
    tag.content = id === DEFAULT_THEME ? originalChrome : meta.chrome
  }
}

function initialTheme(): ThemeId {
  const fromUrl = typeof window !== 'undefined' ? themeFromUrl(window.location.search) : null
  if (fromUrl) { write(THEME_KEY, fromUrl); return fromUrl }
  return read<ThemeId>(THEME_KEY, DEFAULT_THEME, (v) => (isThemeId(v) ? v : null))
}

/** Mounted once (in App.tsx). Applies `data-theme` on <html>, persists it and keeps tabs and iframes in sync. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    const t = initialTheme()
    if (typeof document !== 'undefined') apply(t) // before first paint: no flash of the wrong look
    return t
  })
  const [switcherOn, setSwitcherState] = useState(() => read(SWITCHER_KEY, true, (v) => v !== 'off'))
  const loc = useLocation()

  useEffect(() => { apply(theme) }, [theme])

  // Client-side links such as /app?theme=dusk.
  useEffect(() => {
    const t = themeFromUrl(loc.search)
    if (t) { write(THEME_KEY, t); setThemeState(t) }
  }, [loc.search])

  // Other tabs and iframes.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY) setThemeState(isThemeId(e.newValue) ? e.newValue : DEFAULT_THEME)
      if (e.key === SWITCHER_KEY) setSwitcherState(e.newValue !== 'off')
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setTheme = useCallback((id: ThemeId) => { write(THEME_KEY, id); setThemeState(id) }, [])
  const setSwitcherOn = useCallback((on: boolean) => { write(SWITCHER_KEY, on ? 'on' : 'off'); setSwitcherState(on) }, [])
  const value = useMemo(() => ({ theme, setTheme, switcherOn, setSwitcherOn }), [theme, setTheme, switcherOn, setSwitcherOn])

  return (
    <ThemeContext.Provider value={value}>
      {children}
      <LookSwitcher />
    </ThemeContext.Provider>
  )
}
