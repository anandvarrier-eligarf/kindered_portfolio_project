import clsx from 'clsx'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, CalendarDays, ClipboardCheck, ClipboardList, House, LifeBuoy, MessageCircle, NotebookPen, Search, User } from 'lucide-react'
import { BRAND } from '../../brand'
import { QuickExit } from '../../components/Safety'
import { CallbackStatus } from './CrisisSheet'
import { activeCallback, unreadMessages } from './model'
import { NotificationBell } from './Notifications'
import { useStore } from './store'

const TABS = [
  { to: '/app', label: 'Home', long: 'Home', icon: House, end: true },
  { to: '/app/matches', label: 'Find', long: 'Find a therapist', icon: Search },
  { to: '/app/sessions', label: 'Sessions', long: 'Sessions', icon: CalendarDays },
  { to: '/app/messages', label: 'Messages', long: 'Messages', icon: MessageCircle, badge: 'messages' as const },
  { to: '/app/profile', label: 'Me', long: 'Profile', icon: User },
]

const SPACE = [
  { to: '/app/checkins', label: 'Check-ins', icon: ClipboardCheck },
  { to: '/app/journal', label: 'Mood & journal', icon: NotebookPen },
  { to: '/app/safety-plan', label: 'Safety plan', icon: ClipboardList },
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

function Badge({ n }: { n: number }) {
  if (!n) return null
  return <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-clay-500 px-1 text-[10px] font-bold text-white">{n > 9 ? '9+' : n}</span>
}

/** Shell for signed-in screens: bottom tabs on mobile, sidebar plus top bar on desktop. */
export function CustomerLayout() {
  const { me, db, openCrisis } = useStore()
  const loc = useLocation()
  const unread = unreadMessages(db)
  const callback = activeCallback(db)
  const focused = /^\/app\/(messages\/[^/]+|checkins\/new)/.test(loc.pathname)

  return (
    <div className="min-h-dvh bg-canvas lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-sand-200 bg-sand-50 px-5 py-6 lg:flex">
        <Link to="/app" aria-label="Home"><Logo discreet={me.discreet} /></Link>
        <nav className="mt-10 space-y-1" aria-label="Main">
          {TABS.map(({ to, long, icon: Icon, end, badge }) => (
            <NavLink
              key={to} to={to} end={end}
              className={({ isActive }) => clsx(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors',
                isActive ? 'bg-surface text-ink-900 shadow-soft' : 'text-ink-500 hover:bg-sand-100 hover:text-ink-900',
              )}
            >
              <Icon size={18} /> <span className="flex-1">{long}</span> {badge && <Badge n={unread} />}
            </NavLink>
          ))}
        </nav>
        <p className="mb-2 mt-8 px-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Your space</p>
        <nav className="space-y-1" aria-label="Your space">
          {SPACE.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to} to={to}
              className={({ isActive }) => clsx(
                'flex items-center gap-3 rounded-xl px-3 py-2 text-[15px] font-medium transition-colors',
                isActive ? 'bg-surface text-ink-900 shadow-soft' : 'text-ink-500 hover:bg-sand-100 hover:text-ink-900',
              )}
            >
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
          <button onClick={openCrisis} className="flex w-full items-center gap-3 rounded-xl bg-clay-50 px-3 py-3 text-left text-sm text-clay-700 hover:bg-clay-100">
            <LifeBuoy size={18} /> <span><b className="block">Need help now?</b>Free 24/7 support</span>
          </button>
          <QuickExit />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-sand-200/70 bg-canvas/90 px-4 py-2.5 backdrop-blur lg:hidden">
          <Link to="/app" aria-label="Home"><Logo discreet={me.discreet} /></Link>
          <div className="flex items-center gap-1.5">
            <NotificationBell />
            <button onClick={openCrisis} aria-label="Get help now" className="grid h-9 w-9 place-items-center rounded-full bg-clay-50 text-clay-700">
              <LifeBuoy size={17} />
            </button>
            <QuickExit compact />
          </div>
        </header>

        {/* Desktop top bar */}
        <header className="sticky top-0 z-30 hidden h-16 items-center justify-end gap-3 border-b border-sand-200/60 bg-canvas/90 px-10 backdrop-blur lg:flex">
          <NotificationBell />
          <Link to="/app/profile" aria-label="Profile" className="grid h-9 w-9 place-items-center rounded-full bg-sage-100 font-serif text-sage-700 hover:ring-2 hover:ring-sage-200">
            {(me.name || '?').slice(0, 1)}
          </Link>
        </header>

        <main className={clsx('mx-auto w-full max-w-5xl flex-1 px-4 pt-5 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8', focused ? 'pb-4' : 'pb-28')}>
          {callback && (
            <button onClick={openCrisis} className="mb-5 block w-full text-left" aria-label="Open callback status">
              <CallbackStatus c={callback} compact />
            </button>
          )}
          <motion.div
            key={loc.pathname}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>

        {/* Mobile tabs */}
        {!focused && (
          <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-sand-200 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
            <div className="mx-auto flex max-w-md justify-around">
              {TABS.map(({ to, label, icon: Icon, end, badge }) => (
                <NavLink
                  key={to} to={to} end={end}
                  className={({ isActive }) => clsx(
                    'relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold',
                    isActive ? 'text-sage-700' : 'text-ink-500',
                  )}
                >
                  <span className="relative">
                    <Icon size={22} />
                    {badge && unread > 0 && <span className="absolute -right-2 -top-1"><Badge n={unread} /></span>}
                  </span>
                  {label}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </div>
    </div>
  )
}

/** Shell for onboarding: focused, no navigation, still has safety controls. */
export function OnboardingLayout() {
  const { me, openCrisis } = useStore()
  const loc = useLocation()
  return (
    <div className="min-h-dvh bg-canvas">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
        <Logo discreet={me?.discreet} />
        <div className="flex items-center gap-2">
          <button onClick={openCrisis} className="rounded-full px-3 py-1.5 text-xs font-semibold text-clay-700 hover:bg-clay-50">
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
          <Outlet />
        </motion.div>
      </main>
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

/** Back link used at the top of detail screens. */
export function BackLink({ to, label = 'Back' }: { to?: string; label?: string }) {
  const nav = useNavigate()
  const cls = 'mb-4 inline-flex items-center gap-1 rounded-full text-sm font-semibold text-ink-500 hover:text-ink-900'
  if (to) return <Link to={to} className={cls}><ArrowLeft size={16} /> {label}</Link>
  return <button onClick={() => (window.history.length > 1 ? nav(-1) : nav('/app'))} className={cls}><ArrowLeft size={16} /> {label}</button>
}
