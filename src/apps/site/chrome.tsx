import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Baby, Briefcase, ChevronDown, GraduationCap, LifeBuoy, Menu, Phone, Rainbow, Route, X } from 'lucide-react'
import { BRAND } from '../../brand'
import { cn } from '../../components/ui'
import { EASE, useToast } from './kit'

export const AUDIENCES = [
  { to: '/site/families', label: 'Families', desc: 'Support for children and teens, with parents in the loop', icon: Baby, tone: 'bg-family-soft text-family' },
  { to: '/site/students', label: 'Students', desc: 'Student pricing and late-night slots', icon: GraduationCap, tone: 'bg-campus-soft text-campus' },
  { to: '/site/pride', label: 'LGBTQIA+', desc: 'Verified queer-affirmative therapists', icon: Rainbow, tone: 'bg-pride-soft text-pride' },
  { to: '/site/employers', label: 'Workplaces', desc: 'Sessions through your employer, names never shared', icon: Briefcase, tone: 'bg-work-soft text-work' },
] as const

export function Logo({ light }: { light?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 font-serif text-[22px] tracking-tight', light ? 'text-white' : 'text-ink-900')}>
      <span aria-hidden className="relative grid h-8 w-8 place-items-center">
        <span className={cn('absolute inset-0 rounded-full', light ? 'bg-sage-200/40' : 'bg-sage-200')} />
        <span className="absolute inset-1.5 rounded-full bg-sage-500" />
        <span className={cn('absolute inset-3 rounded-full', light ? 'bg-ink-900' : 'bg-canvas')} />
      </span>
      {BRAND.name}
    </span>
  )
}

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn('rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors', isActive ? 'text-ink-900 bg-sand-100' : 'text-ink-700 hover:text-ink-900 hover:bg-sand-100/70')

/* ------------------------------------------------------------------ header */

