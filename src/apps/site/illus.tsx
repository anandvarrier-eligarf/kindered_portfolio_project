import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { BadgeCheck, Clock, Languages } from 'lucide-react'
import { Avatar, cn } from '../../components/ui'
import { useCalm } from './kit'

/**
 * Compositional illustrations for the marketing site. No photos: overlapping
 * circles, morphing blobs and hand-drawn strokes in the product's palette.
 */

/** Deterministic wobbly circle so strokes feel hand-drawn but render identically every time. */
export function wobblyCircle(cx: number, cy: number, r: number, seed = 1, n = 9, wobble = 0.06) {
  const pts: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const j = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453
    const k = 1 + (j - Math.floor(j) - 0.5) * 2 * wobble
    pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k])
  }
  // Catmull-Rom to cubic Bezier, closed, with a small overshoot so the ends cross like a pen stroke.
  const p = (i: number) => pts[(i + n) % n]
  let d = `M ${p(0)[0].toFixed(1)} ${p(0)[1].toFixed(1)}`
  for (let i = 0; i < n + 1; i++) {
    const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2)
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}

function Drawn({ d, className, delay = 0.3, width = 2 }: { d: string; className?: string; delay?: number; width?: number }) {
  const reduce = useCalm()
  return (
    <motion.path
      d={d} fill="none" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" className={className}
      initial={reduce ? false : { pathLength: 0, opacity: 0 }}
      whileInView={{ pathLength: 1, opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 2.2, ease: [0.65, 0, 0.35, 1], delay }}
    />
  )
}

/* ------------------------------------------------------------------ hero */

export function HeroOrb() {
  const reduce = useReducedMotion()
  const [inhale, setInhale] = useState(true)
  useEffect(() => {
    if (reduce) return
    const id = window.setInterval(() => setInhale((v) => !v), 4000)
    return () => window.clearInterval(id)
  }, [reduce])

  const breathe = reduce ? undefined : { scale: [0.9, 1, 0.9] }
  const t = { duration: 8, ease: 'easeInOut' as const, repeat: Infinity }

  return (
    <div className="relative aspect-square w-full" role="img" aria-label="A slowly breathing orb of overlapping sage, clay and gold shapes, with notes showing how a therapist is matched: speaks Tamil, queer-affirmative, available today.">
      {/* ground */}
      <div aria-hidden className="absolute inset-[4%] rounded-full bg-sand-100" />
      <motion.div aria-hidden className="site-morph absolute inset-[10%] bg-sage-200/90" animate={breathe} transition={t} />
      <motion.div
        aria-hidden className="site-morph-slow absolute bottom-[6%] left-[30%] right-[4%] top-[28%] bg-clay-100 mix-blend-multiply"
        animate={reduce ? undefined : { scale: [1, 0.94, 1], x: [0, -6, 0] }} transition={{ ...t, duration: 10 }}
      />
      <motion.div
        aria-hidden className="site-morph absolute bottom-[38%] left-[8%] right-[40%] top-[8%] bg-family-soft mix-blend-multiply"
        animate={reduce ? undefined : { scale: [0.96, 1.03, 0.96], y: [0, 6, 0] }} transition={{ ...t, duration: 12 }}
      />
      {/* hand-drawn rings */}
      <svg aria-hidden viewBox="0 0 400 400" className="site-spin absolute inset-0 h-full w-full">
        <path d={wobblyCircle(200, 200, 186, 3, 11, 0.035)} fill="none" className="stroke-ink-900/25" strokeWidth={1.4} strokeLinecap="round" />
      </svg>
      <svg aria-hidden viewBox="0 0 400 400" className="site-spin-rev absolute inset-0 h-full w-full">
        <path d={wobblyCircle(200, 200, 150, 8, 9, 0.05)} fill="none" className="stroke-clay-500/70" strokeWidth={1.6} strokeDasharray="2 9" strokeLinecap="round" />
      </svg>
      {/* breathing core */}
      <motion.div
        className="absolute inset-[33%] grid place-items-center rounded-full bg-sage-700 shadow-lift"
        animate={reduce ? undefined : { scale: [0.86, 1.04, 0.86] }} transition={t}
      >
        <span aria-hidden className="absolute inset-[14%] rounded-full ring-1 ring-white/25" />
        <span className="relative h-6 overflow-hidden text-center text-[13px] font-semibold uppercase tracking-[0.18em] text-sage-50" aria-hidden>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={inhale ? 'in' : 'out'} className="block"
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.6 }}
            >
              {reduce ? 'breathe' : inhale ? 'breathe in' : 'breathe out'}
            </motion.span>
          </AnimatePresence>
        </span>
      </motion.div>

      {/* matching notes */}
      <FloatNote className="left-[-2%] top-[14%] sm:left-[-6%]" delay={0.5}>
        <Languages size={15} className="text-sage-600" aria-hidden /> Speaks Tamil
      </FloatNote>
      <FloatNote className="right-[-2%] top-[40%] sm:right-[-8%]" delay={0.8} float="2s">
        <BadgeCheck size={15} className="text-pride" aria-hidden /> Queer-affirmative
      </FloatNote>
      <FloatNote className="bottom-[12%] left-[2%] sm:left-[-2%]" delay={1.1} float="4s">
        <Clock size={15} className="text-clay-700" aria-hidden /> Today, 8:30 PM
      </FloatNote>
      <motion.div
        aria-hidden
        className="absolute bottom-[-2%] right-[0%] hidden w-60 rounded-2xl bg-surface/95 p-3.5 shadow-lift ring-1 ring-sand-200 backdrop-blur sm:block"
        initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4, duration: 0.8 }}
      >
        <div className="flex items-center gap-3">
          <Avatar name="Sana Qureshi" hue={280} size={36} />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-ink-900">Sana Qureshi</p>
            <p className="text-xs text-ink-500">96% match</p>
          </div>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-ink-700">
          <b className="font-semibold">Why:</b> works with family conflict and coming out, speaks Hindi.
        </p>
      </motion.div>
    </div>
  )
}

