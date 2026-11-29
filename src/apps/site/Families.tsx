import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Eye, Lock, ShieldAlert, Users } from 'lucide-react'
import { cn } from '../../components/ui'
import { THERAPISTS } from '../../data/therapists'
import { FamilyArt } from './illus'
import { Check, CTA, Display, EASE, Eyebrow, FAQ, FinalCTA, Lede, PageHero, Reveal, Section, Steps, TherapistMini } from './kit'

/** Darker family amber for text: the token colour alone is too light for AA on canvas. */
const FAMILY_TEXT = 'text-[#8a5a12]'

type Age = 'child' | 'teen'

const SHARING: Record<Age, { private: string[]; shared: string[]; parent: string[] }> = {
  child: {
    private: ['What your child says and plays in session', 'Drawings, worksheets and feelings charts', 'Anything they ask to keep between them'],
    shared: ['Themes the therapist is working on', 'Strategies to try at home', 'Progress at each 6-session review'],
    parent: ['Attendance and session times', 'Invoices and receipts', 'Your own parent-coaching sessions'],
  },
  teen: {
    private: ['What your teen says in session', 'Their journal, mood check-ins and messages', 'Topics like relationships or identity, unless they choose to share'],
    shared: ['A short summary, only if your teen agrees', 'Goals you set together in a joint session', 'How you can help at home'],
    parent: ['Attendance and session times', 'Invoices and receipts', 'Your own parent session, every 6 weeks'],
  },
}

