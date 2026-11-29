import clsx from 'clsx'
import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import { CalendarDays, Home, LifeBuoy, Search, User, NotebookPen } from 'lucide-react'
import { BRAND } from '../../brand'
import { CrisisSheet, QuickExit } from '../../components/Safety'
import { useStore } from './store'

const TABS = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/matches', label: 'Find', icon: Search },
  { to: '/app/sessions', label: 'Sessions', icon: CalendarDays },
  { to: '/app/profile', label: 'Me', icon: User },
]

export function Logo({ discreet }: { discreet?: boolean }) {
  if (discreet) {
    return (
      <span className="inline-flex items-center gap-2 font-semibold text-ink-900">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-sand-200 text-ink-700"><NotebookPen size={16} /></span>
        Daily Notes
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-2 font-serif text-xl text-ink-900">
      <span className="relative grid h-8 w-8 place-items-center">
        <span className="absolute inset-0 rounded-full bg-sage-200" />
        <span className="absolute inset-1.5 rounded-full bg-sage-500" />
        <span className="absolute inset-3 rounded-full bg-canvas" />
      </span>
      {BRAND.name}
    </span>
  )
}

/** Shell for signed-in screens: bottom tabs on mobile, sidebar on desktop. */
export function CustomerLayout() {
  const { profile } = useStore()
  const [crisis, setCrisis] = useState(false)
  const loc = useLocation()

  return (
    <div className="min-h-dvh bg-canvas lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-sand-200 bg-sand-50 px-5 py-6 lg:flex">
        <Logo discreet={profile.discreet} />
        <nav className="mt-10 space-y-1">
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to} to={to} end={end}
              className={({ isActive }) => clsx(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors',
                isActive ? 'bg-surface text-ink-900 shadow-soft' : 'text-ink-500 hover:bg-sand-100 hover:text-ink-900',
              )}
            >
              <Icon size={18} /> {label === 'Me' ? 'Profile' : label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          <button onClick={() => setCrisis(true)} className="flex w-full items-center gap-3 rounded-xl bg-clay-50 px-3 py-3 text-left text-sm text-clay-700">
            <LifeBuoy size={18} /> <span><b className="block">Need help now?</b>Free 24/7 support</span>
          </button>
          <QuickExit />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-sand-200/70 bg-canvas/85 px-4 py-3 backdrop-blur lg:hidden">
          <Logo discreet={profile.discreet} />
          <div className="flex items-center gap-2">
            <button onClick={() => setCrisis(true)} aria-label="Get help now" className="grid h-8 w-8 place-items-center rounded-full bg-clay-50 text-clay-700">
              <LifeBuoy size={16} />
            </button>
            <QuickExit compact />
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
          <motion.div
            key={loc.pathname}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet context={{ openCrisis: () => setCrisis(true) }} />
          </motion.div>
        </main>

        {/* Mobile tabs */}
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-sand-200 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-md justify-around">
            {TABS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to} to={to} end={end}
                className={({ isActive }) => clsx(
                  'flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold',
                  isActive ? 'text-sage-700' : 'text-ink-300',
                )}
              >
                <Icon size={22} /> {label}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>

      <CrisisSheet open={crisis} onClose={() => setCrisis(false)} />
    </div>
  )
}

/** Shell for onboarding: focused, no navigation, still has safety controls. */
export function OnboardingLayout() {
  const { profile } = useStore()
  const [crisis, setCrisis] = useState(false)
  const loc = useLocation()
  return (
    <div className="min-h-dvh bg-canvas">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
        <Logo discreet={profile.discreet} />
        <div className="flex items-center gap-2">
          <button onClick={() => setCrisis(true)} className="rounded-full px-3 py-1.5 text-xs font-semibold text-clay-700 hover:bg-clay-50">
            Need help now?
          </button>
          <QuickExit compact />
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-16 pt-4 sm:pt-10">
        <motion.div
          key={loc.pathname}
          initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
        >
          <Outlet context={{ openCrisis: () => setCrisis(true) }} />
        </motion.div>
      </main>
      <CrisisSheet open={crisis} onClose={() => setCrisis(false)} />
    </div>
  )
}

export function Progress({ step, total }: { step: number; total: number }) {
  return (
    <div className="mb-8 flex gap-1.5" aria-label={`Step ${step} of ${total}`}>
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-sand-200">
          <motion.span
            className="block h-full rounded-full bg-sage-500"
            initial={{ width: i < step - 1 ? '100%' : 0 }}
            animate={{ width: i < step ? '100%' : 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          />
        </span>
      ))}
    </div>
  )
}
