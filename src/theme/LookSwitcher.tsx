import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Check, EyeOff, Palette } from 'lucide-react'
import { cn } from '../components/ui'
import { useTheme } from './context'
import { THEMES, loadThemeFonts, type ThemeMeta } from './themes'

export function Swatches({ colors, className }: { colors: string[]; className?: string }) {
  return (
    <span aria-hidden className={cn('flex h-3 w-16 overflow-hidden rounded-full ring-1 ring-black/10', className)}>
      {colors.map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}
    </span>
  )
}

const loadAllFonts = () => THEMES.forEach((t) => loadThemeFonts(t.id))

/** The list of directions, used by the floating panel and inline on the customer Profile page. */
function Options({ onPick }: { onPick?: () => void }) {
  const { theme, setTheme } = useTheme()
  return (
    <div role="radiogroup" aria-label="Visual direction" className="space-y-1">
      {THEMES.map((t: ThemeMeta) => {
        const on = theme === t.id
        return (
          <button
            key={t.id} role="radio" aria-checked={on}
            onClick={() => { setTheme(t.id); onPick?.() }}
            className={cn('flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors', on ? 'bg-sand-100' : 'hover:bg-sand-50')}
          >
            <Swatches colors={t.swatches} />
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] leading-tight text-ink-900" style={{ fontFamily: `"${t.display}", serif` }}>{t.name}</span>
              <span className="block truncate text-xs text-ink-500">{t.id === 'sage' ? 'Current baseline' : t.bestFor}</span>
            </span>
            {on && <Check size={16} className="shrink-0 text-sage-700" aria-hidden />}
          </button>
        )
      })}
    </div>
  )
}

/** Where the floating pill sits so it never covers app navigation. */
function placement(path: string): string | null {
  if (/\/session\//.test(path)) return null
  if (/^\/app\/(welcome|about-you|intake|demo)/.test(path)) return 'bottom-4 left-4'
  if (/^\/app(\/|$)/.test(path)) return 'hidden lg:block bottom-4 lg:left-[17rem]' // phones: inline on Profile instead
  if (/^\/therapist\/(login|apply)/.test(path)) return 'bottom-4 left-4'
  if (/^\/therapist(\/|$)/.test(path)) return 'bottom-[84px] left-3 md:bottom-4 md:left-[16rem]'
  if (/^\/admin(\/|$)/.test(path)) return 'bottom-4 left-4 md:left-[84px] xl:left-[16rem]'
  return 'bottom-4 left-4'
}

/** Floating "Look" pill + panel. Mounted once by ThemeProvider; hidden with "Hide" (restored from the hub). */
export function LookSwitcher() {
  const { theme, switcherOn, setSwitcherOn } = useTheme()
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const pos = placement(loc.pathname)

  useEffect(() => { setOpen(false) }, [loc.pathname])
  useEffect(() => {
    if (!open) return
    loadAllFonts()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); ref.current?.querySelector('button')?.focus() } }
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown) }
  }, [open])

  if (!switcherOn || !pos || loc.pathname === '/') return null
  const current = THEMES.find((t) => t.id === theme)!

  return (
    <div ref={ref} className={cn('k-look fixed z-[75]', pos)}>
      <AnimatePresence>
        {open && (
          <motion.div
            id="k-look-panel"
            initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute bottom-full left-0 mb-2 w-72 origin-bottom-left rounded-2xl bg-surface p-2 shadow-lift ring-1 ring-sand-200"
          >
            <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-widest text-ink-500">Visual direction</p>
            <Options />
            <div className="mt-1 flex items-center justify-between border-t border-sand-200 px-2.5 pt-2 text-xs">
              <span className="text-ink-500">Exploration only</span>
              <button onClick={() => setSwitcherOn(false)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 font-semibold text-ink-700 hover:bg-sand-100">
                <EyeOff size={13} aria-hidden /> Hide
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="k-look-panel"
        className="inline-flex h-9 items-center gap-2 rounded-full bg-surface pl-2 pr-3.5 text-[13px] font-semibold text-ink-900 shadow-lift ring-1 ring-sand-200 hover:bg-sand-50"
      >
        <span className="grid h-6 w-6 place-items-center rounded-full" style={{ background: current.swatches[1], color: current.swatches[0] }}><Palette size={13} aria-hidden /></span>
        Look: {current.name}
      </button>
    </div>
  )
}

/** Inline version for the top of the customer Profile page on phones. */
export function LookSwitcherInline({ className }: { className?: string }) {
  const { switcherOn, setSwitcherOn } = useTheme()
  useEffect(loadAllFonts, [])
  if (!switcherOn) return null
  return (
    <section aria-label="Visual direction" className={cn('rounded-2xl bg-surface p-2 ring-1 ring-sand-200', className)}>
      <div className="flex items-center justify-between px-2.5 pb-1 pt-1">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-ink-500"><Palette size={13} aria-hidden /> Look (exploration)</p>
        <button onClick={() => setSwitcherOn(false)} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-ink-700 hover:bg-sand-100">
          <EyeOff size={13} aria-hidden /> Hide
        </button>
      </div>
      <Options />
    </section>
  )
}
