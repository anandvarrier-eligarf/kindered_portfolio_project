import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CloudSun, Heart, LogOut, NotebookPen, RotateCcw } from 'lucide-react'
import { BRAND } from '../../brand'
import { cn } from '../../components/ui'
import { THERAPISTS } from '../../data/therapists'
import { PrideArt } from './illus'
import { Check, CTA, Display, EASE, Eyebrow, FAQ, FinalCTA, Lede, PageHero, Reveal, Section, Steps, TherapistMini } from './kit'

export function Pride() {
  const affirming = THERAPISTS.filter((t) => t.badges.includes('affirming'))
  return (
    <>
      <PageHero
        eyebrow="Queer-affirming care" eyebrowTone="text-pride"
        title={<>You won&rsquo;t have to explain who you are first.</>}
        lede="Every therapist here has been checked for queer- and trans-affirmative practice by people who know what to look for. Come as you are, and talk about whatever you came to talk about."
        actions={<>
          <CTA to="/app/welcome">Find an affirming therapist</CTA>
          <CTA to="/site/pride#discreet" variant="secondary" arrow={false}>Privacy on a shared phone</CTA>
        </>}
        art={<PrideArt label="Five soft overlapping circles in violet, clay, gold, sage and blue, held inside a hand-drawn ring" />}
        bg="bg-[#f7f2fb]"
      />

      {/* Promise */}
      <Section labelledBy="promise-title">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.25fr]">
          <Reveal>
            <Eyebrow tone="text-pride">Our promise</Eyebrow>
            <Display id="promise-title" className="text-[2.6rem] sm:text-6xl">Your identity is not the thing to be fixed.</Display>
            <Lede className="mt-6">
              Plenty of queer people in India have sat through a session where a therapist asked &ldquo;but are you sure?&rdquo;
              That doesn&rsquo;t happen here, and if it ever does, we act.
            </Lede>
          </Reveal>
          <Reveal delay={0.1}>
            <ul className="space-y-5 rounded-[2rem] bg-pride-soft p-8 sm:p-10">
              <Check tone="text-pride">Your chosen name and pronouns are used everywhere: in sessions, reminders, receipts and notes.</Check>
              <Check tone="text-pride">Coming out happens on your timeline. No therapist will push you to tell anyone.</Check>
              <Check tone="text-pride">No conversion practices, ever. The National Medical Commission treats them as professional misconduct, and any therapist found offering them is removed and reported.</Check>
              <Check tone="text-pride">Family, relationships, work, grief: you can bring anything, not only things about identity.</Check>
              <Check tone="text-pride">If a session goes wrong, report it in two taps. We review within 48 hours, refund the session and rematch you.</Check>
            </ul>
          </Reveal>
        </div>
      </Section>

      {/* Verification */}
      <Section labelledBy="verify-title" className="bg-sand-50">
        <Reveal className="max-w-2xl">
          <Eyebrow tone="text-pride">How we verify</Eyebrow>
          <Display id="verify-title" className="text-[2.6rem] sm:text-5xl">A badge you can trust, because it can be taken away.</Display>
          <p className="mt-5 text-pretty text-lg text-ink-700">
            &ldquo;LGBTQ-friendly&rdquo; on a profile costs nothing to write. Our queer-affirmative badge takes four checks to earn and one credible
            complaint to pause.
          </p>
        </Reveal>
        <div className="mt-14">
          <Steps
            accent="bg-pride"
            items={[
              { title: 'Training, evidenced', body: 'Certificates or supervised hours in queer- and trans-affirmative practice. A line on a CV is not enough.' },
              { title: 'Case review by a panel', body: 'Therapists respond to three real-world scenarios. Our panel includes queer and trans clinicians.' },
              { title: 'Community references', body: 'Two references from queer-led organisations or clients who consent to be contacted.' },
              { title: 'Ongoing feedback', body: 'Clients rate affirming care after sessions. One credible complaint pauses the badge while we review.' },
            ]}
          />
        </div>
      </Section>

      <Discreet />

      {/* Therapists */}
      <Section labelledBy="aff-title">
        <Reveal className="max-w-2xl">
          <Eyebrow tone="text-pride">Affirming therapists</Eyebrow>
          <Display id="aff-title" className="text-[2.6rem] sm:text-5xl">Some of the people you could talk to.</Display>
        </Reveal>
        <ul className="mt-12 grid gap-5 md:grid-cols-3">
          {affirming.map((t, i) => (
            <Reveal as="li" key={t.id} delay={i * 0.07}><TherapistMini t={t} className="h-full" note={t.approaches.join(' · ')} /></Reveal>
          ))}
        </ul>
      </Section>

      <Section labelledBy="pfaq-title" className="pt-0 sm:pt-0">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <Reveal><Display id="pfaq-title" className="text-4xl sm:text-5xl">Things people want to know.</Display></Reveal>
          <Reveal delay={0.1}>
            <FAQ items={[
              { q: 'Do I need to be out, or sure of my identity?', a: 'No. Lots of people come to us still figuring things out, or out to nobody at all. You don\u2019t need a label to book.' },
              { q: 'Do you support trans and non-binary people specifically?', a: 'Yes. Several of our therapists work with gender identity, dysphoria and transition, including family conversations. Ask about it in your free intro call.' },
              { q: 'Will anything show up for my family?', a: 'Not if you turn on discreet mode. The app name, icon and notifications all change, and quick exit leaves no trace in Back.' },
              { q: 'What if my therapist says something hurtful?', a: 'Tell us from the session page. We review every report within 48 hours, refund the session, and rematch you with someone else at no cost.' },
            ]} />
          </Reveal>
        </div>
      </Section>

      <FinalCTA
        title="Come as you are. Bring whatever you need to."
        body="Three affirming therapists, matched to what you write, with a free intro call first."
        primary={{ label: 'Find an affirming therapist', to: '/app/welcome' }}
        secondary={{ label: 'Crisis help', to: '/site/safety' }}
      />
    </>
  )
}

