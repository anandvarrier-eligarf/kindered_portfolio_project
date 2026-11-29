import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  Bell, Building2, CalendarDays, CornerDownLeft, FileClock, LayoutDashboard, Menu, ReceiptIndianRupee, RotateCcw, Search,
  ShieldCheck, Siren, Stethoscope, Users, Volume2, VolumeX, X, Zap, type LucideIcon,
} from 'lucide-react'
import { markNotificationsRead, notificationsFor } from '../../backend/actions'
import { resetDb, update, useDb } from '../../backend/db'
import { fmtAgo, fmtDayTime } from '../../backend/time'
import { BRAND } from '../../brand'
import { cn } from '../../components/ui'
import { THERAPISTS } from '../../data/therapists'
import { ADMIN_NAME, ADMIN_ROLE, simulateCrisis } from './actions'
import { Ctx, useAdmin } from './ctx'
import { ConfirmDialog, Initials, ToastProvider, useMediaQuery, useToast } from './kit'
import { displayClient, realClients } from './metrics'
import { Overview } from './Overview'
import { CrisisDesk } from './Crisis'
import { Bookings } from './Bookings'
import { TherapistDetail, Therapists } from './Therapists'
import { Verification, VerificationDetail } from './Verification'
import { Refunds } from './Refunds'
import { EmployerDetail, Employers } from './Employers'
import { ClientDetail, Clients } from './Clients'
import { AuditLog } from './Audit'

/* ------------------------------------------------------------------ shell context */

const SOUND_KEY = 'kindred.admin.sound'

/** Soft two-note chime via WebAudio (no asset needed). */
function chime() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ac = new AC()
    ;[660, 880].forEach((f, i) => {
      const o = ac.createOscillator()
      const g = ac.createGain()
      o.type = 'sine'
      o.frequency.value = f
      const t0 = ac.currentTime + i * 0.18
      g.gain.setValueAtTime(0, t0)
      g.gain.linearRampToValueAtTime(0.12, t0 + 0.03)
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.6)
      o.connect(g).connect(ac.destination)
      o.start(t0)
      o.stop(t0 + 0.65)
    })
    setTimeout(() => ac.close(), 1200)
  } catch { /* audio unavailable */ }
}

/* ------------------------------------------------------------------ nav */

interface NavItem { to: string; label: string; icon: LucideIcon; end?: boolean; badge?: number; badgeTone?: 'red' | 'neutral' }

function useNav(): NavItem[] {
  const db = useDb()
  return useMemo(() => {
    const open = db.crises.filter((c) => c.status !== 'resolved').length
    const pending = db.applications.filter((a) => a.status === 'pending').length
    const refunds = db.refunds.filter((r) => r.status === 'open').length
    return [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/admin/crisis', label: 'Crisis desk', icon: Siren, badge: open, badgeTone: 'red' },
      { to: '/admin/bookings', label: 'Bookings', icon: CalendarDays },
      { to: '/admin/therapists', label: 'Therapists', icon: Stethoscope },
      { to: '/admin/verification', label: 'Verification', icon: ShieldCheck, badge: pending },
      { to: '/admin/refunds', label: 'Refunds', icon: ReceiptIndianRupee, badge: refunds },
      { to: '/admin/employers', label: 'Employers', icon: Building2 },
      { to: '/admin/clients', label: 'Clients', icon: Users },
      { to: '/admin/audit', label: 'Audit log', icon: FileClock },
    ]
  }, [db])
}

function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="relative grid h-7 w-7 shrink-0 place-items-center">
        <span className="absolute inset-0 rounded-full bg-sage-200" />
        <span className="absolute inset-1.5 rounded-full bg-sage-500" />
        <span className="absolute inset-[11px] rounded-full bg-canvas" />
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block font-serif text-[17px] text-ink-900">{BRAND.name}</span>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">Operations</span>
        </span>
      )}
    </span>
  )
}

