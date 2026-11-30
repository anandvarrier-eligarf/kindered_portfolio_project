/**
 * Signature touches per visual direction. Every component renders nothing (or exactly the
 * current markup) under 'sage', so the baseline is unchanged.
 *   Letters: <Underline>, <MarginNote>
 *   Dusk:    <Glow>
 *   Block:   <Motif>, <MotifStamp>, <MotifStrip>, <MotifConfetti>, <StampCheck>
 */
import { useMemo, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Check } from 'lucide-react'
import { cn } from '../components/ui'
import { useTheme } from './context'

const EASE = [0.22, 1, 0.36, 1] as const

/* ------------------------------------------------------------------ Letters */

/**
 * Vermilion hand-drawn underline that "writes on" under a key word (Letters only).
 * Other themes render `fallbackClassName` on a plain span, or the children untouched.
 */
export function Underline({ children, className, fallbackClassName, lead }: {
  children: ReactNode; className?: string; fallbackClassName?: string
  /** Text before the underlined word, inside the same styled span (keeps multi-word phrases on one element). */
  lead?: ReactNode
}) {
  const { theme } = useTheme()
  const reduce = useReducedMotion()
  if (theme !== 'letters') return fallbackClassName ? <span className={fallbackClassName}>{lead}{children}</span> : <>{lead}{children}</>
  if (lead) return <span className={className}>{lead}<Underline>{children}</Underline></span>
  return (
    <span className={cn('relative inline-block', className)}>
      {children}
      <svg aria-hidden viewBox="0 0 200 14" preserveAspectRatio="none" className="pointer-events-none absolute -bottom-[0.14em] -left-[2%] h-[0.34em] w-[104%] overflow-visible">
        <motion.path
          d="M3 9.5 C 38 4, 78 12.5, 118 7.5 S 172 4.5, 197 8"
          fill="none" stroke="var(--color-clay-500)" strokeLinecap="round" vectorEffect="non-scaling-stroke"
          style={{ strokeWidth: 'max(2.5px, 0.075em)' }}
          initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }}
          transition={{ duration: 0.55, delay: 0.35, ease: EASE }}
        />
      </svg>
    </span>
  )
}

/** A short handwritten note in the margin, with a small ink arrow (Letters only, max 1-2 per screen). */
export function MarginNote({ children, className, arrow = 'down-left' }: { children: ReactNode; className?: string; arrow?: 'down-left' | 'down-right' | 'left' }) {
  const { theme } = useTheme()
  if (theme !== 'letters') return null
  const arrowSvg = (
    <svg aria-hidden viewBox="0 0 40 28" className={cn('h-6 w-9 shrink-0 text-clay-500', arrow === 'down-right' && '-scale-x-100', arrow === 'left' && 'rotate-[60deg]')} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M36 4 C 26 4, 12 8, 7 22" />
      <path d="M3.5 15.5 L 7 22.5 L 13.5 19" />
    </svg>
  )
  return (
    <motion.p
      initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.5, ease: EASE }}
      className={cn('k-hand flex items-end gap-1 text-[21px] leading-[1.05] text-clay-700', className)}
    >
      {arrow !== 'down-right' && arrowSvg}
      <span className="-rotate-2 pb-1">{children}</span>
      {arrow === 'down-right' && arrowSvg}
    </motion.p>
  )
}

/* ------------------------------------------------------------------ Dusk */

/** A marigold lamp glow behind the most important element on a screen (Dusk only). */
export function Glow({ children, className }: { children: ReactNode; className?: string }) {
  const { theme } = useTheme()
  if (theme !== 'dusk') return <>{children}</>
  return (
    <div className={cn('relative grid', className)}>
      <span aria-hidden className="k-glow pointer-events-none absolute -inset-8 -z-0 rounded-[48px]" />
      <div className="relative grid">{children}</div>
    </div>
  )
}

/* ------------------------------------------------------------------ Block print */

export type MotifKind = 'flower' | 'marigold' | 'star' | 'lotus' | 'vine'

const INDIGO = '#2D3A8C'
const GERU = '#C2502F'
const HALDI = '#E0A526'
const HALDI_DEEP = '#C98A10'
const ROSE = '#C0577E'
const LEAF = '#4C7A3F'
const COTTON = '#FBF3E4'

