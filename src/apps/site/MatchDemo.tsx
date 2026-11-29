import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Languages, Lock, Phone, Rainbow, Sparkles } from 'lucide-react'
import { BRAND } from '../../brand'
import { Avatar, cn } from '../../components/ui'
import { CONCERNS } from '../../data/concerns'
import { analyseIntake } from '../../lib/intake'
import { matchPercent, matchTherapists } from '../../lib/match'
import { CTA, Display, EASE, Eyebrow, inr, Reveal } from './kit'

const EXAMPLES = [
  'Placements are next month and I can\u2019t sleep. I keep overthinking every interview.',
  'I want to come out to my parents but I\u2019m scared of the fight it will cause.',
  'Burnt out at work. My manager messages at midnight. Prefer someone who speaks Bengali.',
  'My son has started refusing school and his tantrums are getting worse.',
]

/** Live demo of the intake → match pipeline, using the same rules the app uses. */
export function MatchDemo() {
  // `?try=...` pre-fills the demo, so a shared link can show a specific example.
  const [text, setText] = useState(() => new URLSearchParams(window.location.search).get('try')?.slice(0, 600) ?? '')
  const [settled, setSettled] = useState(text)
  const [thinking, setThinking] = useState(false)

  // Small debounce so results feel considered rather than flickering per keystroke.
  useEffect(() => {
    if (text === settled) return
    setThinking(true)
    const t = window.setTimeout(() => { setSettled(text); setThinking(false) }, 450)
    return () => window.clearTimeout(t)
  }, [text, settled])

  const result = useMemo(() => {
    const trimmed = settled.trim()
    if (trimmed.length < 6) return null
    const a = analyseIntake(trimmed)
    const entry = a.concerns.includes('child-behaviour') || a.concerns.includes('parenting') ? 'family' as const : 'direct' as const
    const matches = matchTherapists({ entry, concerns: a.concerns, languages: a.languages, wantsAffirming: a.wantsAffirming }).slice(0, 3)
    return { a, matches, top: matches[0]?.score ?? 1 }
  }, [settled])

  return (
    <section id="matching" aria-labelledby="matching-title" className="site-grain site-grain-light relative scroll-mt-20 overflow-hidden bg-sage-900 px-5 py-24 text-white sm:px-8 sm:py-32">
      <div aria-hidden className="site-morph absolute -left-40 top-24 h-[32rem] w-[32rem] bg-sage-700/50" />
      <div aria-hidden className="site-morph-slow absolute -right-32 bottom-0 h-96 w-96 bg-sage-600/30" />
      <div className="relative mx-auto max-w-6xl">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <div>
            <Reveal>
              <Eyebrow tone="text-sage-200">How matching works</Eyebrow>
              <Display id="matching-title" className="text-5xl text-white sm:text-6xl">
                Say it the way you&rsquo;d tell a friend.
              </Display>
              <p className="mt-6 max-w-lg text-pretty text-lg leading-relaxed text-sage-100">
                No forms full of clinical words. Write a line or two, and we&rsquo;ll pick out what it&rsquo;s about, then show the
                three therapists who fit best and exactly why. Try it below.
              </p>
            </Reveal>

            <Reveal delay={0.1} className="mt-10">
              <label htmlFor="demo-input" className="text-sm font-semibold text-sage-100">What&rsquo;s on your mind?</label>
              <div className="mt-3 rounded-3xl bg-white/[0.06] p-2 ring-1 ring-white/15 focus-within:ring-2 focus-within:ring-sage-200">
                <textarea
                  id="demo-input"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={4}
                  maxLength={600}
                  placeholder="e.g. I&rsquo;ve been anxious since moving to Pune for college and I feel really alone in the hostel."
                  className="block w-full resize-none rounded-2xl bg-transparent px-4 py-3 text-lg leading-relaxed text-white outline-none placeholder:text-sage-200/70"
                />
                <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-1 text-xs text-sage-200">
                  <span className="inline-flex items-center gap-1.5"><Lock size={13} aria-hidden /> Runs in your browser. Nothing is saved.</span>
                  {text && <button onClick={() => setText('')} className="rounded-full px-2 py-1 font-semibold text-sage-100 hover:bg-white/10">Clear</button>}
                </div>
              </div>
              <p className="mt-6 text-sm font-semibold text-sage-100">Or try one of these</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {EXAMPLES.map((ex) => (
                  <li key={ex}>
                    <button
                      onClick={() => setText(ex)}
                      className={cn(
                        'max-w-full rounded-full px-4 py-2 text-left text-sm ring-1 transition-colors',
                        text === ex ? 'bg-sage-100 text-sage-900 ring-sage-100' : 'text-sage-50 ring-white/25 hover:bg-white/10',
                      )}
                    >
                      {ex.length > 46 ? `${ex.slice(0, 44).trimEnd()}\u2026` : ex}
                    </button>
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <Reveal delay={0.15}>
            <div className="min-h-[34rem] rounded-[2rem] bg-canvas p-5 text-ink-900 shadow-lift sm:p-7" aria-live="polite" aria-busy={thinking}>
              <AnimatePresence mode="wait">
                {!result ? (
                  <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <EmptyResults thinking={thinking} />
                  </motion.div>
                ) : result.a.crisis ? (
                  <motion.div key="crisis" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <CrisisResult />
                  </motion.div>
                ) : (
                  <motion.div key={settled} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: EASE }}>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-500">What we heard</p>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {result.a.concerns.map((c) => (
                        <li key={c} className="rounded-full bg-sage-100 px-3 py-1.5 text-sm font-semibold text-sage-700">{CONCERNS[c].label}</li>
                      ))}
                      {result.a.languages.map((l) => (
                        <li key={l} className="inline-flex items-center gap-1.5 rounded-full bg-campus-soft px-3 py-1.5 text-sm font-semibold text-campus"><Languages size={14} aria-hidden /> {l}</li>
                      ))}
                      {result.a.wantsAffirming && (
                        <li className="inline-flex items-center gap-1.5 rounded-full bg-pride-soft px-3 py-1.5 text-sm font-semibold text-pride"><Rainbow size={14} aria-hidden /> Affirming care</li>
                      )}
                      {!result.a.concerns.length && <li className="text-sm text-ink-500">No clear topics yet. Add a little more, or pick topics in the app.</li>}
                    </ul>
                    <p className="mt-4 text-pretty text-ink-700">{result.a.summary}</p>

                    <p className="mt-7 text-xs font-semibold uppercase tracking-[0.14em] text-ink-500">Your top three</p>
                    <ol className="mt-3 space-y-3">
                      {result.matches.map((m, i) => (
                        <motion.li
                          key={m.therapist.id}
                          initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 * i + 0.1, duration: 0.5, ease: EASE }}
                          className="rounded-2xl bg-surface p-4 ring-1 ring-sand-200"
                        >
                          <div className="flex items-center gap-3.5">
                            <Avatar name={m.therapist.name} hue={m.therapist.hue} size={44} />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold">{m.therapist.name}</p>
                              <p className="truncate text-sm text-ink-500">{m.therapist.title} · {inr(m.therapist.price)}</p>
                            </div>
                            <span className="shrink-0 rounded-full bg-sage-50 px-2.5 py-1 text-sm font-semibold text-sage-700">
                              {matchPercent(m.score, result.top)}%
                            </span>
                          </div>
                          {m.reasons.length > 0 && (
                            <ul className="mt-3 space-y-1.5 border-t border-sand-200 pt-3">
                              {m.reasons.map((r) => (
                                <li key={r} className="flex gap-2 text-sm text-ink-700"><Check size={16} className="mt-0.5 shrink-0 text-sage-600" aria-hidden /> {r}</li>
                              ))}
                            </ul>
                          )}
                        </motion.li>
                      ))}
                    </ol>
                    <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <CTA to="/app/welcome" size="md">Continue in the app</CTA>
                      <p className="text-xs text-ink-500">You can edit every topic before you see anyone.</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