function FloatNote({ children, className, delay, float = '0s' }: { children: React.ReactNode; className?: string; delay: number; float?: string }) {
  const reduce = useCalm()
  return (
    <motion.div
      aria-hidden
      className={cn('absolute', className)}
      initial={reduce ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay, duration: 0.7 }}
    >
      <span className="site-float inline-flex items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-[13px] font-semibold text-ink-900 shadow-lift ring-1 ring-sand-200" style={{ animationDelay: float }}>
        {children}
      </span>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ audience art */

type ArtProps = { className?: string; label?: string }

function Frame({ children, className, label }: ArtProps & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 400 400" className={cn('h-full w-full overflow-visible', className)} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {children}
    </svg>
  )
}

export function FamilyArt({ className, label }: ArtProps) {
  return (
    <Frame className={className} label={label}>
      <circle cx="175" cy="195" r="140" className="fill-family-soft" />
      <circle cx="160" cy="175" r="92" className="fill-family/30" />
      <circle cx="272" cy="262" r="62" className="fill-family" />
      <circle cx="272" cy="262" r="62" className="fill-none stroke-ink-900/20" strokeWidth={1.2} />
      <Drawn d="M 120 300 C 150 360, 250 370, 320 330 S 370 230, 330 190" className="stroke-ink-900" width={2.4} />
      <Drawn d={wobblyCircle(272, 262, 84, 5, 8, 0.07)} className="stroke-family" width={1.6} delay={0.9} />
      <circle cx="105" cy="96" r="9" className="fill-clay-500" />
      <circle cx="338" cy="120" r="5" className="fill-ink-900/50" />
    </Frame>
  )
}

export function CampusArt({ className, label }: ArtProps) {
  return (
    <Frame className={className} label={label}>
      <defs>
        <mask id="moon-cut">
          <rect width="400" height="400" fill="white" />
          <circle cx="262" cy="118" r="62" fill="black" />
        </mask>
      </defs>
      <rect x="20" y="20" width="360" height="360" rx="180" className="fill-campus-soft" />
      <circle cx="230" cy="140" r="70" className="fill-campus" mask="url(#moon-cut)" />
      {[[90, 110, 4], [130, 70, 3], [320, 210, 3.5], [96, 196, 2.5], [300, 70, 2.5]].map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} className="fill-ink-900/60" />
      ))}
      <rect x="92" y="262" width="210" height="34" rx="10" className="fill-clay-500" />
      <rect x="110" y="232" width="190" height="30" rx="10" className="fill-sand-300" />
      <rect x="84" y="296" width="226" height="36" rx="10" className="fill-campus/80" />
      <Drawn d="M 70 350 C 140 330, 260 360, 330 336" className="stroke-ink-900" width={2.2} />
      <Drawn d={wobblyCircle(230, 140, 92, 2, 8, 0.06)} className="stroke-campus" width={1.4} delay={0.8} />
    </Frame>
  )
}

