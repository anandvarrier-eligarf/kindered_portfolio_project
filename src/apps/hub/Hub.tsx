import clsx from 'clsx'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowUpRight, PenTool as Figma, Globe, LayoutDashboard, RotateCcw, Smartphone, Stethoscope } from 'lucide-react'
import { useEffect } from 'react'
import { Check, Eye, FileText } from 'lucide-react'
import { BRAND } from '../../brand'
import { resetDb } from '../../backend/db'
import { useTheme } from '../../theme/context'
import { Swatches } from '../../theme/LookSwitcher'
import { THEMES, loadThemeFonts, type ThemeMeta } from '../../theme/themes'
import { MotifArt } from '../../theme/touches'

const APPS = [
  { to: '/app/welcome', title: 'Customer app', desc: 'Match, book, pay, message, check in, join a session. Mobile and desktop.', icon: Smartphone, tone: 'bg-sage-50 text-sage-700', try: 'Try: /app/demo?entry=pride' },
  { to: '/therapist', title: 'Therapist app', desc: 'Schedule, availability, clients, AI note co-pilot, messages, earnings.', icon: Stethoscope, tone: 'bg-campus-soft text-campus', try: 'Signed in as Sana Qureshi' },
  { to: '/admin', title: 'Operations portal', desc: 'Crisis desk, bookings, verification, refunds, employers, analytics.', icon: LayoutDashboard, tone: 'bg-family-soft text-family', try: 'Press Ctrl+K' },
  { to: '/site', title: 'Marketing website', desc: 'Audience pages, live matching demo, employer ROI calculator.', icon: Globe, tone: 'bg-pride-soft text-pride', try: 'Try the matching demo' },
]

export function Hub() {
  return (
    <div className="min-h-dvh bg-canvas px-5 py-12 sm:py-20">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-sage-600">Product case study · Working prototype</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight text-ink-900 sm:text-6xl">{BRAND.name}</h1>
        <p className="mt-3 max-w-xl text-lg text-ink-500">
          An India-first therapy platform with separate entry points for families, students, LGBTQIA+ people and employees. Four connected products on one design system and one shared backend.
        </p>
        <div className="mt-5 rounded-2xl bg-sage-50 p-4 text-sm text-sage-900 ring-1 ring-sage-100">
          <b>Best demo:</b> open the customer app and the therapist app in two browser windows side by side. Book a session or send a message in one, and watch it appear in the other. Crisis flags show up on the admin crisis desk live.
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {APPS.map((a, i) => {
            const Icon = a.icon
            return (
              <motion.div key={a.to} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i }}>
                <Link
                  to={a.to}
                  className={clsx('group flex h-full flex-col rounded-3xl bg-surface p-6 shadow-soft ring-1 ring-sand-200 transition-all hover:-translate-y-0.5 hover:shadow-lift')}
                >
                  <div className="flex items-start justify-between">
                    <span className={clsx('grid h-12 w-12 place-items-center rounded-2xl', a.tone)}><Icon size={22} /></span>
                    <ArrowUpRight className="text-ink-300 transition-colors group-hover:text-ink-900" />
                  </div>
                  <p className="mt-5 text-lg font-semibold text-ink-900">{a.title}</p>
                  <p className="mt-1 text-ink-500">{a.desc}</p>
                  <p className="mt-4 text-xs font-semibold text-sage-600">{a.try}</p>
                </Link>
              </motion.div>
            )
          })}
        </div>
        <VisualDirections />
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href="https://www.figma.com/design/ahnS3soWilpWz7IiD2r6hf"
            target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink-700"
          >
            <Figma size={16} /> Figma: design system & customer app
          </a>
          <button
            onClick={() => { if (confirm('Reset all demo data for every app?')) { resetDb(); location.reload() } }}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-ink-500 ring-1 ring-sand-300 hover:bg-sand-100"
          >
            <RotateCcw size={15} /> Reset demo data
          </button>
        </div>
        <p className="mt-10 text-sm text-ink-500">All people, reviews and registration numbers in this prototype are fictional. Data lives in your browser only.</p>
      </div>
    </div>
  )
}

const FIGMA_DIRECTIONS = 'https://www.figma.com/design/ahnS3soWilpWz7IiD2r6hf'