function EmptyResults({ thinking }: { thinking: boolean }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-500">{thinking ? 'Reading\u2026' : 'Your matches appear here'}</p>
      <div className="mt-3 flex gap-2" aria-hidden>
        {[72, 96, 60].map((w) => <span key={w} className={cn('h-8 rounded-full bg-sand-200', thinking && 'animate-pulse')} style={{ width: w }} />)}
      </div>
      <ol className="mt-8 space-y-3" aria-hidden>
        {[0, 1, 2].map((i) => (
          <li key={i} className="flex items-center gap-3.5 rounded-2xl bg-surface p-4 ring-1 ring-sand-200" style={{ opacity: 1 - i * 0.22 }}>
            <span className={cn('h-11 w-11 rounded-full bg-sand-200', thinking && 'animate-pulse')} />
            <span className="flex-1 space-y-2">
              <span className="block h-3 w-1/2 rounded-full bg-sand-200" />
              <span className="block h-3 w-1/3 rounded-full bg-sand-100" />
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-8 rounded-2xl bg-sand-50 p-5 ring-1 ring-sand-200">
        <p className="flex items-center gap-2 font-semibold"><Sparkles size={16} className="text-clay-500" aria-hidden /> Every match comes with reasons</p>
        <p className="mt-2 text-pretty text-sm leading-relaxed text-ink-700">
          Topics, language, the kind of care you asked for and who&rsquo;s free soon. Points are only added for things you can see and change.
          No black box, and no paid placement.
        </p>
      </div>
    </div>
  )
}

function CrisisResult() {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-clay-700">We&rsquo;ve paused matching</p>
      <h3 className="mt-3 font-serif text-3xl leading-tight text-ink-900">It sounds like things are really hard right now.</h3>
      <p className="mt-3 text-pretty leading-relaxed text-ink-700">
        When someone mentions harming themselves, we don&rsquo;t show a list of therapists first. We show a person you can talk to tonight,
        for free.
      </p>
      <a href={`tel:${BRAND.crisisLine.number}`} className="mt-6 flex items-center justify-between rounded-2xl bg-clay-700 px-5 py-4 text-white">
        <span>
          <span className="block text-sm text-clay-50">{BRAND.crisisLine.name}, free and 24/7</span>
          <span className="text-2xl font-semibold">{BRAND.crisisLine.number}</span>
        </span>
        <Phone aria-hidden />
      </a>
      <p className="mt-2 text-sm text-ink-500">or {BRAND.crisisLine.alt}. In an emergency, call 112.</p>
      <div className="mt-6">
        <CTA to="/site/safety" variant="secondary" size="md">See all crisis resources</CTA>
      </div>
    </div>
  )
}