export function Families() {
  const specialists = THERAPISTS.filter((t) => t.badges.includes('child'))
  return (
    <>
      <PageHero
        eyebrow="For families" eyebrowTone={FAMILY_TEXT}
        title={<>Your child gets a safe space. You stay in the loop.</>}
        lede="Child and adolescent specialists who treat you as a partner. Before you book, we explain what you'll see, what stays private, and the one exception."
        actions={<>
          <CTA to="/app/welcome">Book for my child</CTA>
          <CTA to="/site/families#confidentiality" variant="secondary" arrow={false}>How confidentiality works</CTA>
        </>}
        art={<FamilyArt label="A large gold circle holding space around a smaller one, like a parent beside a child" />}
        note="For children aged 5 to 17. Sessions by video, audio or chat, in English, Hindi, Marathi, Gujarati and Punjabi."
      />

      <Section className="bg-family-soft/60 py-16 sm:py-20" labelledBy="signs-title">
        <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:items-center">
          <h2 id="signs-title" className="font-serif text-3xl leading-tight text-ink-900">Parents usually come to us when&hellip;</h2>
          <ul className="flex flex-wrap gap-2.5">
            {['school refusal starts', 'tantrums feel new or bigger', 'exam fear takes over', 'screen time turns into fights', 'they go quiet after a loss', 'they\u2019re being bullied', 'focus or ADHD questions come up', 'you just don\u2019t know what\u2019s wrong'].map((s) => (
              <li key={s} className="rounded-full bg-surface px-4 py-2.5 text-[15px] text-ink-900 ring-1 ring-family/25">{s}</li>
            ))}
          </ul>
        </div>
      </Section>

      <Confidentiality />

      <Section labelledBy="consent-title" className="bg-sand-50">
        <Reveal className="max-w-2xl">
          <Eyebrow tone={FAMILY_TEXT}>Before the first session</Eyebrow>
          <Display id="consent-title" className="text-[2.6rem] sm:text-5xl">Consent, done properly. It takes about four minutes.</Display>
          <Lede className="mt-5">
            India&rsquo;s DPDP Act requires verifiable consent from a parent or guardian before anyone under 18 can use a service like ours.
            We go further and ask your child too.
          </Lede>
        </Reveal>
        <div className="mt-14">
          <Steps
            accent="bg-family"
            items={[
              { title: 'You confirm you\u2019re the guardian', meta: '2 min', body: 'A quick DigiLocker check links your consent to you. We never see or store your Aadhaar number.' },
              { title: 'A parent session comes first', meta: '20 min', body: 'The therapist meets you alone to hear what you\u2019ve noticed, what you\u2019ve tried and what worries you most.' },
              { title: 'Your child agrees the sharing rules', meta: 'Session 1', body: 'In words that fit their age, the therapist explains what stays private. Teens 13 and up choose what gets shared with you.' },
              { title: 'You review together', meta: 'Every 6 sessions', body: 'A joint check-in on progress and goals. Your child can change their sharing choices at any review.' },
              { title: 'You can withdraw any time', meta: 'One tap', body: 'Stop sessions and erase data from your account. We confirm deletion in writing within 72 hours.' },
            ]}
          />
        </div>
      </Section>

      <Section labelledBy="spec-title">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <Reveal className="max-w-2xl">
            <Eyebrow tone={FAMILY_TEXT}>Child specialists</Eyebrow>
            <Display id="spec-title" className="text-[2.6rem] sm:text-5xl">Trained for children, not just adults who are younger.</Display>
          </Reveal>
          <Reveal delay={0.1}><p className="max-w-sm text-pretty text-ink-700">Play therapy, expressive arts and parent coaching, from clinicians with 6 to 18 years of practice.</p></Reveal>
        </div>
        <ul className="mt-12 grid gap-5 md:grid-cols-3">
          {specialists.map((t, i) => (
            <Reveal as="li" key={t.id} delay={i * 0.07}>
              <TherapistMini t={t} className="h-full" note={t.approaches.join(' · ')} />
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section labelledBy="ffaq-title" className="pt-0 sm:pt-0">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <Reveal><Display id="ffaq-title" className="text-4xl sm:text-5xl">Questions parents ask us.</Display></Reveal>
          <Reveal delay={0.1}>
            <FAQ items={[
              { q: 'My child doesn\u2019t want to go. Should I still book?', a: 'Book a parent session first. Many therapists start with you, and children often come round once they know it isn\u2019t a punishment and that what they say stays private.' },
              { q: 'Will the therapist tell me what my teenager says?', a: 'Not word for word. You\u2019ll get summaries your teen agrees to, and you\u2019ll always be told if there\u2019s a risk to their safety. This trust is what makes therapy work at that age.' },
              { q: 'Can both parents be involved?', a: 'Yes. Add a second guardian to the family account. Each of you sees the same attendance and summaries, and you can book joint parent sessions.' },
              { q: 'What about separated parents?', a: 'Either legal guardian can give consent. If there\u2019s a custody order that limits this, tell us before booking and our care team will guide you.' },
            ]} />
          </Reveal>
        </div>
      </Section>

      <FinalCTA
        title="Start with a conversation about your child, just you."
        body="A free 15-minute call with a child specialist. No forms for your child to fill in, and no commitment."
        primary={{ label: 'Book for my child', to: '/app/welcome' }}
        secondary={{ label: 'How it works', to: '/site/how-it-works' }}
      />
    </>
  )
}

function Confidentiality() {
  const [age, setAge] = useState<Age>('teen')
  const s = SHARING[age]
  return (
    <Section id="confidentiality" labelledBy="conf-title">
      <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-end">
        <Reveal>
          <Eyebrow tone={FAMILY_TEXT}>Confidentiality</Eyebrow>
          <Display id="conf-title" className="text-[2.6rem] sm:text-6xl">Three circles, agreed before day one.</Display>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="text-pretty text-lg leading-relaxed text-ink-700">
            Children open up when they trust that the room is theirs. Parents need to know their child is safe and getting better.
            Here is exactly how we hold both.
          </p>
          <div role="radiogroup" aria-label="Child's age" className="mt-6 inline-flex rounded-full bg-sand-100 p-1">
            {([['child', 'Ages 5\u201312'], ['teen', 'Ages 13\u201317']] as const).map(([k, label]) => (
              <button
                key={k} role="radio" aria-checked={age === k} onClick={() => setAge(k)}
                className={cn('rounded-full px-5 py-2.5 text-sm font-semibold transition-colors', age === k ? 'bg-surface text-ink-900 shadow-soft' : 'text-ink-700 hover:text-ink-900')}
              >
                {label}
              </button>
            ))}
          </div>
        </Reveal>
      </div>

      {/* Diagram */}
      <Reveal delay={0.1} className="mt-14">
        <div className="relative mx-auto aspect-[16/9] w-full max-w-4xl" role="img" aria-label="Diagram: two overlapping circles. The left circle is private between your child and their therapist. The right circle is what parents see. The overlap is what's shared, with your child's agreement.">
          <div aria-hidden className="absolute left-[4%] top-[2%] aspect-square h-[96%] rounded-full bg-sage-200/80 mix-blend-multiply" />
          <div aria-hidden className="absolute right-[4%] top-[2%] aspect-square h-[96%] rounded-full bg-family-soft mix-blend-multiply ring-1 ring-family/30" />
          <div aria-hidden className="absolute left-1/2 top-1/2 h-[64%] w-[16%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-ink-900/25" />
          <div className="absolute left-[9%] top-1/2 w-[28%] -translate-y-1/2 text-center">
            <Lock className="mx-auto text-sage-700" size={22} aria-hidden />
            <p className="mt-2 font-serif text-sm leading-tight text-ink-900 sm:text-2xl">Private</p>
            <p className="mt-1 hidden text-sm text-ink-700 sm:block">Child + therapist</p>
          </div>
          <div className="absolute left-1/2 top-1/2 w-[22%] -translate-x-1/2 -translate-y-1/2 text-center">
            <Users className="mx-auto text-ink-700" size={22} aria-hidden />
            <p className="mt-2 font-serif text-sm leading-tight text-ink-900 sm:text-2xl">Shared</p>
            <p className="mt-1 hidden text-sm text-ink-700 sm:block">{age === 'teen' ? 'If your teen agrees' : 'Agreed together'}</p>
          </div>
          <div className="absolute right-[9%] top-1/2 w-[28%] -translate-y-1/2 text-center">
            <Eye className={cn('mx-auto', FAMILY_TEXT)} size={22} aria-hidden />
            <p className="mt-2 font-serif text-sm leading-tight text-ink-900 sm:text-2xl">You see</p>
            <p className="mt-1 hidden text-sm text-ink-700 sm:block">Always</p>
          </div>
        </div>
      </Reveal>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {([
          ['Stays private', s.private, 'bg-sage-50 ring-sage-200', Lock],
          ['Shared with their agreement', s.shared, 'bg-surface ring-sand-300', Users],
          ['Always visible to you', s.parent, 'bg-family-soft/70 ring-family/25', Eye],
        ] as const).map(([title, list, cls, Icon]) => (
          <div key={title} className={cn('rounded-3xl p-6 ring-1', cls)}>
            <h3 className="flex items-center gap-2 font-semibold text-ink-900"><Icon size={18} aria-hidden /> {title}</h3>
            <AnimatePresence mode="wait">
              <motion.ul key={age} className="mt-4 space-y-3" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE }}>
                {list.map((x) => <Check key={x}>{x}</Check>)}
              </motion.ul>
            </AnimatePresence>
          </div>
        ))}
      </div>

      <Reveal className="mt-6">
        <div className="flex flex-col gap-4 rounded-3xl bg-clay-50 p-6 ring-1 ring-clay-100 sm:flex-row sm:items-start sm:p-8">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-clay-100 text-clay-700"><ShieldAlert size={22} aria-hidden /></span>
          <div>
            <h3 className="text-lg font-semibold text-ink-900">The one exception: safety</h3>
            <p className="mt-1.5 max-w-3xl text-pretty leading-relaxed text-ink-700">
              If the therapist believes your child is at risk of serious harm, from themselves or someone else, they will tell you the same day.
              They&rsquo;ll tell your child first that they&rsquo;re doing it, and why. This follows the Mental Healthcare Act 2017 and our clinical
              safeguarding policy.
            </p>
          </div>
        </div>
      </Reveal>
    </Section>
  )
}
