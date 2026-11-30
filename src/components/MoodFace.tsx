import { cn } from './ui'

export type MoodValue = 1 | 2 | 3 | 4 | 5

export const MOOD_META: Record<MoodValue, { label: string; bg: string; ink: string }> = {
  1: { label: 'Rough', bg: '#f6dfd3', ink: '#8f4428' },
  2: { label: 'Low', bg: '#f8ecd6', ink: '#8a5a12' },
  3: { label: 'Okay', bg: '#efe8dc', ink: '#5e5446' },
  4: { label: 'Good', bg: '#d7e7dd', ink: '#284f3b' },
  5: { label: 'Great', bg: '#b3d1be', ink: '#16301f' },
}

const MOUTH: Record<MoodValue, string> = {
  1: 'M15.5 34.5 Q24 27 32.5 34.5',
  2: 'M16.5 33 Q24 29.5 31.5 33',
  3: 'M17 31.5 L31 31.5',
  4: 'M16 29.5 Q24 36 32 29.5',
  5: 'M15 28 Q24 39 33 28 Z',
}

/** Hand-drawn style mood faces as SVG, so they look the same on every OS (emoji don't). */
export function MoodFace({ value, size = 40, className, muted }: { value: MoodValue; size?: number; className?: string; muted?: boolean }) {
  const m = MOOD_META[value]
  // CSS variables let dark themes re-tint the faces; the fallbacks are the original colours.
  const ink = muted ? 'var(--k-mood-muted-ink, #9aa3a6)' : `var(--k-mood-${value}-ink, ${m.ink})`
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className={cn('shrink-0', className)}>
      <circle cx="24" cy="24" r="22" fill={muted ? 'var(--k-mood-muted, #f2ece2)' : `var(--k-mood-${value}, ${m.bg})`} />
      <circle cx="24" cy="24" r="22" fill="none" stroke={ink} strokeOpacity="0.14" strokeWidth="1.5" />
      {value === 1 && (
        <g stroke={ink} strokeWidth="2" strokeLinecap="round">
          <path d="M13.5 16.5 L19.5 18.5" />
          <path d="M34.5 16.5 L28.5 18.5" />
        </g>
      )}
      {value === 5 ? (
        <g stroke={ink} strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M14.5 21 Q17.5 17.5 20.5 21" />
          <path d="M27.5 21 Q30.5 17.5 33.5 21" />
        </g>
      ) : (
        <g fill={ink}>
          <ellipse cx="17.5" cy="21.5" rx="2.3" ry={value === 2 ? 2 : 2.6} />
          <ellipse cx="30.5" cy="21.5" rx="2.3" ry={value === 2 ? 2 : 2.6} />
        </g>
      )}
      {(value === 4 || value === 5) && !muted && (
        <g fill="#e9967a" fillOpacity="0.35">
          <circle cx="12.5" cy="28" r="3" />
          <circle cx="35.5" cy="28" r="3" />
        </g>
      )}
      <path
        d={MOUTH[value]} stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"
        fill={value === 5 ? ink : 'none'} fillOpacity={value === 5 ? 0.85 : 0}
      />
    </svg>
  )
}