/** Each card is painted in its own direction's colours and type, whatever the active theme is. */
function DirectionPreview({ t }: { t: ThemeMeta }) {
  const [canvas, primary, accent, soft, text] = t.swatches
  const muted = { sage: '#5E696E', letters: '#4E4B66', dusk: '#B7B5CF', block: '#5A4A3D' }[t.id]
  const radius = { sage: 999, letters: 10, dusk: 999, block: 999 }[t.id]
  const heading = t.id === 'dusk' ? 'Still up? That\u2019s okay.' : 'Let\u2019s find someone who gets it.'
  return (
    <div className="relative overflow-hidden rounded-2xl p-5" style={{ background: canvas, color: text }}>
      {t.id === 'dusk' && (
        <>
          <span aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full" style={{ background: 'radial-gradient(closest-side, rgb(244 184 96 / 0.55), transparent)' }} />
          <span aria-hidden className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(1px 1px at 20% 30%, #f4efe655 50%, transparent 51%), radial-gradient(1px 1px at 70% 70%, #f4efe644 50%, transparent 51%), radial-gradient(1px 1px at 45% 85%, #f4efe633 50%, transparent 51%)' }} />
        </>
      )}
      {t.id === 'block' && (
        <div aria-hidden className="absolute right-4 top-4 flex gap-1.5">
          <MotifArt kind="marigold" size={22} /><MotifArt kind="star" size={22} /><MotifArt kind="lotus" size={22} /><MotifArt kind="flower" size={22} />
        </div>
      )}
      <p className="relative max-w-[16rem] text-[26px] leading-[1.08]" style={{ fontFamily: `"${t.display}", serif`, fontWeight: t.id === 'block' ? 800 : 400, letterSpacing: t.id === 'block' ? '-0.03em' : undefined }}>
        {t.id === 'letters' ? (
          <>Let&rsquo;s find someone who{' '}
            <span className="relative inline-block">gets it
              <svg aria-hidden viewBox="0 0 200 14" preserveAspectRatio="none" className="absolute -bottom-1 left-0 h-2 w-full"><path d="M3 9.5 C 38 4, 78 12.5, 118 7.5 S 172 4.5, 197 8" fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
            </span>.
          </>
        ) : heading}
      </p>
      {t.id === 'letters' && <p className="k-hand relative mt-1 -rotate-2 text-xl" style={{ color: accent }}>a letter from someone who listened</p>}
      <p className="relative mt-2 text-sm" style={{ fontFamily: `"${t.ui}", sans-serif`, color: muted }}>{t.display} + {t.ui}{t.id === 'letters' ? ' + Caveat' : ''}</p>
      <div className="relative mt-4 flex items-center gap-2" style={{ fontFamily: `"${t.ui}", sans-serif` }}>
        <span
          className="inline-flex h-9 items-center px-4 text-sm font-semibold text-white"
          style={{ background: primary, borderRadius: radius, boxShadow: t.id === 'block' ? `0 0 0 1.5px ${text}, 3px 3px 0 ${text}` : undefined }}
        >
          See my matches
        </span>
        <span className="inline-flex h-7 items-center px-2.5 text-xs font-semibold" style={{ background: soft, color: t.id === 'dusk' ? text : primary, borderRadius: radius }}>Strong fit</span>
      </div>
    </div>
  )
}

function VisualDirections() {
  const { theme, setTheme, switcherOn, setSwitcherOn } = useTheme()
  useEffect(() => { THEMES.forEach((t) => loadThemeFonts(t.id)) }, [])
  return (
    <section aria-labelledby="directions-title" className="mt-14">
      <p className="text-sm font-semibold uppercase tracking-widest text-sage-600">Exploration</p>
      <h2 id="directions-title" className="mt-2 font-serif text-3xl text-ink-900 sm:text-4xl">Visual directions</h2>
      <p className="mt-2 max-w-2xl text-ink-500">
        Three new directions next to the current look. Each one is a live theme: pick it here or from the &ldquo;Look&rdquo; pill in any app, and every real screen re-skins. The choice syncs across tabs.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2" role="radiogroup" aria-label="Visual direction">
        {THEMES.map((t) => {
          const on = theme === t.id
          return (
            <button
              key={t.id} role="radio" aria-checked={on} onClick={() => setTheme(t.id)}
              className={clsx('group flex flex-col rounded-3xl bg-surface p-3 text-left shadow-soft ring-1 transition-all hover:-translate-y-0.5 hover:shadow-lift', on ? 'ring-2 ring-sage-500' : 'ring-sand-200')}
            >
              <DirectionPreview t={t} />
              <div className="flex flex-1 flex-col px-2 pb-1 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-lg font-semibold text-ink-900">{t.name}{t.id === 'sage' && <span className="ml-2 text-sm font-normal text-ink-500">baseline</span>}</p>
                  {on
                    ? <span className="inline-flex items-center gap-1 rounded-full bg-sage-50 px-2.5 py-1 text-xs font-semibold text-sage-700"><Check size={13} aria-hidden /> In use</span>
                    : <span className="text-xs font-semibold text-ink-500 group-hover:text-ink-900">Use this look</span>}
                </div>
                <p className="mt-1 text-ink-500">{t.idea}</p>
                <div className="mt-auto flex items-center gap-2 pt-3 text-xs text-ink-500"><Swatches colors={t.swatches} /> {t.id === 'sage' ? 'Current look' : `Best for: ${t.bestFor}`}</div>
              </div>
            </button>
          )
        })}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
        <a href={FIGMA_DIRECTIONS} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold text-ink-900 ring-1 ring-sand-300 hover:bg-sand-100">
          <Figma size={15} aria-hidden /> Figma: page &ldquo;Visual directions&rdquo; <ArrowUpRight size={14} aria-hidden />
        </a>
        <a href="/docs/03-VISUAL-DIRECTIONS.md" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold text-ink-900 ring-1 ring-sand-300 hover:bg-sand-100">
          <FileText size={15} aria-hidden /> Spec: docs/03-VISUAL-DIRECTIONS.md
        </a>
        {!switcherOn && (
          <button onClick={() => setSwitcherOn(true)} className="inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold text-sage-700 hover:bg-sage-50">
            <Eye size={15} aria-hidden /> Show the Look switcher in every app
          </button>
        )}
      </div>
    </section>
  )
}
