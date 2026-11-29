import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CircleAlert, CircleCheck, Info, LoaderCircle, X } from 'lucide-react'
import { Avatar, Button, cn } from '../../components/ui'
import { BRAND } from '../../brand'
import type { Client } from '../../backend/types'

/* ------------------------------------------------------------------ hooks */

/** Re-renders on an interval so countdowns and "now" lines stay live. */
export function useNow(ms = 30_000) {
  const [t, setT] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setT(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return t
}

export function useLocalState<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial
    } catch {
      return initial
    }
  })
  const set = useCallback((next: T) => {
    setV(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* ignore */ }
  }, [key])
  return [v, set] as const
}

export function useEsc(active: boolean, fn: () => void) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); ref.current() } }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])
}

/** Closes a popover on outside click or Esc. */
export function useDismiss<T extends HTMLElement>(open: boolean, close: () => void) {
  const ref = useRef<T>(null)
  useEsc(open, close)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close() }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open, close])
  return ref
}

/* ------------------------------------------------------------------ toast (local to the therapist app) */

type Tone = 'success' | 'info' | 'error'
interface ToastItem { id: number; text: string; tone: Tone; action?: { label: string; onClick: () => void } }
const ToastCtx = createContext<(text: string, opts?: { tone?: Tone; action?: ToastItem['action'] }) => void>(() => {})