function NavList({ items, rail, onNavigate }: { items: NavItem[]; rail?: boolean; onNavigate?: () => void }) {
  return (
    <nav aria-label="Admin" className="space-y-0.5">
      {items.map(({ to, label, icon: Icon, end, badge, badgeTone }) => (
        <NavLink
          key={to} to={to} end={end} onClick={onNavigate} title={rail ? label : undefined}
          className={({ isActive }) => cn(
            'group relative flex items-center gap-2.5 rounded-lg text-sm font-medium transition-colors',
            rail ? 'h-10 w-10 justify-center' : 'h-9 px-2.5',
            isActive ? 'bg-surface text-ink-900 shadow-[0_1px_2px_rgb(31_42_46/0.08)] ring-1 ring-sand-200' : 'text-ink-500 hover:bg-sand-100 hover:text-ink-900',
          )}
        >
          <Icon size={17} className="shrink-0" />
          {!rail && <span className="flex-1 truncate">{label}</span>}
          {!!badge && (
            <span className={cn(
              'grid min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold tabular-nums',
              badgeTone === 'red' ? 'bg-danger text-white' : 'bg-sand-200 text-ink-700',
              rail && 'absolute -right-1 -top-1 h-4 min-w-4 px-1 text-[10px]',
            )}>{badge}</span>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

function Me({ compact }: { compact?: boolean }) {
  return (
    <div className={cn('flex items-center gap-2.5', compact && 'justify-center')}>
      <Initials name={ADMIN_NAME} hue={200} size={30} />
      {!compact && (
        <div className="min-w-0 leading-tight">
          <p className="truncate text-sm font-semibold text-ink-900">{ADMIN_NAME}</p>
          <p className="truncate text-xs text-ink-500">{ADMIN_ROLE} · on duty</p>
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ notifications */

function NotificationsBell() {
  const db = useDb()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const items = useMemo(() => notificationsFor(db, 'admin', 'admin'), [db])
  const unread = items.filter((n) => !n.read).length
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey) }
  }, [open])
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open}
        className="relative grid h-9 w-9 place-items-center rounded-lg text-ink-700 hover:bg-sand-100"
      >
        <Bell size={18} />
        {unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}
            className="absolute right-0 top-11 z-40 w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-xl bg-surface shadow-lift ring-1 ring-sand-200"
          >
            <div className="flex items-center justify-between border-b border-sand-200 px-4 py-2.5">
              <p className="text-sm font-semibold text-ink-900">Notifications</p>
              <button disabled={!unread} onClick={() => markNotificationsRead('admin', 'admin')} className="text-[13px] font-semibold text-sage-700 hover:underline disabled:text-ink-500 disabled:no-underline">Mark all read</button>
            </div>
            <ul className="max-h-[60vh] overflow-y-auto">
              {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-ink-500">You&rsquo;re all caught up.</li>}
              {items.slice(0, 30).map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => {
                      update((d) => { const x = d.notifications.find((y) => y.id === n.id); if (x) x.read = true })
                      setOpen(false)
                      if (n.link) nav(n.link)
                    }}
                    className="flex w-full gap-3 border-b border-sand-100 px-4 py-3 text-left hover:bg-sand-50"
                  >
                    <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-transparent' : n.title.startsWith('Crisis') ? 'bg-danger' : 'bg-sage-500')} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-ink-900">{n.title}</span>
                      <span className="block truncate text-[13px] text-ink-500">{n.body}</span>
                      <span className="block text-xs text-ink-500">{fmtAgo(n.at)}</span>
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

/* ------------------------------------------------------------------ command palette */

interface Cmd { id: string; group: string; label: string; hint?: string; icon: LucideIcon; run: () => void; keywords?: string }

function CommandPalette({ open, onClose, initial, onReset }: { open: boolean; onClose: () => void; initial: string; onReset: () => void }) {
  const db = useDb()
  const nav = useNavigate()
  const { sound, setSound } = useAdmin()
  const navItems = useNav()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [i, setI] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (open) { setQ(initial); setI(0); setTimeout(() => inputRef.current?.focus(), 20) }
  }, [open, initial])

  const cmds = useMemo<Cmd[]>(() => {
    const go = (to: string) => () => nav(to)
    const base: Cmd[] = [
      ...navItems.map((n) => ({ id: `nav-${n.to}`, group: 'Go to', label: n.label, icon: n.icon, run: go(n.to) })),
      { id: 'act-sim', group: 'Actions', label: 'Simulate an incoming crisis flag', hint: 'Demo', icon: Zap, run: () => { simulateCrisis(); nav('/admin/crisis') }, keywords: 'test crisis raise' },
      { id: 'act-sound', group: 'Actions', label: sound ? 'Turn off crisis alert sound' : 'Turn on crisis alert sound', icon: sound ? VolumeX : Volume2, run: () => { setSound(!sound); toast.push({ tone: 'info', title: sound ? 'Alert sound off' : 'Alert sound on' }) } },
      { id: 'act-read', group: 'Actions', label: 'Mark all notifications read', icon: Bell, run: () => { markNotificationsRead('admin', 'admin'); toast.push({ tone: 'success', title: 'Notifications marked read' }) } },
      { id: 'act-noshow', group: 'Actions', label: 'Review no-shows this week', icon: CalendarDays, run: go('/admin/bookings?status=no-show&range=past7') },
      { id: 'act-reset', group: 'Actions', label: 'Reset demo data', hint: 'All apps', icon: RotateCcw, run: onReset, keywords: 'seed restore' },
    ]
    const s = q.trim().toLowerCase()
    if (!s) return base
    const match = (x: string) => x.toLowerCase().includes(s)
    const ents: Cmd[] = []
    realClients(db).filter((c) => match(displayClient(c)) || match(c.id) || match(c.city)).slice(0, 5)
      .forEach((c) => ents.push({ id: `c-${c.id}`, group: 'Clients', label: displayClient(c), hint: `${c.entry} · ${c.city || '\u2014'}`, icon: Users, run: go(`/admin/clients/${c.id}`) }))
    THERAPISTS.filter((t) => match(t.name) || match(t.city) || match(t.title)).slice(0, 4)
      .forEach((t) => ents.push({ id: `t-${t.id}`, group: 'Therapists', label: t.name, hint: t.title, icon: Stethoscope, run: go(`/admin/therapists/${t.id}`) }))
    db.bookings.filter((b) => b.id.toLowerCase() === s || b.id.toLowerCase().startsWith(s) && s.length >= 2 && /^b/.test(s)).slice(0, 4)
      .forEach((b) => ents.push({ id: `b-${b.id}`, group: 'Bookings', label: `Booking ${b.id}`, hint: fmtDayTime(b.start), icon: CalendarDays, run: go(`/admin/bookings?id=${b.id}`) }))
    db.employers.filter((e) => match(e.name)).forEach((e) => ents.push({ id: `e-${e.id}`, group: 'Employers', label: e.name, hint: e.plan, icon: Building2, run: go(`/admin/employers/${e.id}`) }))
    db.applications.filter((a) => match(a.name)).forEach((a) => ents.push({ id: `a-${a.id}`, group: 'Applications', label: a.name, hint: a.status, icon: ShieldCheck, run: go(`/admin/verification/${a.id}`) }))
    return [...ents, ...base.filter((c) => match(c.label) || match(c.keywords ?? ''))]
  }, [q, db, navItems, nav, sound, setSound, toast, onReset])

  useEffect(() => setI(0), [q])
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${i}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [i])

  const run = (c?: Cmd) => { if (!c) return; onClose(); c.run() }
  const groups = cmds.reduce<Record<string, Cmd[]>>((acc, c) => { (acc[c.group] ??= []).push(c); return acc }, {})
  let n = -1

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[65] flex items-start justify-center bg-ink-900/30 px-3 pt-[12vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div
            role="dialog" aria-modal aria-label="Command palette"
            initial={{ opacity: 0, y: -8, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}
            className="w-full max-w-xl overflow-hidden rounded-2xl bg-surface shadow-lift ring-1 ring-sand-200"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-sand-200 px-4">
              <Search size={17} className="text-ink-500" />
              <input
                ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)}
                placeholder="Search clients, therapists, bookings, or type a command"
                aria-label="Search or run a command" role="combobox" aria-expanded aria-controls="cmd-list"
                className="h-12 flex-1 bg-transparent text-[15px] text-ink-900 outline-none placeholder:text-ink-500"
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') { e.preventDefault(); setI((x) => Math.min(cmds.length - 1, x + 1)) }
                  else if (e.key === 'ArrowUp') { e.preventDefault(); setI((x) => Math.max(0, x - 1)) }
                  else if (e.key === 'Enter') { e.preventDefault(); run(cmds[i]) }
                  else if (e.key === 'Escape') { e.preventDefault(); onClose() }
                }}
              />
              <kbd className="rounded border border-sand-300 px-1.5 text-[11px] font-semibold text-ink-500">Esc</kbd>
            </div>
            <ul id="cmd-list" ref={listRef} role="listbox" className="max-h-[56vh] overflow-y-auto p-1.5">
              {cmds.length === 0 && <li className="px-3 py-8 text-center text-sm text-ink-500">No results for &ldquo;{q}&rdquo;</li>}
              {Object.entries(groups).map(([g, list]) => (
                <li key={g} role="presentation">
                  <p className="px-2.5 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-wider text-ink-500">{g}</p>
                  <ul role="presentation">
                    {list.map((c) => {
                      n++
                      const idx = n
                      const Icon = c.icon
                      return (
                        <li key={c.id} role="option" aria-selected={i === idx} data-idx={idx}>
                          <button
                            onMouseEnter={() => setI(idx)} onClick={() => run(c)}
                            className={cn('flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm', i === idx ? 'bg-sand-100 text-ink-900' : 'text-ink-700')}
                          >
                            <Icon size={16} className="shrink-0 text-ink-500" />
                            <span className="flex-1 truncate font-medium">{c.label}</span>
                            {c.hint && <span className="truncate text-xs capitalize text-ink-500">{c.hint}</span>}
                            {i === idx && <CornerDownLeft size={14} className="text-ink-500" />}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-4 border-t border-sand-200 bg-sand-50/60 px-4 py-2 text-xs text-ink-500">
              <span><kbd className="font-semibold">↑↓</kbd> navigate</span>
              <span><kbd className="font-semibold">Enter</kbd> open</span>
              <span className="ml-auto">{BRAND.name} Ops</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------------ crisis watcher */

function useCrisisWatcher(sound: boolean) {
  const db = useDb()
  const toast = useToast()
  const nav = useNavigate()
  const known = useRef<Set<string> | null>(null)
  const [fresh, setFresh] = useState<Set<string>>(new Set())
  useEffect(() => {
    const ids = db.crises.map((c) => c.id)
    if (!known.current) { known.current = new Set(ids); return }
    const added = db.crises.filter((c) => !known.current!.has(c.id))
    ids.forEach((id) => known.current!.add(id))
    if (!added.length) return
    setFresh((s) => new Set([...s, ...added.map((a) => a.id)]))
    added.forEach((f) => {
      const c = db.clients.find((x) => x.id === f.clientId)
      toast.push({ tone: 'error', title: `New crisis flag: ${f.source}`, body: `${displayClient(c)} \u00B7 contact within 5 minutes`, action: { label: 'Open', run: () => nav(`/admin/crisis?flag=${f.id}`) } })
    })
    if (sound) chime()
    const t = setTimeout(() => setFresh((s) => { const n = new Set(s); added.forEach((a) => n.delete(a.id)); return n }), 90_000)
    return () => clearTimeout(t)
  }, [db.crises, db.clients, sound, toast, nav])
  return fresh
}

/* ------------------------------------------------------------------ shell */

function Shell({ children }: { children: ReactNode }) {
  const items = useNav()
  const loc = useLocation()
  const toast = useToast()
  const [drawer, setDrawer] = useState(false)
  const [palette, setPalette] = useState<{ open: boolean; q: string }>({ open: false, q: '' })
  const [confirmReset, setConfirmReset] = useState(false)
  const [sound, setSoundState] = useState(() => localStorage.getItem(SOUND_KEY) === '1')
  const setSound = useCallback((v: boolean) => { setSoundState(v); localStorage.setItem(SOUND_KEY, v ? '1' : '0'); if (v) chime() }, [])
  const fresh = useCrisisWatcher(sound)
  const isPhone = useMediaQuery('(max-width: 767px)')
  const openPalette = useCallback((q = '') => setPalette({ open: true, q }), [])

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => ({ open: !p.open, q: '' })) }
      else if (e.key === '/' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement)) { e.preventDefault(); setPalette({ open: true, q: '' }) }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])
  useEffect(() => { setDrawer(false) }, [loc.pathname])
  useEffect(() => {
    if (!drawer) return
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') setDrawer(false) }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [drawer])

  const ctx = useMemo(() => ({ sound, setSound, fresh, openPalette }), [sound, setSound, fresh, openPalette])
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

  return (
    <Ctx.Provider value={ctx}>
      <div className="min-h-dvh bg-canvas text-ink-900 md:flex">
        {/* Sidebar: full on desktop, icon rail on tablet */}
        <aside className="sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-sand-200 bg-sand-50 md:flex md:w-[68px] md:items-center md:px-2 md:py-4 xl:w-60 xl:items-stretch xl:px-3">
          <div className="px-1 pb-5"><span className="xl:hidden"><Logo compact /></span><span className="hidden xl:inline"><Logo /></span></div>
          <div className="xl:hidden"><NavList items={items} rail /></div>
          <div className="hidden xl:block"><NavList items={items} /></div>
          <div className="mt-auto space-y-3 border-t border-sand-200 pt-3 xl:px-1">
            <button
              onClick={() => setSound(!sound)} aria-pressed={sound}
              className={cn('flex items-center gap-2 rounded-lg text-[13px] font-medium text-ink-500 hover:bg-sand-100 hover:text-ink-900', 'h-9 w-10 justify-center xl:w-full xl:justify-start xl:px-2.5')}
              title="Crisis alert sound"
            >
              {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}<span className="hidden xl:inline">Alert sound {sound ? 'on' : 'off'}</span>
            </button>
            <div className="xl:hidden"><Me compact /></div>
            <div className="hidden xl:block"><Me /></div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-sand-200 bg-canvas/90 px-3 backdrop-blur sm:px-5">
            <button onClick={() => setDrawer(true)} aria-label="Open navigation" className="grid h-9 w-9 place-items-center rounded-lg text-ink-700 hover:bg-sand-100 md:hidden"><Menu size={19} /></button>
            <span className="md:hidden"><Logo compact /></span>
            <button
              onClick={() => openPalette()}
              className="ml-1 flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg bg-surface px-3 text-left text-sm text-ink-500 ring-1 ring-sand-300 hover:ring-sand-300/80 md:max-w-md"
              aria-label="Search (Ctrl+K)"
            >
              <Search size={16} className="shrink-0" />
              <span className="flex-1 truncate">{isPhone ? 'Search' : 'Search clients, therapists, bookings…'}</span>
              <kbd className="hidden rounded border border-sand-300 px-1.5 text-[11px] font-semibold sm:inline">{mac ? '⌘' : 'Ctrl'} K</kbd>
            </button>
            <div className="ml-auto flex items-center gap-1">
              <LiveCrisisChip />
              <NotificationsBell />
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1400px] flex-1 px-3 pb-16 pt-5 sm:px-5 lg:px-8 lg:pt-7">
            <motion.div key={loc.pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
              {children}
            </motion.div>
          </main>
        </div>

        {/* Phone nav drawer */}
        <AnimatePresence>
          {drawer && (
            <motion.div className="fixed inset-0 z-50 bg-ink-900/30 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)}>
              <motion.aside
                initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="flex h-full w-72 flex-col bg-sand-50 px-3 py-4" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Navigation"
              >
                <div className="mb-5 flex items-center justify-between px-1">
                  <Logo />
                  <button onClick={() => setDrawer(false)} aria-label="Close navigation" className="rounded-md p-1.5 text-ink-500 hover:bg-sand-100"><X size={18} /></button>
                </div>
                <NavList items={items} onNavigate={() => setDrawer(false)} />
                <div className="mt-auto space-y-3 border-t border-sand-200 px-1 pt-3">
                  <button onClick={() => setSound(!sound)} className="flex items-center gap-2 text-[13px] font-medium text-ink-500">{sound ? <Volume2 size={16} /> : <VolumeX size={16} />} Alert sound {sound ? 'on' : 'off'}</button>
                  <Me />
                </div>
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        <CommandPalette open={palette.open} initial={palette.q} onClose={() => setPalette({ open: false, q: '' })} onReset={() => setConfirmReset(true)} />
        <ConfirmDialog
          open={confirmReset} onClose={() => setConfirmReset(false)} tone="danger" title="Reset demo data?"
          confirmLabel="Reset everything"
          body={<p>This restores the seeded demo data in all four apps (customer, therapist, admin, site). Bookings, flags, refunds and audit entries created during this session are removed.</p>}
          onConfirm={async () => { resetDb(); toast.push({ tone: 'success', title: 'Demo data reset' }) }}
        />
      </div>
    </Ctx.Provider>
  )
}

/** Header chip that shows open crisis flags from anywhere in the portal. */
function LiveCrisisChip() {
  const db = useDb()
  const nav = useNavigate()
  const loc = useLocation()
  const open = db.crises.filter((c) => c.status === 'open').length
  if (!open || loc.pathname.startsWith('/admin/crisis')) return null
  return (
    <button onClick={() => nav('/admin/crisis')} className="relative mr-1 inline-flex h-8 items-center gap-1.5 rounded-full bg-danger px-3 text-[13px] font-semibold text-white">
      <span className="relative flex h-2 w-2"><span className="animate-pulse-ring absolute inset-0 rounded-full bg-white" /><span className="relative h-2 w-2 rounded-full bg-white" /></span>
      {open} open <span className="hidden sm:inline">crisis {open === 1 ? 'flag' : 'flags'}</span>
    </button>
  )
}

function NotFound() {
  const nav = useNavigate()
  return (
    <div className="py-24 text-center">
      <p className="text-lg font-semibold text-ink-900">Page not found</p>
      <p className="mt-1 text-sm text-ink-500">This admin page doesn&rsquo;t exist.</p>
      <button onClick={() => nav('/admin')} className="mt-4 text-sm font-semibold text-sage-700 hover:underline">Back to overview</button>
    </div>
  )
}

export default function AdminApp() {
  useEffect(() => {
    const prev = document.title
    document.title = `${BRAND.name} Ops`
    return () => { document.title = prev }
  }, [])
  return (
    <ToastProvider>
      <Shell>
        <Routes>
          <Route index element={<Overview />} />
          <Route path="crisis" element={<CrisisDesk />} />
          <Route path="bookings" element={<Bookings />} />
          <Route path="therapists" element={<Therapists />} />
          <Route path="therapists/:id" element={<TherapistDetail />} />
          <Route path="verification" element={<Verification />} />
          <Route path="verification/:id" element={<VerificationDetail />} />
          <Route path="refunds" element={<Refunds />} />
          <Route path="employers" element={<Employers />} />
          <Route path="employers/:id" element={<EmployerDetail />} />
          <Route path="clients" element={<Clients />} />
          <Route path="clients/:id" element={<ClientDetail />} />
          <Route path="audit" element={<AuditLog />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Shell>
    </ToastProvider>
  )
}
