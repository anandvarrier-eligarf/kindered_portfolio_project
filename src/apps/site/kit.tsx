import { createContext, useCallback, useContext, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, CircleCheck, Minus, Plus } from 'lucide-react'
import { Avatar, cn } from '../../components/ui'
import type { Therapist } from '../../data/types'

export const EASE = [0.22, 1, 0.36, 1] as const

/** `?static` renders entrance animations in their final state (for headless screenshots). */
const STATIC = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('static')
export function useCalm() {
  const reduce = useReducedMotion()
  return STATIC || !!reduce
}

/* ------------------------------------------------------------------ layout */

export function Section({
  id, className, inner, children, labelledBy,
}: { id?: string; className?: string; inner?: string; children: ReactNode; labelledBy?: string }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cn('scroll-mt-24 px-5 py-20 sm:px-8 sm:py-28', className)}>
      <div className={cn('mx-auto max-w-6xl', inner)}>{children}</div>
    </section>
  )
}

export function Eyebrow({ children, tone = 'text-clay-700', className }: { children: ReactNode; tone?: string; className?: string }) {
  return (
    <p className={cn('mb-4 inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em]', tone, className)}>
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </p>
  )
}

/** Large editorial serif headline. `as` lets pages keep a correct heading outline. */
export function Display({
  as: Tag = 'h2', id, className, children,
}: { as?: 'h1' | 'h2' | 'h3'; id?: string; className?: string; children: ReactNode }) {
  return (
    <Tag id={id} className={cn('site-display text-balance font-serif font-normal leading-[1.04] text-ink-900', className)}>
      {children}
    </Tag>
  )
}

export function Lede({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('text-pretty text-lg leading-relaxed text-ink-700 sm:text-xl', className)}>{children}</p>
}

/* ------------------------------------------------------------------ motion */

export function Reveal({
  children, delay = 0, y = 22, className, as = 'div',
}: { children: ReactNode; delay?: number; y?: number; className?: string; as?: 'div' | 'li' }) {
  const reduce = useCalm()
  const Comp = as === 'li' ? motion.li : motion.div
  return (
    <Comp
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -60px 0px' }}
      transition={{ duration: 0.8, ease: EASE, delay }}
    >
      {children}
    </Comp>
  )
}

/* ------------------------------------------------------------------ buttons */

type LinkVariant = 'primary' | 'secondary' | 'light' | 'outline-light' | 'clay'

const LINK_STYLES: Record<LinkVariant, string> = {
  primary: 'bg-sage-700 text-white shadow-soft hover:bg-sage-900',
  secondary: 'bg-surface text-ink-900 ring-1 ring-sand-300 hover:bg-sand-50',
  light: 'bg-canvas text-ink-900 hover:bg-white',
  'outline-light': 'text-white ring-1 ring-white/50 hover:bg-white/10',
  clay: 'bg-clay-700 text-white hover:brightness-110',
}

export function CTA({
  to, href, variant = 'primary', children, className, size = 'lg', arrow = true,
}: {
  to?: string; href?: string; variant?: LinkVariant; children: ReactNode; className?: string; size?: 'md' | 'lg'; arrow?: boolean
}) {
  const cls = cn(
    `k-btn k-btn-${variant} group inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 ease-[var(--ease-calm)] active:scale-[0.98]`,
    size === 'lg' ? 'h-13 px-7 py-3.5 text-base' : 'h-11 px-5 text-[15px]',
    LINK_STYLES[variant],
    className,
  )
  const inner = (
    <>
      {children}
      {arrow && <ArrowRight size={18} aria-hidden className="transition-transform duration-300 group-hover:translate-x-0.5" />}
    </>
  )
  if (href) return <a href={href} className={cls}>{inner}</a>
  return <Link to={to ?? '/site'} className={cls}>{inner}</Link>
}

/* ------------------------------------------------------------------ FAQ */

