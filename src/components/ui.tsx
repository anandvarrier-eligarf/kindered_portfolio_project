import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import { BadgeCheck, Baby, Briefcase, GraduationCap, Rainbow } from 'lucide-react'
import type { Therapist } from '../data/types'
import { tint } from '../theme/tone'

// Teach tailwind-merge about our custom shadow tokens so later classes win cleanly.
const twMerge = extendTailwindMerge({ extend: { classGroups: { shadow: [{ shadow: ['soft', 'lift'] }] } } })
export const cn = (...v: ClassValue[]) => twMerge(clsx(v))

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

export function Button({
  variant = 'primary', size = 'md', className, block, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size; block?: boolean }) {
  return (
    <button
      className={cn(
        // k-btn / k-btn-<variant> are hooks for the visual-direction themes (src/theme/themes.css).
        `k-btn k-btn-${variant} inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 ease-[var(--ease-calm)] disabled:cursor-not-allowed disabled:opacity-40 active:scale-[0.98]`,
        {
          primary: 'bg-sage-700 text-white hover:bg-sage-900 shadow-soft',
          secondary: 'bg-surface text-ink-900 ring-1 ring-sand-300 hover:bg-sand-50',
          ghost: 'text-ink-700 hover:bg-sand-100',
          danger: 'bg-danger text-white hover:brightness-95',
        }[variant],
        { sm: 'h-9 px-4 text-sm', md: 'h-11 px-5 text-[15px]', lg: 'h-13 px-6 text-base py-3.5' }[size],
        block && 'w-full',
        className,
      )}
      {...props}
    />
  )
}

export function Chip({
  selected, children, className, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { selected?: boolean }) {
  return (
    <button
      aria-pressed={selected}
      className={cn(
        'k-chip inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium ring-1 transition-colors',
        selected ? 'bg-sage-700 text-white ring-sage-700' : 'bg-surface text-ink-700 ring-sand-300 hover:bg-sand-50',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('k-card rounded-2xl bg-surface shadow-soft ring-1 ring-sand-200/70', className)} {...props} />
}

export function Avatar({ name, hue, size = 56, className }: { name: string; hue: number; size?: number; className?: string }) {
  const initials = name.replace('Dr. ', '').split(' ').map((p) => p[0]).slice(0, 2).join('')
  return (
    <div
      aria-hidden
      className={cn('grid shrink-0 place-items-center rounded-full font-serif font-medium text-ink-900', className)}
      style={{
        width: size, height: size, fontSize: size * 0.36,
        // tint() is plain hsl() unless a dark theme sets --k-tint-* (src/theme/tone.ts).
        background: `radial-gradient(circle at 30% 25%, ${tint(hue, 55, 88)}, ${tint(hue + 25, 38, 74)})`,
      }}
    >
      {initials}
    </div>
  )
}

const BADGE_META = {
  affirming: { label: 'Queer-affirmative', icon: Rainbow, cls: 'bg-pride-soft text-pride' },
  child: { label: 'Child specialist', icon: Baby, cls: 'bg-family-soft text-family' },
  workplace: { label: 'Workplace', icon: Briefcase, cls: 'bg-work-soft text-work' },
  campus: { label: 'Student-friendly', icon: GraduationCap, cls: 'bg-campus-soft text-campus' },
} as const

export function TherapistBadge({ kind }: { kind: Therapist['badges'][number] }) {
  const m = BADGE_META[kind]
  const Icon = m.icon
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold', m.cls)}>
      <Icon size={13} /> {m.label}
    </span>
  )
}

export function VerifiedTick() {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-sage-600">
      <BadgeCheck size={14} /> Verified
    </span>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between">
      <h2 className="text-lg font-semibold text-ink-900">{children}</h2>
      {action}
    </div>
  )
}

export function rupees(n: number) {
  return `\u20B9${n.toLocaleString('en-IN')}`
}