export function Header() {
  const loc = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [menu, setMenu] = useState(false)
  const [drop, setDrop] = useState(false)
  const dropRef = useRef<HTMLDivElement>(null)
  const menuBtn = useRef<HTMLButtonElement>(null)
  const closeMenu = useCallback(() => { setMenu(false); menuBtn.current?.focus() }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close menus on navigation.
  useEffect(() => { setMenu(false); setDrop(false) }, [loc.pathname])

  // Dropdown: outside click and Esc close it.
  useEffect(() => {
    if (!drop) return
    const onDown = (e: MouseEvent) => { if (!dropRef.current?.contains(e.target as Node)) setDrop(false) }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setDrop(false); dropRef.current?.querySelector('button')?.focus() }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [drop])

  const audienceActive = AUDIENCES.some((a) => loc.pathname.startsWith(a.to) && a.to !== '/site/employers') || loc.pathname === '/site/how-it-works'

  return (
    <>
      <a href="#main" className="sr-only z-[80] rounded-full bg-ink-900 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <header
        className={cn(
          'sticky top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-300',
          scrolled ? 'bg-canvas/85 shadow-[0_1px_0_rgb(31_42_46/0.08)] backdrop-blur-md' : 'bg-canvas',
        )}
      >
        <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/site" aria-label={`${BRAND.name} home`} className="shrink-0 rounded-lg"><Logo /></Link>

          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
            <div ref={dropRef} className="relative">
              <button
                aria-expanded={drop} aria-controls="site-foryou" onClick={() => setDrop((v) => !v)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[15px] font-medium transition-colors',
                  audienceActive || drop ? 'bg-sand-100 text-ink-900' : 'text-ink-700 hover:bg-sand-100/70 hover:text-ink-900',
                )}
              >
                For you <ChevronDown size={16} aria-hidden className={cn('transition-transform', drop && 'rotate-180')} />
              </button>
              <AnimatePresence>
                {drop && (
                  <motion.div
                    id="site-foryou"
                    initial={{ opacity: 0, y: 6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.22, ease: EASE }}
                    className="absolute left-0 top-full mt-3 w-[25rem] origin-top-left rounded-3xl bg-surface p-3 shadow-lift ring-1 ring-sand-200"
                  >
                    <ul>
                      {AUDIENCES.map((a) => (
                        <li key={a.to}>
                          <Link to={a.to} className="flex items-start gap-3.5 rounded-2xl p-3 transition-colors hover:bg-sand-50">
                            <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', a.tone)}><a.icon size={19} aria-hidden /></span>
                            <span>
                              <span className="block font-semibold text-ink-900">{a.label}</span>
                              <span className="text-sm text-ink-500">{a.desc}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link to="/site/how-it-works" className="mt-1 flex items-center justify-between rounded-2xl bg-sand-50 px-4 py-3 text-sm font-semibold text-ink-900 hover:bg-sand-100">
                      <span className="inline-flex items-center gap-2"><Route size={16} aria-hidden /> How it works, step by step</span>
                      <ArrowRight size={16} aria-hidden />
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <NavLink to="/site/employers" className={navLink}>Employers</NavLink>
            <NavLink to="/site/therapists" className={navLink}>Therapists</NavLink>
            <NavLink to="/site/safety" className={navLink}>Safety</NavLink>
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/site/safety" aria-label="Get help now" className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-clay-700 hover:bg-clay-50">
              <LifeBuoy size={18} aria-hidden /> <span className="hidden sm:inline">Get help now</span>
            </Link>
            <Link to="/app/welcome" className="k-btn k-btn-primary hidden h-11 items-center gap-2 rounded-full bg-sage-700 px-5 text-[15px] font-semibold text-white shadow-soft transition-colors hover:bg-sage-900 md:inline-flex">
              Find your therapist
            </Link>
            <button
              ref={menuBtn}
              onClick={() => setMenu(true)}
              aria-label="Open menu" aria-expanded={menu} aria-controls="site-mobile-menu"
              className="grid h-11 w-11 place-items-center rounded-full text-ink-900 ring-1 ring-sand-300 hover:bg-sand-100 lg:hidden"
            >
              <Menu size={20} aria-hidden />
            </button>
          </div>
        </div>
      </header>
      <MobileMenu open={menu} onClose={closeMenu} />
    </>
  )
}

/* ------------------------------------------------------------------ mobile sheet */

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = window.setTimeout(() => panel.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus(), 50)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
      if (e.key !== 'Tab' || !panel.current) return
      const els = Array.from(panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'))
      if (!els.length) return
      const first = els[0], last = els[els.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.clearTimeout(t); document.removeEventListener('keydown', onKey) }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink-900/40 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
          <motion.div
            ref={panel}
            id="site-mobile-menu"
            role="dialog" aria-modal="true" aria-label="Menu"
            className="absolute inset-y-0 right-0 flex w-full max-w-sm flex-col overflow-y-auto bg-canvas px-5 pb-8 pt-4 shadow-lift"
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 300 }}
          >
            <div className="flex h-14 items-center justify-between">
              <Logo />
              <button data-autofocus onClick={onClose} aria-label="Close menu" className="grid h-11 w-11 place-items-center rounded-full ring-1 ring-sand-300 hover:bg-sand-100">
                <X size={20} aria-hidden />
              </button>
            </div>
            <nav aria-label="Mobile" className="mt-6">
              <p className="px-1 text-xs font-semibold uppercase tracking-[0.14em] text-ink-500">For you</p>
              <ul className="mt-3 grid grid-cols-2 gap-2.5">
                {AUDIENCES.map((a) => (
                  <li key={a.to}>
                    <Link to={a.to} className="flex h-full flex-col gap-3 rounded-2xl bg-surface p-4 ring-1 ring-sand-200">
                      <span className={cn('grid h-9 w-9 place-items-center rounded-xl', a.tone)}><a.icon size={18} aria-hidden /></span>
                      <span className="font-semibold text-ink-900">{a.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <ul className="mt-6 divide-y divide-sand-200 border-y border-sand-200">
                {[
                  ['/site/how-it-works', 'How it works'],
                  ['/site/employers', 'For employers'],
                  ['/site/therapists', 'For therapists'],
                  ['/site/safety', 'Safety and crisis help'],
                ].map(([to, label]) => (
                  <li key={to}>
                    <Link to={to} className="flex items-center justify-between py-4 font-serif text-2xl text-ink-900">
                      {label} <ArrowRight size={18} aria-hidden className="text-ink-500" />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-auto space-y-3 pt-8">
              <Link to="/app/welcome" className="flex h-13 items-center justify-center gap-2 rounded-full bg-sage-700 py-3.5 font-semibold text-white">
                Find your therapist <ArrowRight size={18} aria-hidden />
              </Link>
              <a href={`tel:${BRAND.crisisLine.number}`} className="flex items-center justify-center gap-2 rounded-full bg-clay-50 py-3.5 text-sm font-semibold text-clay-700">
                <Phone size={16} aria-hidden /> In crisis? Call {BRAND.crisisLine.name} {BRAND.crisisLine.number}
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------------ footer */

export function Footer() {
  const toast = useToast()
  const legal = (what: string) => () => toast(`${what} will be published before launch.`)
  const cols: { title: string; links: [string, string][] }[] = [
    { title: 'For you', links: [['/site/families', 'Families'], ['/site/students', 'Students'], ['/site/pride', 'LGBTQIA+'], ['/site/how-it-works', 'How it works']] },
    { title: 'Organisations', links: [['/site/employers', 'Employers'], ['/site/students#campus', 'Colleges'], ['/site/employers#demo', 'Book a demo']] },
    { title: 'Clinicians', links: [['/site/therapists', 'Why join'], ['/site/therapists#verification', 'Verification'], ['/therapist/apply', 'Apply']] },
  ]
  return (
    <footer className="bg-ink-900 px-5 pb-10 pt-20 text-sand-200 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Logo light />
            <p className="mt-5 max-w-sm text-pretty leading-relaxed text-sand-200">
              Verified therapists across India, matched to you with reasons you can read. {BRAND.tagline}
            </p>
            <a href={`tel:${BRAND.crisisLine.number}`} className="mt-8 flex max-w-sm items-center gap-4 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10 transition-colors hover:bg-white/10">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-clay-500 text-white"><Phone size={18} aria-hidden /></span>
              <span>
                <span className="block text-sm text-sand-200">Thinking of harming yourself? Free, 24/7</span>
                <span className="text-lg font-semibold text-white">{BRAND.crisisLine.name} {BRAND.crisisLine.number}</span>
              </span>
            </a>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {cols.map((c) => (
              <div key={c.title}>
                <p className="text-sm font-semibold text-white">{c.title}</p>
                <ul className="mt-4 space-y-3">
                  {c.links.map(([to, label]) => (
                    <li key={to}><Link to={to} className="text-sand-200 transition-colors hover:text-white">{label}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-16 flex flex-col gap-6 border-t border-white/10 pt-8 text-sm text-sand-300 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {BRAND.name} Health (working name). Prototype for portfolio: all people fictional.</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {['Privacy policy', 'Terms', 'Grievance officer', 'Clinical governance'].map((l) => (
              <li key={l}><button onClick={legal(l)} className="transition-colors hover:text-white">{l}</button></li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  )
}