export function PrideArt({ className, label }: ArtProps) {
  const ring = [
    ['fill-pride', 130, 170],
    ['fill-clay-500', 200, 128],
    ['fill-family', 270, 170],
    ['fill-sage-500', 252, 250],
    ['fill-campus', 148, 250],
  ] as const
  return (
    <Frame className={className} label={label}>
      <circle cx="200" cy="200" r="170" className="fill-pride-soft" />
      <g style={{ mixBlendMode: 'multiply' }}>
        {ring.map(([cls, x, y]) => (
          <circle key={cls} cx={x} cy={y} r="74" className={cls} opacity={0.42} />
        ))}
      </g>
      <circle cx="200" cy="200" r="34" className="fill-canvas" />
      <Drawn d={wobblyCircle(200, 200, 150, 4, 10, 0.04)} className="stroke-ink-900" width={1.8} />
      <Drawn d="M 186 200 C 192 186, 210 186, 214 200" className="stroke-pride" width={2.4} delay={1.4} />
    </Frame>
  )
}

export function WorkArt({ className, label }: ArtProps) {
  const cells: [number, number][] = []
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) cells.push([60 + c * 48, 60 + r * 48])
  return (
    <Frame className={className} label={label}>
      <rect x="28" y="28" width="344" height="344" rx="48" className="fill-work-soft" />
      {cells.map(([x, y], i) => {
        const inGroup = x >= 108 && x <= 252 && y >= 156 && y <= 252
        return <rect key={i} x={x} y={y} width="36" height="36" rx="18" className={inGroup ? 'fill-sage-500' : 'fill-sand-50'} opacity={inGroup ? 0.9 : 1} />
      })}
      <rect x="98" y="146" width="200" height="152" rx="40" className="fill-none stroke-ink-900" strokeWidth={2} strokeDasharray="1 8" strokeLinecap="round" />
      <Drawn d="M 300 300 C 330 320, 350 340, 356 364" className="stroke-clay-500" width={2.4} delay={1} />
      <circle cx="356" cy="364" r="7" className="fill-clay-500" />
    </Frame>
  )
}

export function TherapistArt({ className, label }: ArtProps) {
  return (
    <Frame className={className} label={label}>
      <circle cx="200" cy="210" r="160" className="fill-sage-50" />
      <circle cx="140" cy="200" r="78" className="fill-sage-500" />
      <circle cx="270" cy="220" r="62" className="fill-clay-100" />
      <circle cx="270" cy="220" r="62" className="fill-none stroke-clay-500" strokeWidth={1.4} />
      <Drawn d="M 160 110 C 190 70, 250 80, 270 130" className="stroke-ink-900" width={2.2} />
      <Drawn d="M 120 320 C 170 350, 240 350, 300 310" className="stroke-ink-900/60" width={1.8} delay={0.9} />
      <path d="M 300 80 C 330 60, 352 80, 344 110 C 320 112, 300 100, 300 80 Z" className="fill-sage-200" />
    </Frame>
  )
}

export function SafetyArt({ className, label }: ArtProps) {
  return (
    <Frame className={className} label={label}>
      {[170, 132, 96].map((r, i) => (
        <circle key={r} cx="200" cy="200" r={r} className={['fill-clay-50', 'fill-clay-100', 'fill-clay-500'][i]} />
      ))}
      <Drawn d={wobblyCircle(200, 200, 190, 6, 10, 0.035)} className="stroke-clay-700" width={1.6} />
      <circle cx="200" cy="200" r="44" className="fill-canvas" />
      <path d="M 186 182 l 8 -3 l 6 13 l -5 4 c 3 7 8 12 15 15 l 4 -5 l 13 6 l -3 8 c -2 5 -8 6 -13 4 c -14 -5 -26 -17 -31 -31 c -2 -5 0 -10 6 -11 z" className="fill-clay-700" />
    </Frame>
  )
}

export function JourneyArt({ className, label }: ArtProps) {
  const pts: [number, number, string][] = [[70, 320, 'fill-sage-500'], [140, 230, 'fill-family'], [230, 260, 'fill-clay-500'], [290, 170, 'fill-campus'], [220, 100, 'fill-pride'], [320, 70, 'fill-sage-700']]
  return (
    <Frame className={className} label={label}>
      <rect x="20" y="20" width="360" height="360" rx="72" className="fill-sand-100" />
      <Drawn d="M 70 320 C 90 260, 120 230, 140 230 S 200 280, 230 260 S 270 180, 290 170 S 240 120, 220 100 S 290 60, 320 70" className="stroke-ink-900" width={2.2} />
      {pts.map(([x, y, cls]) => (
        <g key={`${x}${y}`}>
          <circle cx={x} cy={y} r="22" className={cls} opacity={0.25} />
          <circle cx={x} cy={y} r="10" className={cls} />
        </g>
      ))}
    </Frame>
  )
}