/* ------------------------------------------------------------------ discreet + quick exit */

function Discreet() {
  const [discreet, setDiscreet] = useState(true)
  const [exited, setExited] = useState(false)
  useEffect(() => {
    if (!exited) return
    const t = window.setTimeout(() => setExited(false), 3200)
    return () => window.clearTimeout(t)
  }, [exited])

  return (
    <section id="discreet" aria-labelledby="discreet-title" className="site-grain site-grain-light relative scroll-mt-20 overflow-hidden bg-[#2a1d3d] px-5 py-24 text-white sm:px-8 sm:py-32">
      <div aria-hidden className="site-morph absolute -left-40 -top-20 h-[30rem] w-[30rem] bg-pride/30" />
      <div className="relative mx-auto max-w-6xl">
        <Reveal className="max-w-2xl">
          <Eyebrow tone="text-pride-soft">Discreet mode and quick exit</Eyebrow>
          <Display id="discreet-title" className="text-[2.6rem] text-white sm:text-6xl">For the phone that isn&rsquo;t only yours.</Display>
          <p className="mt-6 text-pretty text-lg leading-relaxed text-pride-soft">
            Lots of people in India share a phone with a sibling or parent. Two settings make sure nothing gives you away. Try them here.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {/* Discreet */}
          <Reveal>
            <div className="flex h-full flex-col rounded-[2rem] bg-white/[0.06] p-6 ring-1 ring-white/15 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-semibold text-white">Discreet mode</h3>
                  <p className="mt-1.5 max-w-xs text-pretty text-pride-soft">Renames the app, swaps its icon and keeps notifications vague.</p>
                </div>
                <button
                  role="switch" aria-checked={discreet} aria-label="Discreet mode" onClick={() => setDiscreet((v) => !v)}
                  className={cn('relative h-8 w-14 shrink-0 rounded-full transition-colors', discreet ? 'bg-pride' : 'bg-white/25')}
                >
                  <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 32 }} className={cn('absolute top-1 h-6 w-6 rounded-full bg-white', discreet ? 'right-1' : 'left-1')} />
                </button>
              </div>
              <PhoneFrame>
                <div className="flex h-full flex-col bg-gradient-to-b from-[#d9cfe8] to-[#efe7dc] p-4">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={discreet ? 'd' : 'n'}
                      initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35, ease: EASE }}
                      className="rounded-2xl bg-white/90 p-3 text-ink-900 shadow-soft"
                    >
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-500">
                        {discreet ? <NotebookPen size={12} aria-hidden /> : <Heart size={12} aria-hidden />} {discreet ? 'Daily Notes' : BRAND.name} · now
                      </p>
                      <p className="mt-1 text-[13px] leading-snug">
                        {discreet ? 'Reminder at 8:30 PM' : 'Your session with Sana (queer-affirmative) starts in 30 minutes'}
                      </p>
                    </motion.div>
                  </AnimatePresence>
                  <div className="mt-auto grid grid-cols-4 gap-3 pb-2">
                    {['Photos', 'Maps', 'Music'].map((a, i) => (
                      <AppIcon key={a} label={a} className={['bg-[#e9b04f]', 'bg-[#6aa37f]', 'bg-[#d66b55]'][i]} />
                    ))}
                    <AnimatePresence mode="wait">
                      <motion.div key={discreet ? 'd' : 'n'} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}>
                        {discreet
                          ? <AppIcon label="Daily Notes" className="bg-sand-200 text-ink-700" icon={<NotebookPen size={18} aria-hidden />} />
                          : <AppIcon label={BRAND.name} className="bg-sage-500" icon={<span className="block h-4 w-4 rounded-full bg-canvas ring-4 ring-sage-200" />} />}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </PhoneFrame>
            </div>
          </Reveal>

          {/* Quick exit */}
          <Reveal delay={0.1}>
            <div className="flex h-full flex-col rounded-[2rem] bg-white/[0.06] p-6 ring-1 ring-white/15 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-semibold text-white">Quick exit</h3>
                  <p className="mt-1.5 max-w-xs text-pretty text-pride-soft">One tap, or Esc twice on a laptop. Back won&rsquo;t bring you back.</p>
                </div>
                <button
                  onClick={() => setExited((v) => !v)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink-900 hover:bg-pride-soft"
                >
                  {exited ? <><RotateCcw size={14} aria-hidden /> Reset</> : <><LogOut size={14} aria-hidden /> Try it</>}
                </button>
              </div>
              <PhoneFrame>
                <AnimatePresence mode="wait" initial={false}>
                  {!exited ? (
                    <motion.div key="app" className="flex h-full flex-col bg-canvas p-4 text-ink-900" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.25 }}>
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-semibold">Journal</span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-ink-900 px-2.5 py-1 text-[10px] font-semibold text-white"><LogOut size={10} aria-hidden /> Exit</span>
                      </div>
                      <p className="mt-4 font-serif text-lg leading-snug">Thursday</p>
                      <div className="mt-2 space-y-1.5" aria-hidden>
                        {[92, 80, 86, 58].map((w) => <span key={w} className="block h-2 rounded-full bg-sand-200" style={{ width: `${w}%` }} />)}
                      </div>
                      <div className="mt-auto rounded-xl bg-pride-soft p-3 text-[12px] text-ink-700">Session with Sana · Today 8:30 PM</div>
                    </motion.div>
                  ) : (
                    <motion.div key="weather" className="flex h-full flex-col bg-white p-4 text-ink-900" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                      <div className="rounded-full bg-sand-100 px-3 py-2 text-[11px] text-ink-500">weather today</div>
                      <div className="mt-6 flex items-center gap-3">
                        <CloudSun size={40} className="text-family" aria-hidden />
                        <div>
                          <p className="text-3xl font-semibold">31°</p>
                          <p className="text-[12px] text-ink-500">Delhi · Partly cloudy</p>
                        </div>
                      </div>
                      <div className="mt-6 grid grid-cols-4 gap-2 text-center text-[11px] text-ink-500">
                        {['Fri 33°', 'Sat 32°', 'Sun 30°', 'Mon 29°'].map((d) => <span key={d} className="rounded-lg bg-sand-50 py-2">{d}</span>)}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </PhoneFrame>
            </div>
          </Reveal>
        </div>
        <p className="mt-6 text-sm text-pride-soft">This is a demo inside the page. The real quick exit replaces the tab and its history.</p>
      </div>
    </section>
  )
}

function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto mt-8 w-full max-w-[15rem]" aria-hidden>
      <div className="rounded-[2.2rem] bg-ink-900 p-2.5 shadow-lift ring-1 ring-white/20">
        <div className="relative aspect-[9/16] overflow-hidden rounded-[1.7rem] bg-sand-100">
          <span className="absolute left-1/2 top-2 z-10 h-4 w-16 -translate-x-1/2 rounded-full bg-ink-900" />
          <div className="h-full pt-6">{children}</div>
        </div>
      </div>
    </div>
  )
}

function AppIcon({ label, className, icon }: { label: string; className?: string; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className={cn('grid h-11 w-11 place-items-center rounded-xl text-white', className)}>{icon}</span>
      <span className="max-w-full truncate text-[9px] font-medium text-ink-700">{label}</span>
    </div>
  )
}
