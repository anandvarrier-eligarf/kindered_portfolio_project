import { useEffect, useRef } from 'react'
import { Navigate, Outlet, useNavigate, useSearchParams } from 'react-router-dom'
import type { EntryPoint } from '../../data/types'
import { Logo } from './Layout'
import { setupDemo } from './model'
import { CustomerStore, useStore } from './store'

/** Pressing Esc twice quickly leaves the customer app (safety feature). */
function useDoubleEscExit() {
  const last = useRef(0)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const t = Date.now()
      if (t - last.current < 600) window.location.replace('https://www.google.com/search?q=weather+today')
      last.current = t
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

export function CustomerRoot() {
  useDoubleEscExit()
  return (
    <CustomerStore>
      <Outlet />
    </CustomerStore>
  )
}

export function RequireOnboarded() {
  const { me } = useStore()
  return me?.onboarded ? <Outlet /> : <Navigate to="/app/welcome" replace />
}

const ENTRIES: EntryPoint[] = ['pride', 'family', 'campus', 'work', 'direct']

/** /app/demo?entry=pride|family|campus|work|direct : loads a believable profile, then opens Home. */
export function Demo() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const raw = params.get('entry') as EntryPoint | null
  const entry: EntryPoint = raw && ENTRIES.includes(raw) ? raw : 'pride'
  useEffect(() => {
    setupDemo(entry)
    const t = setTimeout(() => nav(params.get('to') || '/app', { replace: true }), 350)
    return () => clearTimeout(t)
  }, [entry, nav, params])
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas">
      <div className="flex flex-col items-center gap-4">
        <Logo />
        <p className="text-sm text-ink-500">Setting up a demo profile&hellip;</p>
      </div>
    </div>
  )
}
