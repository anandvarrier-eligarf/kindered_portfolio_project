import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Ellipsis } from 'lucide-react'
import { Card, cn } from '../../components/ui'

/** Empty state with a soft, illustration-like composition and one clear next action. */
export function EmptyState({ icon: Icon, title, body, action, tone = 'sage', className }: {
  icon: typeof Ellipsis; title: string; body?: ReactNode; action?: ReactNode; tone?: 'sage' | 'clay' | 'sand'; className?: string
}) {
  const t = {
    sage: ['bg-sage-50', 'bg-sage-100', 'bg-sage-200', 'text-sage-700'],
    clay: ['bg-clay-50', 'bg-clay-100', 'bg-family-soft', 'text-clay-700'],
    sand: ['bg-sand-100', 'bg-sand-200', 'bg-sage-100', 'text-ink-700'],
  }[tone]
  return (
    <Card className={cn('k-empty flex flex-col items-center px-6 py-10 text-center', className)}>
      <div className="relative h-24 w-32" aria-hidden>
        <span className={cn('absolute left-2 top-4 h-16 w-16 rounded-full', t[0])} />
        <span className={cn('absolute right-3 top-0 h-12 w-12 rounded-full', t[1])} />
        <span className={cn('absolute bottom-0 right-8 h-6 w-6 rounded-full', t[2])} />
        <span className={cn('absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl bg-surface shadow-soft', t[3])}>
          <Icon size={24} />
        </span>
      </div>
      <p className="mt-5 font-semibold text-ink-900">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-ink-500">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </Card>
  )
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-sage-500' : 'bg-sand-300')}
    >
      <span className={cn('absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all', on ? 'left-6' : 'left-1')} />
    </button>
  )
}

export interface MenuItem { label: string; icon?: typeof Ellipsis; onClick: () => void; danger?: boolean }

/** Small overflow menu. Esc and outside click close it. */
export function Menu({ items, label = 'More actions', className }: { items: MenuItem[]; label?: string; className?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown) }
  }, [open])
  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        onClick={() => setOpen((o) => !o)} aria-label={label} aria-haspopup="menu" aria-expanded={open}
        className="grid h-9 w-9 place-items-center rounded-full text-ink-700 ring-1 ring-sand-300 hover:bg-sand-50"
      >
        <Ellipsis size={18} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.15 }}
            className="absolute right-0 top-11 z-30 w-56 overflow-hidden rounded-2xl bg-surface py-1.5 shadow-lift ring-1 ring-sand-200"
          >
            {items.map(({ label: l, icon: Icon, onClick, danger }) => (
              <button
                key={l} role="menuitem" onClick={() => { setOpen(false); onClick() }}
                className={cn('flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium hover:bg-sand-50', danger ? 'text-danger' : 'text-ink-900')}
              >
                {Icon && <Icon size={16} className={danger ? 'text-danger' : 'text-ink-500'} />} {l}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function PageTitle({ title, sub, action }: { title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-serif text-3xl text-ink-900">{title}</h1>
        {sub && <p className="mt-1 text-ink-500">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function Pill({ children, tone = 'sand' }: { children: ReactNode; tone?: 'sand' | 'sage' | 'clay' | 'danger' | 'pride' }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', {
      sand: 'bg-sand-100 text-ink-700', sage: 'bg-sage-50 text-sage-700', clay: 'bg-clay-50 text-clay-700',
      danger: 'bg-danger-soft text-danger', pride: 'bg-pride-soft text-pride',
    }[tone])}
    >
      {children}
    </span>
  )
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
          <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill={i <= value ? 'var(--color-family)' : 'var(--color-sand-200)'} />
        </svg>
      ))}
    </span>
  )
}