export function FAQ({ items }: { items: { q: string; a: ReactNode }[] }) {
  const [open, setOpen] = useState<number | null>(0)
  const base = useId()
  return (
    <div className="divide-y divide-sand-300 border-y border-sand-300">
      {items.map((it, i) => {
        const isOpen = open === i
        const btnId = `${base}-q${i}`
        const panelId = `${base}-a${i}`
        return (
          <div key={it.q}>
            <h3>
              <button
                id={btnId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-6 py-6 text-left text-lg font-semibold text-ink-900 transition-colors hover:text-sage-700 sm:text-xl"
              >
                <span className="text-pretty">{it.q}</span>
                <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 transition-colors', isOpen ? 'bg-sage-700 text-white ring-sage-700' : 'text-ink-700 ring-sand-300')}>
                  {isOpen ? <Minus size={16} aria-hidden /> : <Plus size={16} aria-hidden />}
                </span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={btnId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  className="overflow-hidden"
                >
                  <div className="max-w-3xl pb-7 pr-12 text-[17px] leading-relaxed text-ink-700">{it.a}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}

/* ------------------------------------------------------------------ toast */

const ToastCtx = createContext<(msg: string) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const show = useCallback((m: string) => {
    setMsg(m)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMsg(null), 3600)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex justify-center px-4">
        <AnimatePresence>
          {msg && (
            <motion.div
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-full bg-ink-900 px-5 py-3 text-sm font-medium text-white shadow-lift"
            >
              <CircleCheck size={16} className="text-sage-200" aria-hidden /> {msg}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}

/* ------------------------------------------------------------------ therapist bits */

export function TherapistMini({ t, note, className }: { t: Therapist; note?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col rounded-3xl bg-surface p-6 shadow-soft ring-1 ring-sand-200/70', className)}>
      <div className="flex items-center gap-4">
        <Avatar name={t.name} hue={t.hue} size={52} />
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink-900">{t.name}</p>
          <p className="truncate text-sm text-ink-500">{t.title} · {t.pronouns}</p>
        </div>
      </div>
      <p className="mt-5 font-serif text-xl leading-snug text-ink-900">&ldquo;{t.inTheirWords}&rdquo;</p>
      <p className="mt-auto pt-5 text-sm text-ink-500">{t.languages.join(' · ')} · from {inr(t.price)}</p>
      {note && <div className="mt-3 text-sm font-medium text-sage-700">{note}</div>}
    </div>
  )
}

/* ------------------------------------------------------------------ money */

export function inr(n: number) {
  return `\u20B9${Math.round(n).toLocaleString('en-IN')}`
}

/** Indian short form: ₹4.2 L, ₹1.35 Cr */
export function inrShort(n: number) {
  if (n >= 1e7) return `\u20B9${(n / 1e7).toFixed(n >= 1e8 ? 1 : 2).replace(/\.?0+$/, '')} Cr`
  if (n >= 1e5) return `\u20B9${(n / 1e5).toFixed(1).replace(/\.0$/, '')} L`
  return inr(n)
}

/* ------------------------------------------------------------------ CTA band */

export function FinalCTA({
  title, body, primary, secondary,
}: {
  title: ReactNode; body: ReactNode
  primary: { label: string; to: string }
  secondary?: { label: string; to: string }
}) {
  return (
    <section aria-label="Get started" className="site-grain site-grain-light relative overflow-hidden bg-clay-700 px-5 py-24 text-white sm:px-8 sm:py-32">
      <div aria-hidden className="site-morph absolute -right-24 -top-24 h-96 w-96 bg-clay-500/60" />
      <div aria-hidden className="site-morph-slow absolute -bottom-40 -left-20 h-[28rem] w-[28rem] bg-[#7a3a22]" />
      <div aria-hidden className="absolute bottom-16 right-[18%] hidden h-24 w-24 rounded-full ring-1 ring-white/30 md:block" />
      <div className="relative mx-auto max-w-4xl text-center">
        <Reveal>
          <h2 className="site-display text-balance font-serif text-5xl font-normal leading-[1.02] sm:text-7xl">{title}</h2>
          <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-relaxed text-clay-50 sm:text-xl">{body}</p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <CTA to={primary.to} variant="light">{primary.label}</CTA>
            {secondary && <CTA to={secondary.to} variant="outline-light" arrow={false}>{secondary.label}</CTA>}
          </div>
        </Reveal>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ page hero */

export function PageHero({
  eyebrow, eyebrowTone, title, lede, actions, art, bg = 'bg-canvas', note,
}: {
  eyebrow: string; eyebrowTone?: string; title: ReactNode; lede: ReactNode
  actions?: ReactNode; art: ReactNode; bg?: string; note?: ReactNode
}) {
  const reduce = useCalm()
  return (
    <section className={cn('site-grain relative overflow-hidden px-5 pb-20 pt-12 sm:px-8 sm:pb-28 sm:pt-20', bg)}>
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE }}
        >
          <Eyebrow tone={eyebrowTone}>{eyebrow}</Eyebrow>
          <Display as="h1" className="text-[2.75rem] sm:text-6xl lg:text-[4.5rem]">{title}</Display>
          <Lede className="mt-6 max-w-xl">{lede}</Lede>
          {actions && <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">{actions}</div>}
          {note && <div className="mt-6 text-sm text-ink-500">{note}</div>}
        </motion.div>
        <motion.div
          className="relative mx-auto w-full max-w-[17rem] sm:max-w-[24rem] lg:max-w-[30rem]"
          initial={reduce ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, ease: EASE, delay: 0.1 }}
        >
          {art}
        </motion.div>
      </div>
    </section>
  )
}

/** Numbered list of steps with a connecting line. Used on several pages. */
export function Steps({ items, accent = 'bg-sage-700' }: { items: { title: string; body: ReactNode; meta?: string }[]; accent?: string }) {
  return (
    <ol className={cn('relative grid gap-10 md:grid-cols-2', items.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3')}>
      {items.map((s, i) => (
        <Reveal as="li" key={s.title} delay={i * 0.06} className="relative">
          <div className="flex items-center gap-4">
            <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full font-serif text-lg text-white', accent)}>{i + 1}</span>
            <span aria-hidden className="h-px flex-1 bg-sand-300" />
            {s.meta && <span className="text-xs font-semibold uppercase tracking-wider text-ink-500">{s.meta}</span>}
          </div>
          <h3 className="mt-5 text-xl font-semibold text-ink-900">{s.title}</h3>
          <div className="mt-2 text-pretty leading-relaxed text-ink-700">{s.body}</div>
        </Reveal>
      ))}
    </ol>
  )
}

export function Check({ children, tone = 'text-sage-600' }: { children: ReactNode; tone?: string }) {
  return (
    <li className="flex gap-3 text-pretty leading-relaxed text-ink-700">
      <CircleCheck size={20} className={cn('mt-0.5 shrink-0', tone)} aria-hidden />
      <span>{children}</span>
    </li>
  )
}
