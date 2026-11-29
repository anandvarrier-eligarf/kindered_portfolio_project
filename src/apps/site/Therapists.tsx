import { useId, useState } from 'react'
import { Gauge, HeartHandshake, IndianRupee, WandSparkles } from 'lucide-react'
import { THERAPIST_SHARE } from '../../backend/actions'
import { cn } from '../../components/ui'
import { PRICE_MAX, PRICE_MIN } from './Home'
import { TherapistArt } from './illus'
import { CTA, Display, Eyebrow, FAQ, FinalCTA, inr, Lede, PageHero, Reveal, Section, Steps } from './kit'

const SHARE = Math.round(THERAPIST_SHARE * 100)

export function Therapists() {
  return (
    <>
      <PageHero
        eyebrow="For therapists" eyebrowTone="text-sage-700"
        title="Do the work you trained for. We'll handle the rest."
        lede={`Clients matched to your actual expertise, a fair ${SHARE}% share of every fee, and supervision that doesn't cost you a weekend. You set your hours and your caseload.`}
        actions={<>
          <CTA to="/therapist/apply">Apply to join</CTA>
          <CTA to="/site/therapists#verification" variant="secondary" arrow={false}>How verification works</CTA>
        </>}
        art={<TherapistArt label="Two circles facing each other with a hand-drawn line between them, like a conversation" />}
        note="Open to RCI-registered clinical psychologists, counselling psychologists and NMC-registered psychiatrists."
      />

      <Section labelledBy="why-title">
        <Reveal className="max-w-2xl">
          <Eyebrow tone="text-sage-700">Why therapists join</Eyebrow>
          <Display id="why-title" className="text-[2.6rem] sm:text-6xl">Built with clinicians, around how you actually work.</Display>
        </Reveal>
        <ul className="mt-14 grid gap-5 md:grid-cols-2">
          {[
            { icon: IndianRupee, t: `${SHARE}% of every session fee`, b: `You set your fee between ${inr(PRICE_MIN)} and ${inr(PRICE_MAX)}. You keep ${SHARE}%, paid weekly to your bank or UPI, with a statement you can hand to your CA.`, tone: 'bg-family-soft' },
            { icon: HeartHandshake, t: 'Clinical supervision, included', b: 'Monthly small-group supervision with senior clinicians, and a same-day case consult whenever risk comes up. Free, and it counts towards CPD.', tone: 'bg-sage-50' },
            { icon: WandSparkles, t: 'An AI note co-pilot you control', b: 'It drafts a structured note from your bullet points, only when the client has consented for that session. You edit, you sign. Nothing is used to train models.', tone: 'bg-pride-soft' },
            { icon: Gauge, t: 'No caseload pressure', b: 'You set a maximum number of clients. We stop sending matches when you reach it, and flag it gently when you pass 85% of your capacity.', tone: 'bg-campus-soft' },
          ].map(({ icon: Icon, t, b, tone }, i) => (
            <Reveal as="li" key={t} delay={i * 0.06}>
              <div className={cn('h-full rounded-[2rem] p-8 sm:p-10', tone)}>
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-surface text-ink-900"><Icon size={22} aria-hidden /></span>
                <h3 className="mt-6 font-serif text-3xl leading-tight text-ink-900">{t}</h3>
                <p className="mt-3 max-w-md text-pretty leading-relaxed text-ink-700">{b}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Earnings />

      <Section id="verification" labelledBy="ver-title">
        <Reveal className="max-w-2xl">
          <Eyebrow tone="text-sage-700">Verification</Eyebrow>
          <Display id="ver-title" className="text-[2.6rem] sm:text-5xl">Six steps, usually done in 7 to 10 days.</Display>
          <Lede className="mt-5">Clients trust the badge because we don&rsquo;t hand it out. Here&rsquo;s exactly what happens after you apply.</Lede>
        </Reveal>
        <div className="mt-14">
          <Steps items={[
            { title: 'Apply', meta: '10 min', body: 'Your qualifications, registration number, languages, the age groups and concerns you work with, and your fee.' },
            { title: 'Upload documents', meta: 'Day 1', body: 'Degree certificates, your RCI or NMC registration, a government ID and proof of supervised practice.' },
            { title: 'Licence check', meta: 'Days 2\u20134', body: 'We verify your registration against the RCI or NMC register directly. No shortcuts, no exceptions.' },
            { title: 'Clinical interview', meta: '45 min', body: 'A conversation with our clinical lead, including two case vignettes and how you handle risk.' },
            { title: 'Profile and onboarding', meta: '1 hour', body: 'We help you write your profile in your own words, then walk you through scheduling, notes and the crisis protocol.' },
            { title: 'Go live', meta: 'Day 7\u201310', body: 'Your profile appears in matches. Your first clients usually book within the week.' },
          ]} />
        </div>
        <Reveal className="mt-14">
          <div className="flex flex-col items-start gap-5 rounded-[2rem] bg-sage-700 p-8 text-white sm:flex-row sm:items-center sm:justify-between sm:p-10">
            <div>
              <p className="font-serif text-3xl">Ready when you are.</p>
              <p className="mt-1 text-sage-100">The application saves as you go. Finish it in one sitting or three.</p>
            </div>
            <CTA to="/therapist/apply" variant="light">Start your application</CTA>
          </div>
        </Reveal>
      </Section>

      <Section labelledBy="tfaq-title" className="pt-0 sm:pt-0">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <Reveal><Display id="tfaq-title" className="text-4xl sm:text-5xl">What clinicians ask us.</Display></Reveal>
          <Reveal delay={0.1}>
            <FAQ items={[
              { q: 'Do I have to work exclusively with you?', a: 'No. Most of our therapists keep a private practice too. You decide how many hours you offer here.' },
              { q: 'Who owns my clinical notes?', a: 'Notes are part of the client\u2019s health record. You write and sign them, they\u2019re encrypted, and only you and the client (on request) can read them. Admins and employers can\u2019t.' },
              { q: 'Do I have to use the AI note co-pilot?', a: 'No. It\u2019s off by default, needs the client\u2019s consent for each session, and you can write notes entirely by hand.' },
              { q: 'What happens when a client is in crisis?', a: 'You can raise a crisis flag from the session room. Our on-duty clinician picks it up within 5 minutes and you\u2019re never left holding risk alone.' },
            ]} />
          </Reveal>
        </div>
      </Section>

      <FinalCTA
        title="Fewer admin hours. More of the work that matters."
        body="Apply in about ten minutes. We'll be in touch within two working days."
        primary={{ label: 'Apply to join', to: '/therapist/apply' }}
        secondary={{ label: 'Read our safety protocol', to: '/site/safety' }}
      />
    </>
  )
}

function Earnings() {
  const [fee, setFee] = useState(1600)
  const [perWeek, setPerWeek] = useState(15)
  const feeId = useId(), wkId = useId()
  const perSession = fee * THERAPIST_SHARE
  const monthly = perSession * perWeek * 4.33
  return (
    <section aria-labelledby="earn-title" className="site-grain bg-sand-100 px-5 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-2 lg:items-center">
        <Reveal>
          <Eyebrow tone="text-sage-700">Earnings</Eyebrow>
          <Display id="earn-title" className="text-[2.6rem] sm:text-5xl">See what you&rsquo;d take home.</Display>
          <p className="mt-5 max-w-md text-pretty text-lg text-ink-700">No listing fees, no subscription, no charge for no-shows. Late cancellations are paid to you in full.</p>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="rounded-[2rem] bg-surface p-7 shadow-soft ring-1 ring-sand-200 sm:p-9">
            <div className="space-y-7">
              <div>
                <div className="flex items-baseline justify-between"><label htmlFor={feeId} className="font-semibold">Your session fee</label><span className="font-serif text-2xl">{inr(fee)}</span></div>
                <input id={feeId} type="range" min={PRICE_MIN} max={PRICE_MAX} step={100} value={fee} onChange={(e) => setFee(+e.target.value)} className="mt-3 w-full accent-[var(--color-sage-700)]" />
              </div>
              <div>
                <div className="flex items-baseline justify-between"><label htmlFor={wkId} className="font-semibold">Sessions per week</label><span className="font-serif text-2xl">{perWeek}</span></div>
                <input id={wkId} type="range" min={2} max={30} value={perWeek} onChange={(e) => setPerWeek(+e.target.value)} className="mt-3 w-full accent-[var(--color-sage-700)]" />
              </div>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-3" aria-live="polite">
              <div className="rounded-2xl bg-sand-50 p-5"><p className="text-sm text-ink-700">You keep per session</p><p className="mt-1 font-serif text-3xl">{inr(perSession)}</p></div>
              <div className="rounded-2xl bg-sage-700 p-5 text-white"><p className="text-sm text-sage-100">Per month, approx.</p><p className="mt-1 font-serif text-3xl">{inr(Math.round(monthly / 100) * 100)}</p></div>
            </div>
            <p className="mt-4 text-xs text-ink-500">Before tax. Assumes 4.33 weeks a month. Platform share {100 - SHARE}% covers payments, matching, supervision and support.</p>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
