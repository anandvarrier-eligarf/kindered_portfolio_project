import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  Bell, CalendarClock, CalendarDays, Check, ChevronDown, Ellipsis, IndianRupee, LogOut, MessageSquare, NotebookPen,
  PanelLeftClose, PanelLeftOpen, Pause, Search, Settings, Sun, Users,
} from 'lucide-react'
import { useDb } from '../../backend/db'
import { markNotificationsRead, notificationsFor } from '../../backend/actions'
import { fmtAgo } from '../../backend/time'
import { THERAPISTS } from '../../data/therapists'
import { Avatar, cn } from '../../components/ui'
import { AuthCtx, clientHue, Kbd, TherapistLogo, TherapistToastProvider, useAuth, useDismiss, useLocalState, useToast } from './kit'
import { clientLabel, isFlagged, markNotificationRead, myClients, myTherapist, setActiveTherapist, unreadFromClient } from './actions'
import { Today } from './Today'
import { Schedule } from './Schedule'
import { AvailabilityPage } from './Availability'
import { ClientDetail, ClientsList } from './Clients'
import { MessagesPage } from './Messages'
import { NoteEditorPage, NotesPage } from './Notes'
import { Earnings } from './Earnings'
import { SettingsPage } from './Settings'
import { TherapistSessionRoom } from './SessionRoom'
import { Apply, ApplicationStatus, Login } from './Auth'

/* ------------------------------------------------------------------ auth (demo only) */

function RequireAuth() {
  const { signedIn } = useAuth()
  return signedIn ? <Outlet /> : <Navigate to="/therapist/login" replace />
}