/** Tiny cotton-coloured gaps that make a print look hand-stamped. */
function Speckle({ seed }: { seed: number }) {
  const dots = [[0.31, 0.27], [0.66, 0.38], [0.42, 0.7], [0.72, 0.68], [0.22, 0.55]]
  return (
    <g fill={COTTON} opacity="0.85">
      {dots.map(([x, y], i) => <circle key={i} cx={(x * 48 + seed * 3) % 44 + 2} cy={(y * 48 + seed * 5) % 44 + 2} r={i % 2 ? 0.8 : 0.55} />)}
    </g>
  )
}

const PETAL = 'M24 23 C 16.5 16, 18 5.5, 24 4 C 30 5.5, 31.5 16, 24 23 Z'

/** The raw motif artwork (always renders; use <Motif> for the Block-only version). */
export function MotifArt({ kind, size = 32, className }: { kind: MotifKind; size?: number; className?: string }) {
  const body = {
    flower: (
      <>
        {[0, 90, 180, 270].map((r) => <path key={r} d={PETAL} fill={INDIGO} transform={`rotate(${r} 24 24)`} />)}
        {[45, 135, 225, 315].map((r) => <circle key={r} cx="24" cy="11" r="2.2" fill={INDIGO} transform={`rotate(${r} 24 24)`} />)}
        <circle cx="24" cy="24" r="5.2" fill={GERU} />
        <circle cx="24" cy="24" r="1.6" fill={COTTON} />
      </>
    ),
    marigold: (
      <>
        {Array.from({ length: 14 }).map((_, i) => <circle key={i} cx="24" cy="9.5" r="5.4" fill={HALDI} transform={`rotate(${(i * 360) / 14} 24 24)`} />)}
        {Array.from({ length: 9 }).map((_, i) => <circle key={i} cx="24" cy="16" r="4.2" fill={HALDI_DEEP} transform={`rotate(${(i * 360) / 9 + 20} 24 24)`} />)}
        <circle cx="24" cy="24" r="4.6" fill={GERU} />
      </>
    ),
    star: (
      <>
        <rect x="11" y="11" width="26" height="26" rx="1.5" fill={INDIGO} />
        <rect x="11" y="11" width="26" height="26" rx="1.5" fill={INDIGO} transform="rotate(45 24 24)" />
        <circle cx="24" cy="24" r="6.5" fill={COTTON} />
        <circle cx="24" cy="24" r="3" fill={GERU} />
      </>
    ),
    lotus: (
      <>
        <path d="M24 38 C 14 30, 15 16, 24 7 C 33 16, 34 30, 24 38 Z" fill={ROSE} />
        <path d="M23 38 C 13 37, 5 29, 4 19 C 13 20, 20 27, 23 38 Z" fill={ROSE} opacity="0.85" />
        <path d="M25 38 C 35 37, 43 29, 44 19 C 35 20, 28 27, 25 38 Z" fill={ROSE} opacity="0.85" />
        <path d="M24 31 C 21 26, 21 20, 24 15 C 27 20, 27 26, 24 31 Z" fill={COTTON} opacity="0.55" />
        <path d="M9 42 H 39" stroke={ROSE} strokeWidth="2.4" strokeLinecap="round" />
      </>
    ),
    vine: (
      <>
        <path d="M6 40 C 16 34, 18 22, 26 16 S 38 8, 43 6" fill="none" stroke={LEAF} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M15 33 C 9 31, 7 25, 9 21 C 14 23, 16 28, 15 33 Z" fill={LEAF} />
        <path d="M21 24 C 23 17, 29 15, 32 17 C 30 22, 25 25, 21 24 Z" fill={LEAF} />
        <path d="M29 14 C 26 9, 28 4, 31 3 C 34 7, 32 12, 29 14 Z" fill={LEAF} />
        <path d="M36 10 C 39 13, 43 13, 45 11 C 42 8, 38 8, 36 10 Z" fill={LEAF} />
      </>
    ),
  }[kind]
  return (
    <svg aria-hidden viewBox="0 0 48 48" width={size} height={size} className={className}>
      {body}
      <Speckle seed={kind.length} />
    </svg>
  )
}

/** A motif that only appears in Block print. */
export function Motif(props: { kind: MotifKind; size?: number; className?: string }) {
  const { theme } = useTheme()
  if (theme !== 'block') return null
  return <MotifArt {...props} />
}

