import { cn } from '../../components/ui'
import { JourneyArt } from './illus'
import { CTA, Display, Eyebrow, FinalCTA, PageHero, Reveal, Section } from './kit'

const STAGES = [
  {
    n: '01', name: 'Intake', time: '3 minutes', dot: 'bg-sage-500',
    you: 'Choose who the support is for, your languages and a name to be called. Then write what\u2019s going on, in your own words.',
    us: 'Turn your words into topics you can see and edit. If anything suggests risk, we pause and show crisis help first.',
    behind: 'Rule-based intake assistant (an LLM in production), crisis-term screening, DPDP consent per purpose. Parental consent for under-18s.',
    metric: 'Sign-up to topics confirmed in under 3 minutes',
  },
  {
    n: '02', name: 'Matching', time: 'Instant', dot: 'bg-family',
    you: 'See three therapists, each with plain reasons: topics, language, the kind of care you asked for, and when they\u2019re free.',
    us: 'Score every verified therapist transparently. Each point added produces a reason you can read. No paid placement.',
    behind: 'Transparent scoring model, capacity limits from therapists\u2019 own caseload settings, queer-affirmative and child-specialist badges from verification.',
    metric: '60%+ book one of the top three',
  },
  {
    n: '03', name: 'Intro call', time: '15 minutes, free', dot: 'bg-clay-500',
    you: 'Ask anything. How they work, whether they\u2019ve seen this before, whether you click. No pressure to continue.',
    us: 'Hold the slot, send a neutral reminder, and make switching therapists two taps if it doesn\u2019t feel right.',
    behind: 'Availability engine, discreet notifications, free reschedule up to 12 hours before.',
    metric: 'Sign-up to booked session in under 10 minutes',
  },
  {
    n: '04', name: 'First session', time: '50 minutes', dot: 'bg-campus',
    you: 'Join by video, audio or chat from wherever is private. Pay by UPI, card or employer credits.',
    us: 'Keep the room secure and the exit one tap away. With your consent, your therapist can use the AI co-pilot for their notes.',
    behind: 'Encrypted session room, consent-gated note drafting that the therapist edits and signs, crisis flag to the on-duty clinician.',
    metric: 'No-show rate under 8%',
  },
  {
    n: '05', name: 'Between sessions', time: 'Your pace', dot: 'bg-pride',
    you: 'A small piece of homework, a 10-second mood check-in, a journal prompt if you want one. All optional.',
    us: 'Share homework your therapist set, and nudge gently, never with guilt. Messages stay between you and your therapist.',
    behind: 'Homework and mood tracking, therapist message threads, crisis detection on anything you write.',
    metric: '55%+ rebook a second session',
  },
  {
    n: '06', name: 'Progress', time: 'Every 6 sessions', dot: 'bg-sage-700',
    you: 'Look back together at where you started. Change goals, change pace, or change therapist.',
    us: 'Short validated check-ins (like PHQ-9 and GAD-7) so progress isn\u2019t just a feeling. Parents and employers only see what\u2019s agreed.',
    behind: 'Assessments, therapist summaries with consent, aggregate-only reports for employers and campuses (groups of 10+).',
    metric: 'Fewer than 10% of therapists above 85% capacity',
  },
]

export function HowItWorks() {
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title="From “I don’t know where to start” to your first session."
        lede="Six stages, designed with people who've tried therapy and given up. Here's what you do, what we do, and what runs behind the scenes at each one."
        actions={<>
          <CTA to="/app/welcome">Start now</CTA>
          <CTA to="/site#matching" variant="secondary" arrow={false}>Try the matching demo</CTA>
        </>}
        art={<JourneyArt label="A winding hand-drawn path through six coloured stops" />}
      />

      <Section labelledBy="journey-title" className="pt-8 sm:pt-12">
        <h2 id="journey-title" className="sr-only">The six stages</h2>
        <div className="hidden grid-cols-[13rem_1fr_1fr_1fr] gap-6 border-b border-sand-300 pb-4 text-xs font-semibold uppercase tracking-[0.14em] text-ink-500 lg:grid">
          <span>Stage</span><span>What you do</span><span>What we do</span><span>Behind the scenes</span>
        </div>
        <ol>
          {STAGES.map((s) => (
            <Reveal as="li" key={s.n} className="border-b border-sand-300 py-10 lg:py-12">
              <div className="grid gap-6 lg:grid-cols-[13rem_1fr_1fr_1fr]">
                <div>
                  <div className="flex items-center gap-3">
                    <span className={cn('h-3 w-3 rounded-full', s.dot)} aria-hidden />
                    <span className="font-serif text-lg text-ink-500">{s.n}</span>
                  </div>
                  <h3 className="mt-2 font-serif text-4xl text-ink-900">{s.name}</h3>
                  <p className="mt-1 text-sm font-semibold text-ink-500">{s.time}</p>
                </div>
                <Cell label="What you do">{s.you}</Cell>
                <Cell label="What we do">{s.us}</Cell>
                <Cell label="Behind the scenes" muted>{s.behind}</Cell>
              </div>
              <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-sand-100 px-4 py-2 text-sm text-ink-700 lg:ml-[14.5rem]">
                <span className="font-semibold text-ink-900">Measure:</span> {s.metric}
              </p>
            </Reveal>
          ))}
        </ol>
        <p className="mt-6 text-xs text-ink-500">Targets are prototype hypotheses from the product requirements, to be validated in research.</p>
      </Section>

      <Section labelledBy="principles-title" className="bg-sand-50">
        <Reveal className="max-w-2xl">
          <Eyebrow>How we use AI</Eyebrow>
          <Display id="principles-title" className="text-[2.6rem] sm:text-5xl">AI does the paperwork. People do the care.</Display>
        </Reveal>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ['Assist, never treat', 'AI structures, drafts and forecasts. Humans make every clinical decision.'],
            ['Show the reasoning', 'Every suggestion says why, in plain language.'],
            ['Editable and skippable', 'Change or ignore anything the AI suggests.'],
            ['Fail toward people', 'Low confidence or any risk signal goes to a human.'],
            ['Consent per use', 'Note drafting needs the client\u2019s yes, every session.'],
          ].map(([t, b], i) => (
            <Reveal as="li" key={t} delay={i * 0.05}>
              <div className="h-full rounded-3xl bg-surface p-6 ring-1 ring-sand-200">
                <span className="font-serif text-2xl text-clay-700">{i + 1}</span>
                <p className="mt-3 font-semibold text-ink-900">{t}</p>
                <p className="mt-1.5 text-pretty text-sm leading-relaxed text-ink-700">{b}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </Section>

      <FinalCTA
        title="Stage one takes three minutes."
        body="Tell us what's going on. Everything after that, you can take at your own pace."
        primary={{ label: 'Find your therapist', to: '/app/welcome' }}
        secondary={{ label: 'Crisis help', to: '/site/safety' }}
      />
    </>
  )
}

function Cell({ label, children, muted }: { label: string; children: React.ReactNode; muted?: boolean }) {
  return (
    <div className={cn(muted && 'rounded-2xl bg-sand-50 p-5 lg:bg-transparent lg:p-0')}>
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-500 lg:hidden">{label}</p>
      <p className={cn('text-pretty leading-relaxed', muted ? 'text-ink-500' : 'text-ink-700')}>{children}</p>
    </div>
  )
}