export function TherapistToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const seq = useRef(0)
  const push = useCallback((text: string, opts?: { tone?: Tone; action?: ToastItem['action'] }) => {
    const id = ++seq.current
    setItems((xs) => [...xs.slice(-2), { id, text, tone: opts?.tone ?? 'success', action: opts?.action }])
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), opts?.action ? 6500 : 3800)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] flex flex-col items-center gap-2 px-4 md:bottom-6">
        <AnimatePresence>
          {items.map((t) => {
            const Icon = t.tone === 'error' ? CircleAlert : t.tone === 'info' ? Info : CircleCheck
            return (
              <motion.div
                key={t.id} layout
                initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto flex max-w-md items-center gap-3 rounded-xl bg-ink-900 py-2.5 pl-3.5 pr-2 text-sm text-white shadow-lift"
              >
                <Icon size={16} className={t.tone === 'error' ? 'text-clay-100' : t.tone === 'info' ? 'text-campus-soft' : 'text-sage-200'} />
                <span className="min-w-0 flex-1">{t.text}</span>
                {t.action && (
                  <button
                    onClick={() => { t.action!.onClick(); setItems((xs) => xs.filter((x) => x.id !== t.id)) }}
                    className="rounded-lg px-2 py-1 font-semibold text-sage-200 hover:bg-white/10"
                  >{t.action.label}</button>
                )}
                <button aria-label="Dismiss" onClick={() => setItems((xs) => xs.filter((x) => x.id !== t.id))} className="rounded-lg p-1 text-white/60 hover:bg-white/10 hover:text-white"><X size={14} /></button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}

export const useToast = () => useContext(ToastCtx)

/* ------------------------------------------------------------------ overlays */

export function Dialog({ open, onClose, title, description, children, footer, width = 'max-w-lg' }: {
  open: boolean; onClose: () => void; title: ReactNode; description?: ReactNode; children?: ReactNode; footer?: ReactNode; width?: string
}) {
  const id = useId()
  useEsc(open, onClose)
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-end justify-center bg-ink-900/40 sm:items-center sm:p-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div
            role="dialog" aria-modal aria-labelledby={id}
            className={cn('flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-surface shadow-lift sm:rounded-2xl', width)}
            initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-sand-200 px-5 py-4">
              <div className="min-w-0">
                <h2 id={id} className="text-base font-semibold text-ink-900">{title}</h2>
                {description && <p className="mt-0.5 text-sm text-ink-500">{description}</p>}
              </div>
              <button onClick={onClose} aria-label="Close" className="-mr-1 rounded-lg p-1.5 text-ink-500 hover:bg-sand-100"><X size={18} /></button>
            </div>
            {children && <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>}
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-sand-200 px-5 py-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Confirm({ open, onClose, onConfirm, title, body, confirmLabel = 'Confirm', danger, children }: {
  open: boolean; onClose: () => void; onConfirm: () => Promise<void> | void; title: string; body?: ReactNode; confirmLabel?: string; danger?: boolean; children?: ReactNode
}) {
  const [busy, setBusy] = useState(false)
  return (
    <Dialog open={open} onClose={() => !busy && onClose()} title={title} description={body}
      footer={<>
        <Button variant="ghost" size="sm" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button variant={danger ? 'danger' : 'primary'} size="sm" disabled={busy}
          onClick={async () => { setBusy(true); try { await onConfirm() } finally { setBusy(false) } }}>
          {busy && <Spinner />} {confirmLabel}
        </Button>
      </>}>
      {children}
    </Dialog>
  )
}

export function Drawer({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  const id = useId()
  useEsc(open, onClose)
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 bg-ink-900/25" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.aside
            role="dialog" aria-modal aria-labelledby={id}
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-surface shadow-lift"
            initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-sand-200 px-5 py-3.5">
              <h2 id={id} className="min-w-0 truncate text-sm font-semibold text-ink-900">{title}</h2>
              <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-ink-500 hover:bg-sand-100"><X size={18} /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
            {footer && <div className="border-t border-sand-200 px-5 py-3">{footer}</div>}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/* ------------------------------------------------------------------ small pieces */

export function Spinner({ size = 15, className }: { size?: number; className?: string }) {
  return <LoaderCircle size={size} className={cn('animate-spin', className)} aria-hidden />
}

export function PageHeader({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-serif text-2xl text-ink-900 md:text-[28px]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-ink-500">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({ title, action, children, className, bodyClass }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cn('rounded-xl bg-surface ring-1 ring-sand-200', className)}>
      {title && (
        <div className="flex items-center justify-between gap-2 border-b border-sand-200/80 px-4 py-2.5">
          <h2 className="text-[13px] font-semibold uppercase tracking-wide text-ink-500">{title}</h2>
          {action}
        </div>
      )}
      <div className={cn('p-4', bodyClass)}>{children}</div>
    </section>
  )
}

const PILL = {
  neutral: 'bg-sand-100 text-ink-700',
  sage: 'bg-sage-50 text-sage-700',
  warning: 'bg-family-soft text-[#8a5a12]',
  danger: 'bg-danger-soft text-danger',
  campus: 'bg-campus-soft text-campus',
  pride: 'bg-pride-soft text-pride',
  family: 'bg-family-soft text-[#8a5a12]',
} as const
export type PillTone = keyof typeof PILL

export function Pill({ tone = 'neutral', children, className }: { tone?: PillTone; children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold', PILL[tone], className)}>{children}</span>
}

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-40', on ? 'bg-sage-600' : 'bg-sand-300')}>
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 34 }}
        className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-soft', on ? 'right-0.5' : 'left-0.5')} />
    </button>
  )
}

export function Segmented<T extends string>({ value, onChange, options, size = 'md' }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; size?: 'sm' | 'md' }) {
  return (
    <div role="tablist" className="inline-flex rounded-lg bg-sand-100 p-0.5">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={cn('rounded-md font-semibold transition-colors', size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
            value === o.value ? 'bg-surface text-ink-900 shadow-soft' : 'text-ink-500 hover:text-ink-900')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      <span className="grid h-11 w-11 place-items-center rounded-full bg-sand-100 text-ink-500">{icon}</span>
      <p className="mt-3 font-semibold text-ink-900">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-ink-500">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-ink-700">{label}</label>
      {children}
      {error ? <p className="mt-1 text-xs font-medium text-danger">{error}</p> : hint ? <p className="mt-1 text-xs text-ink-500">{hint}</p> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ app-wide bits */

export const AuthCtx = createContext<{ signedIn: boolean; setSignedIn: (v: boolean) => void }>({ signedIn: true, setSignedIn: () => {} })
export const useAuth = () => useContext(AuthCtx)

export function clientHue(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360
  return h
}

export function ClientAvatar({ c, size = 36, className }: { c: Client; size?: number; className?: string }) {
  return <Avatar name={(c.entry === 'family' && c.childName) || c.name || 'Client'} hue={clientHue(c.name)} size={size} className={className} />
}

export function TherapistLogo({ compact }: { compact?: boolean }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <span className="relative grid h-7 w-7 shrink-0 place-items-center">
        <span className="absolute inset-0 rounded-full bg-sage-200" />
        <span className="absolute inset-[5px] rounded-full bg-sage-600" />
        <span className="absolute inset-[10px] rounded-full bg-sand-50" />
      </span>
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block font-serif text-lg text-ink-900">{BRAND.name}</span>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">for clinicians</span>
        </span>
      )}
    </span>
  )
}

export const RISK_META: Record<Client['risk'], { label: string; tone: PillTone }> = {
  none: { label: 'No risk noted', tone: 'neutral' },
  low: { label: 'Low risk', tone: 'sage' },
  elevated: { label: 'Elevated risk', tone: 'warning' },
  high: { label: 'High risk', tone: 'danger' },
}

export const ENTRY_META: Record<Client['entry'], { label: string; tone: PillTone }> = {
  direct: { label: 'Direct', tone: 'neutral' },
  family: { label: 'Family', tone: 'family' },
  campus: { label: 'Campus', tone: 'campus' },
  pride: { label: 'Pride', tone: 'pride' },
  work: { label: 'Work', tone: 'sage' },
}

/** Block colours for the calendar, by mode (intro calls get their own colour). */
export const MODE_META = {
  video: { label: 'Video', block: 'bg-sage-50 ring-sage-200 text-sage-900', bar: 'bg-sage-500', dot: 'bg-sage-500' },
  audio: { label: 'Audio', block: 'bg-campus-soft ring-campus/25 text-[#2b3f78]', bar: 'bg-campus', dot: 'bg-campus' },
  chat: { label: 'Chat', block: 'bg-pride-soft ring-pride/25 text-[#4f2f7a]', bar: 'bg-pride', dot: 'bg-pride' },
  intro: { label: 'Intro call', block: 'bg-family-soft ring-family/30 text-[#6e4510]', bar: 'bg-family', dot: 'bg-family' },
} as const

export const STATUS_META: Record<'confirmed' | 'completed' | 'cancelled' | 'no-show', { label: string; tone: PillTone }> = {
  confirmed: { label: 'Confirmed', tone: 'sage' },
  completed: { label: 'Completed', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  'no-show': { label: 'No-show', tone: 'warning' },
}

export const inputCls = 'h-10 w-full rounded-lg bg-surface px-3 text-sm text-ink-900 outline-none ring-1 ring-sand-300 transition placeholder:text-ink-500/70 focus:ring-2 focus:ring-sage-500'
export const textareaCls = 'w-full rounded-lg bg-surface px-3 py-2 text-sm leading-relaxed text-ink-900 outline-none ring-1 ring-sand-300 transition placeholder:text-ink-500/70 focus:ring-2 focus:ring-sage-500'

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded border border-sand-300 bg-sand-50 px-1.5 py-px font-sans text-[11px] font-semibold text-ink-500">{children}</kbd>
}