/** A small rotated sticker stamped onto a card corner (Block print only). Parent should be `relative`. */
export function MotifStamp({ kind, size = 30, className, rotate = -2 }: { kind: MotifKind; size?: number; className?: string; rotate?: number }) {
  const { theme } = useTheme()
  const reduce = useReducedMotion()
  if (theme !== 'block') return null
  return (
    <motion.span
      aria-hidden className={cn('pointer-events-none absolute', className)}
      initial={reduce ? false : { scale: 1.15, opacity: 0, rotate }} animate={{ scale: [1.15, 0.96, 1], opacity: 1, rotate }}
      transition={{ duration: 0.28, delay: 0.25 }}
    >
      <MotifArt kind={kind} size={size} />
    </motion.span>
  )
}

const STRIP: MotifKind[] = ['flower', 'marigold', 'star', 'lotus', 'vine']

/** A stamped border of repeated motifs, used under page headers (Block print only). */
export function MotifStrip({ className, count = 10, size = 18 }: { className?: string; count?: number; size?: number }) {
  const { theme } = useTheme()
  if (theme !== 'block') return null
  return (
    <div aria-hidden className={cn('flex items-center gap-2.5 overflow-hidden', className)}>
      {Array.from({ length: count }).map((_, i) => (
        <span key={i} style={{ transform: `rotate(${((i * 37) % 5) - 2}deg)` }} className="shrink-0">
          <MotifArt kind={STRIP[i % STRIP.length]} size={size} />
        </span>
      ))}
      <span className="h-[2px] flex-1 rounded-full bg-ink-900/80" />
    </div>
  )
}

/** Motif confetti that bursts once from the centre of its (relative) parent (Block print only). */
export function MotifConfetti({ count = 18 }: { count?: number }) {
  const { theme } = useTheme()
  const reduce = useReducedMotion()
  const bits = useMemo(() => Array.from({ length: count }).map((_, i) => {
    const a = (i / count) * Math.PI * 2 + (i % 3) * 0.21
    const d = 95 + ((i * 53) % 70)
    return { kind: STRIP[i % STRIP.length], x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8 - 10, r: ((i * 47) % 90) - 45, s: 16 + ((i * 7) % 12), delay: (i % 6) * 0.03 }
  }), [count])
  if (theme !== 'block' || reduce) return null
  return (
    <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-0 w-0">
      {bits.map((b, i) => (
        <motion.span
          key={i} className="absolute -ml-3 -mt-3"
          initial={{ x: 0, y: 0, scale: 0.3, opacity: 0, rotate: 0 }}
          animate={{ x: b.x, y: [0, b.y, b.y + 40], scale: 1, opacity: [0, 1, 1, 0], rotate: b.r }}
          transition={{ duration: 1.8, delay: 0.2 + b.delay, ease: 'easeOut', times: [0, 0.35, 1] }}
        >
          <MotifArt kind={b.kind} size={b.s} />
        </motion.span>
      ))}
    </span>
  )
}

/** Scalloped success stamp with a "stamp" bounce (Block print). */
export function StampCheck({ size = 112 }: { size?: number }) {
  const reduce = useReducedMotion()
  const bumps = 18
  return (
    <motion.span
      className="relative grid place-items-center" style={{ width: size, height: size }}
      initial={reduce ? false : { scale: 1.15, opacity: 0, rotate: -6 }} animate={{ scale: [1.15, 0.95, 1], opacity: 1, rotate: -3 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      <svg aria-hidden viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
        <g fill="var(--color-sage-700)">
          <circle cx="50" cy="50" r="42" />
          {Array.from({ length: bumps }).map((_, i) => <circle key={i} cx="50" cy="8.5" r="7" transform={`rotate(${(i * 360) / bumps} 50 50)`} />)}
        </g>
        <circle cx="50" cy="50" r="36" fill="none" stroke={COTTON} strokeWidth="1.5" strokeDasharray="3 3" />
        <Speckle seed={4} />
      </svg>
      <Check size={size * 0.36} strokeWidth={3} className="relative text-white" />
    </motion.span>
  )
}

/** Entry point to motif mapping (Block print). */
export const ENTRY_MOTIF = { direct: 'flower', family: 'marigold', campus: 'star', work: 'vine', pride: 'lotus' } as const satisfies Record<string, MotifKind>