export default function TherapistApp() {
  const [signedOut, setSignedOut] = useLocalState('kindred.therapist.signedOut', false)
  const auth = useMemo(() => ({ signedIn: !signedOut, setSignedIn: (v: boolean) => setSignedOut(!v) }), [signedOut, setSignedOut])
  return (
    <AuthCtx.Provider value={auth}>
      <TherapistToastProvider>
        <Routes>
          <Route path="login" element={<Login />} />
          <Route path="apply" element={<Apply />} />
          <Route path="apply/status" element={<ApplicationStatus />} />
          <Route element={<RequireAuth />}>
            <Route path="session/:bookingId" element={<TherapistSessionRoom />} />
            <Route element={<Shell />}>
              <Route index element={<Today />} />
              <Route path="schedule" element={<Schedule />} />
              <Route path="availability" element={<AvailabilityPage />} />
              <Route path="clients" element={<ClientsList />} />
              <Route path="clients/:id" element={<ClientDetail />} />
              <Route path="messages" element={<MessagesPage />} />
              <Route path="messages/:clientId" element={<MessagesPage />} />
              <Route path="notes" element={<NotesPage />} />
              <Route path="notes/:noteId" element={<NoteEditorPage />} />
              <Route path="earnings" element={<Earnings />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/therapist" replace />} />
            </Route>
          </Route>
        </Routes>
      </TherapistToastProvider>
    </AuthCtx.Provider>
  )
}

/* ------------------------------------------------------------------ shell */

function useNavCounts() {
  const db = useDb()
  return useMemo(() => {
    const tid = db.activeTherapistId
    const unread = db.messages.filter((m) => m.therapistId === tid && m.from === 'client' && !m.readByTherapist).length
    const toSign = db.notes.filter((n) => n.therapistId === tid && !n.signedAt).length
    return { unread, toSign }
  }, [db])
}

const NAV = [
  { to: '/therapist', label: 'Today', icon: Sun, end: true },
  { to: '/therapist/schedule', label: 'Schedule', icon: CalendarDays },
  { to: '/therapist/clients', label: 'Clients', icon: Users },
  { to: '/therapist/messages', label: 'Messages', icon: MessageSquare, count: 'unread' as const },
  { to: '/therapist/notes', label: 'Notes', icon: NotebookPen, count: 'toSign' as const },
  { to: '/therapist/earnings', label: 'Earnings', icon: IndianRupee },
  { to: '/therapist/availability', label: 'Availability', icon: CalendarClock },
  { to: '/therapist/settings', label: 'Settings', icon: Settings },
]

function Shell() {
  const db = useDb()
  const t = myTherapist(db)
  const counts = useNavCounts()
  const [collapsed, setCollapsed] = useLocalState('kindred.therapist.sidebar', false)
  const [more, setMore] = useState(false)
  const loc = useLocation()
  const paused = (db.therapistStatus[t.id] ?? 'active') === 'paused'
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => { setMore(false); mainRef.current?.scrollTo?.(0, 0) }, [loc.pathname])

  return (
    <div className="flex h-dvh bg-canvas">
      <aside className={cn('hidden shrink-0 flex-col border-r border-sand-200 bg-sand-50 transition-[width] duration-300 ease-[var(--ease-calm)] md:flex', collapsed ? 'w-[68px]' : 'w-60')}>
        <div className={cn('flex h-14 items-center border-b border-sand-200/70', collapsed ? 'justify-center px-2' : 'justify-between px-4')}>
          {!collapsed && <TherapistLogo />}
          <button onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-ink-500 hover:bg-sand-100 hover:text-ink-900">
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2.5" aria-label="Main">
          {NAV.map(({ to, label, icon: Icon, end, count }) => {
            const n = count ? counts[count] : 0
            return (
              <NavLink key={to} to={to} end={end} title={collapsed ? label : undefined}
                className={({ isActive }) => cn(
                  'group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                  collapsed && 'justify-center',
                  isActive ? 'bg-surface text-ink-900 shadow-soft ring-1 ring-sand-200' : 'text-ink-500 hover:bg-sand-100 hover:text-ink-900',
                )}>
                <Icon size={18} className="shrink-0" />
                {!collapsed && <span className="flex-1">{label}</span>}
                {n > 0 && (collapsed
                  ? <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-clay-500" />
                  : <span className="rounded-full bg-clay-100 px-1.5 text-[11px] font-bold text-clay-700">{n}</span>)}
              </NavLink>
            )
          })}
        </nav>
        <div className={cn('border-t border-sand-200/70 p-3', collapsed && 'px-2')}>
          {collapsed ? (
            <span title={paused ? 'Practice paused' : 'Accepting bookings'} className={cn('mx-auto block h-2.5 w-2.5 rounded-full', paused ? 'bg-warning' : 'bg-success')} />
          ) : (
            <NavLink to="/therapist/settings" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-ink-500 hover:bg-sand-100">
              <span className={cn('h-2 w-2 rounded-full', paused ? 'bg-warning' : 'bg-success')} />
              {paused ? 'Practice paused' : 'Accepting bookings'}
            </NavLink>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        {paused && (
          <div className="flex items-center justify-center gap-2 border-b border-family/30 bg-family-soft px-4 py-2 text-sm text-[#7a4f10]">
            <Pause size={14} /> Your practice is paused. Clients can&rsquo;t book new sessions with you.
            <NavLink to="/therapist/settings" className="font-semibold underline underline-offset-2">Resume</NavLink>
          </div>
        )}
        <main ref={mainRef} className="min-h-0 flex-1 overflow-y-auto">
          <motion.div key={loc.pathname.split('/').slice(0, 3).join('/')}
            initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-[1240px] px-4 pb-28 pt-5 sm:px-6 md:pb-10 lg:px-8 lg:pt-7">
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Phone bottom nav */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-sand-200 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="flex">
          {NAV.slice(0, 4).map(({ to, label, icon: Icon, end, count }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => cn('relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold', isActive ? 'text-sage-700' : 'text-ink-500')}>
              <Icon size={21} /> {label}
              {count && counts[count] > 0 && <span className="absolute left-1/2 top-1 ml-2 min-w-4 rounded-full bg-clay-500 px-1 text-center text-[10px] font-bold leading-4 text-white">{counts[count]}</span>}
            </NavLink>
          ))}
          <button onClick={() => setMore(true)} className={cn('relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-semibold',
            NAV.slice(4).some((n) => loc.pathname.startsWith(n.to)) ? 'text-sage-700' : 'text-ink-500')}>
            <Ellipsis size={21} /> More
            {counts.toSign > 0 && <span className="absolute left-1/2 top-1.5 ml-2 h-2 w-2 rounded-full bg-clay-500" />}
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {more && (
          <motion.div className="fixed inset-0 z-40 bg-ink-900/30 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMore(false)}>
            <motion.div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-surface p-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
              initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} onClick={(e) => e.stopPropagation()}>
              <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-sand-300" />
              {NAV.slice(4).map(({ to, label, icon: Icon, count }) => (
                <NavLink key={to} to={to} className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-3 font-medium', isActive ? 'bg-sage-50 text-sage-700' : 'text-ink-700')}>
                  <Icon size={19} /> <span className="flex-1">{label}</span>
                  {count && counts[count] > 0 && <span className="rounded-full bg-clay-100 px-2 text-xs font-bold text-clay-700">{counts[count]}</span>}
                </NavLink>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function TopBar() {
  return (
    <header className="z-20 flex h-14 shrink-0 items-center gap-2 border-b border-sand-200 bg-canvas/90 px-3 backdrop-blur sm:px-5">
      <span className="md:hidden"><TherapistLogo compact /></span>
      <ClientSearch />
      <div className="ml-auto flex items-center gap-1">
        <NotificationsBell />
        <AccountMenu />
      </div>
    </header>
  )
}

function ClientSearch() {
  const db = useDb()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const close = useCallback(() => setOpen(false), [])
  const ref = useDismiss<HTMLDivElement>(open, close)
  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    const list = myClients(db)
    return (s ? list.filter((c) => `${c.name} ${c.childName ?? ''} ${c.city}`.toLowerCase().includes(s)) : list).slice(0, 7)
  }, [db, q])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(el.tagName) && !el.isContentEditable) { e.preventDefault(); input.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const go = (id: string) => { nav(`/therapist/clients/${id}`); setQ(''); setOpen(false); input.current?.blur() }

  return (
    <div ref={ref} className="relative min-w-0 flex-1 md:max-w-sm">
      <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
      <input
        ref={input} value={q} placeholder="Search clients" aria-label="Search clients"
        onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(0) }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, results.length - 1)) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)) }
          if (e.key === 'Enter' && results[hi]) go(results[hi].id)
          if (e.key === 'Escape') { setOpen(false); input.current?.blur() }
        }}
        className="h-9 w-full rounded-lg bg-surface pl-9 pr-10 text-sm text-ink-900 outline-none ring-1 ring-sand-200 transition placeholder:text-ink-500 focus:ring-2 focus:ring-sage-500"
      />
      <span className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 sm:block"><Kbd>/</Kbd></span>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 top-11 z-40 overflow-hidden rounded-xl bg-surface shadow-lift ring-1 ring-sand-200 max-md:fixed max-md:left-3 max-md:right-3 max-md:top-14">
            <p className="px-3 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-wide text-ink-500">{q ? 'Matching clients' : 'Your caseload'}</p>
            {results.length === 0 ? (
              <p className="px-3 pb-3 pt-1 text-sm text-ink-500">No clients match &ldquo;{q}&rdquo;.</p>
            ) : (
              <ul className="pb-1.5" role="listbox">
                {results.map((c, i) => (
                  <li key={c.id} role="option" aria-selected={i === hi}>
                    <button onMouseEnter={() => setHi(i)} onClick={() => go(c.id)}
                      className={cn('flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm', i === hi ? 'bg-sand-50' : '')}>
                      <Avatar name={c.childName ?? c.name} hue={clientHue(c.name)} size={26} />
                      <span className="min-w-0 flex-1 truncate text-ink-900">{clientLabel(c)}</span>
                      {isFlagged(db, c) && <span className="h-2 w-2 rounded-full bg-danger" title="Safety flag" />}
                      {unreadFromClient(db, c.id) > 0 && <MessageSquare size={13} className="text-clay-500" />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function NotificationsBell() {
  const db = useDb()
  const nav = useNavigate()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const ref = useDismiss<HTMLDivElement>(open, close)
  const list = useMemo(() => notificationsFor(db, 'therapist', db.activeTherapistId), [db])
  const unread = list.filter((n) => !n.read).length

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open}
        className="relative grid h-9 w-9 place-items-center rounded-lg text-ink-700 hover:bg-sand-100">
        <Bell size={18} />
        {unread > 0 && <span className="absolute right-1 top-1 min-w-4 rounded-full bg-clay-500 px-1 text-center text-[10px] font-bold leading-4 text-white">{unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
            className="absolute right-0 top-11 z-40 w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-xl bg-surface shadow-lift ring-1 ring-sand-200 max-sm:fixed max-sm:right-3 max-sm:top-14">
            <div className="flex items-center justify-between border-b border-sand-200 px-4 py-2.5">
              <p className="text-sm font-semibold text-ink-900">Notifications</p>
              <button disabled={!unread} onClick={() => { markNotificationsRead('therapist', db.activeTherapistId); toast('All notifications marked as read') }}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-sage-700 hover:bg-sage-50 disabled:text-ink-500 disabled:hover:bg-transparent">
                <Check size={13} /> Mark all read
              </button>
            </div>
            <ul className="max-h-[60vh] overflow-y-auto">
              {list.length === 0 && <li className="px-4 py-8 text-center text-sm text-ink-500">You&rsquo;re all caught up.</li>}
              {list.slice(0, 30).map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => {
                      markNotificationRead(n.id); setOpen(false)
                      if (n.link?.startsWith('/therapist')) nav(n.link)
                    }}
                    className={cn('flex w-full gap-3 border-b border-sand-100 px-4 py-3 text-left hover:bg-sand-50', !n.read && 'bg-sage-50/50')}>
                    <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-sage-500')} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink-900">{n.title}</span>
                      <span className="mt-0.5 block text-sm text-ink-500 [overflow-wrap:anywhere]">{n.body}</span>
                      <span className="mt-1 block text-xs text-ink-500">{fmtAgo(n.at)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function AccountMenu() {
  const db = useDb()
  const nav = useNavigate()
  const toast = useToast()
  const { setSignedIn } = useAuth()
  const t = myTherapist(db)
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  const ref = useDismiss<HTMLDivElement>(open, close)

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Account menu"
        className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-1.5 hover:bg-sand-100">
        <Avatar name={t.name} hue={t.hue} size={30} />
        <span className="hidden text-left leading-tight lg:block">
          <span className="block text-sm font-semibold text-ink-900">{t.name}</span>
          <span className="block text-xs text-ink-500">{t.title}</span>
        </span>
        <ChevronDown size={15} className="hidden text-ink-500 sm:block" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
            className="absolute right-0 top-11 z-40 w-72 overflow-hidden rounded-xl bg-surface shadow-lift ring-1 ring-sand-200">
            <div className="flex items-center gap-3 border-b border-sand-200 px-4 py-3">
              <Avatar name={t.name} hue={t.hue} size={36} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-900">{t.name}</p>
                <p className="truncate text-xs text-ink-500">{t.registration}</p>
              </div>
            </div>
            <div className="p-1.5">
              <button onClick={() => { setOpen(false); nav('/therapist/settings') }} className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-700 hover:bg-sand-50">
                <Settings size={16} /> Profile &amp; settings
              </button>
            </div>
            <div className="border-t border-sand-200 px-4 pb-1 pt-2.5">
              <p className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-ink-500">
                Viewing as <span className="rounded bg-family-soft px-1.5 py-px normal-case tracking-normal text-[#7a4f10]">demo</span>
              </p>
            </div>
            <ul className="max-h-56 overflow-y-auto px-1.5 pb-1.5">
              {THERAPISTS.map((x) => (
                <li key={x.id}>
                  <button
                    onClick={() => {
                      if (x.id !== t.id) { setActiveTherapist(x.id); toast(`Now viewing as ${x.name}`, { tone: 'info' }) }
                      setOpen(false)
                    }}
                    className={cn('flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-sand-50', x.id === t.id && 'bg-sage-50')}>
                    <Avatar name={x.name} hue={x.hue} size={24} />
                    <span className="min-w-0 flex-1 truncate text-ink-700">{x.name}</span>
                    {x.id === t.id && <Check size={14} className="text-sage-700" />}
                  </button>
                </li>
              ))}
            </ul>
            <div className="border-t border-sand-200 p-1.5">
              <button onClick={() => { setOpen(false); setSignedIn(false); nav('/therapist/login'); toast('Signed out', { tone: 'info' }) }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-700 hover:bg-sand-50">
                <LogOut size={16} /> Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

