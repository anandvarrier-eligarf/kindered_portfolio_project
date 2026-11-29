import { Building2, Clock, Moon, School, Video } from 'lucide-react'
import { Avatar, cn } from '../../components/ui'
import { THERAPISTS } from '../../data/therapists'
import { CampusArt } from './illus'
import { Check, CTA, Display, Eyebrow, FAQ, FinalCTA, inr, PageHero, Reveal, Section } from './kit'

/** Student rate: 40% off, floored at ₹600 and rounded to the nearest ₹50. */
export const studentRate = (price: number) => Math.max(600, Math.round((price * 0.6) / 50) * 50)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const SEASONS: { label: string; months: number[]; cls: string }[] = [
  { label: 'Board exams', months: [1, 2], cls: 'bg-clay-500' },
  { label: 'JEE, NEET and CUET', months: [0, 3, 4], cls: 'bg-campus' },
  { label: 'End-semester exams', months: [4, 10, 11], cls: 'bg-pride' },
  { label: 'Placements and internships', months: [7, 8, 9, 10, 11], cls: 'bg-sage-500' },
]

export function Students() {
  const tonight = THERAPISTS
    .filter((t) => t.nextSlot.startsWith('Today'))
    .sort((a, b) => Number(b.badges.includes('campus')) - Number(a.badges.includes('campus')))
  return (
    <>
      <PageHero
        eyebrow="For students" eyebrowTone="text-campus"
        title="Exam season is loud. Talk to someone tonight."
        lede="Therapists who've sat with a thousand JEE nights, placement rejections and first semesters away from home. Student rates from ₹600, and slots until 11 PM."
        actions={<>
          <CTA to="/app/welcome">Find a student therapist</CTA>
          <CTA to="/site/students#campus" variant="secondary" arrow={false}><School size={18} aria-hidden /> For colleges</CTA>
        </>}
        art={<CampusArt label="A crescent moon over a stack of books, late at night" />}
        note="18 or over? You don't need a parent's permission or account."
      />

      {/* Talk tonight */}
      <section aria-labelledby="tonight-title" className="site-grain site-grain-light relative overflow-hidden bg-[#1c2647] px-5 py-24 text-white sm:px-8 sm:py-28">
        <div aria-hidden className="site-morph absolute -right-32 -top-32 h-[28rem] w-[28rem] bg-campus/40" />
        <div className="relative mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <Reveal>
            <Eyebrow tone="text-campus-soft"><Moon size={14} aria-hidden /> Talk tonight</Eyebrow>
            <Display id="tonight-title" className="text-5xl text-white sm:text-6xl">Awake at 10 PM? So are they.</Display>
            <p className="mt-6 max-w-md text-pretty text-lg leading-relaxed text-campus-soft">
              Most student sessions happen after dinner, so that&rsquo;s when our student-friendly therapists keep their calendars open.
              Pick audio or chat if your hostel room isn&rsquo;t private.
            </p>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-campus-soft">
              <li className="flex items-center gap-2"><Clock size={15} aria-hidden /> Slots till 11 PM</li>
              <li className="flex items-center gap-2"><Video size={15} aria-hidden /> Video, audio or chat</li>
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="rounded-[2rem] bg-white/[0.06] p-3 ring-1 ring-white/15">
              <p className="px-4 pb-2 pt-3 text-xs font-semibold uppercase tracking-[0.14em] text-campus-soft">Free tonight · sample schedule</p>
              <ul>
                {tonight.map((t) => (
                  <li key={t.id} className="flex items-center gap-4 rounded-2xl p-4 transition-colors hover:bg-white/5">
                    <span className="w-20 shrink-0 font-serif text-2xl text-white">{t.nextSlot.replace('Today, ', '')}</span>
                    <Avatar name={t.name} hue={t.hue} size={42} className="hidden sm:grid" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-white">{t.name}</span>
                      <span className="block truncate text-sm text-campus-soft">{t.languages.join(', ')}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-semibold text-white">{inr(studentRate(t.price))}</span>
                      <span className="block text-xs text-campus-soft line-through">{inr(t.price)}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="p-3"><CTA to="/app/welcome" variant="light" size="md" className="w-full">See all slots tonight</CTA></div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Pricing */}
      <Section labelledBy="sp-title">
        <Reveal className="max-w-2xl">
          <Eyebrow tone="text-campus">Student pricing</Eyebrow>
          <Display id="sp-title" className="text-[2.6rem] sm:text-6xl">Priced for a hostel budget.</Display>
        </Reveal>
        <ul className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            { name: 'Student rate', price: 'from \u20B9600', unit: 'per session, up to 40% off', points: ['Verify with your college email', 'Any student-friendly therapist', 'Valid till you graduate'] },
            { name: 'Partner campus', price: '6 free', unit: 'sessions a year, paid by your college', points: ['Then \u20B9300 a session', 'Your college never sees your name', 'Campus counsellor on the crisis path'], featured: true },
            { name: 'Exam pack', price: '4 for \u20B92,000', unit: 'use within 8 weeks', points: ['Weekly through the worst of it', 'Pause the pack after results', 'Unused sessions refunded'] },
          ].map((p, i) => (
            <Reveal as="li" key={p.name} delay={i * 0.06}>
              <div className={cn('flex h-full flex-col rounded-[1.75rem] p-7', p.featured ? 'bg-campus text-white' : 'bg-campus-soft')}>
                <h3 className="font-semibold">{p.name}</h3>
                <p className="mt-4 font-serif text-4xl leading-none">{p.price}</p>
                <p className={cn('mt-2 text-sm', p.featured ? 'text-campus-soft' : 'text-ink-700')}>{p.unit}</p>
                <ul className="mt-6 space-y-3">
                  {p.points.map((pt) => <Check key={pt} tone={p.featured ? 'text-white' : 'text-campus'}><span className={p.featured ? 'text-white' : ''}>{pt}</span></Check>)}
                </ul>
              </div>
            </Reveal>
          ))}
        </ul>
      </Section>

      {/* Exam season */}
      <Section labelledBy="season-title" className="bg-sand-50">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.7fr]">
          <Reveal>
            <Eyebrow tone="text-campus">Exam-season support</Eyebrow>
            <Display id="season-title" className="text-4xl sm:text-5xl">We plan for your calendar, not ours.</Display>
            <p className="mt-5 text-pretty text-ink-700">
              We add evening slots in the months students need them most, and run free group sessions on exam anxiety and sleep the week before
              big papers.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="overflow-x-auto rounded-3xl bg-surface p-5 ring-1 ring-sand-200 sm:p-7">
              <table className="w-full min-w-[34rem] border-separate border-spacing-y-2 text-sm">
                <caption className="sr-only">Exam seasons by month</caption>
                <thead>
                  <tr>
                    <th scope="col" className="w-44 text-left font-semibold text-ink-700"><span className="sr-only">Season</span></th>
                    {MONTHS.map((m) => <th key={m} scope="col" className="text-center text-xs font-semibold text-ink-500">{m}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {SEASONS.map((s) => (
                    <tr key={s.label}>
                      <th scope="row" className="pr-3 text-left font-semibold text-ink-900">{s.label}</th>
                      {MONTHS.map((m, i) => (
                        <td key={m} className="px-0.5">
                          <span className={cn('block h-7 rounded-md', s.months.includes(i) ? s.cls : 'bg-sand-100')} aria-label={s.months.includes(i) ? `${s.label} in ${m}` : undefined} />
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <th scope="row" className="pr-3 pt-3 text-left font-semibold text-ink-900">Extra evening slots</th>
                    {MONTHS.map((m, i) => {
                      const busy = SEASONS.filter((s) => s.months.includes(i)).length
                      return <td key={m} className="px-0.5 pt-3 text-center text-xs font-semibold text-ink-700">{busy ? `+${busy * 15}%` : '\u2013'}</td>
                    })}
                  </tr>
                </tbody>
              </table>
              <p className="mt-3 text-xs text-ink-500">Typical months; exact dates vary by board and university. Slot uplift figures are prototype targets.</p>
            </div>
          </Reveal>
        </div>
      </Section>

      {/* Campus partnerships */}
      <Section id="campus" labelledBy="campus-title">
        <div className="grid gap-12 rounded-[2.5rem] bg-campus-soft p-8 sm:p-14 lg:grid-cols-2">
          <Reveal>
            <Eyebrow tone="text-campus"><Building2 size={14} aria-hidden /> Campus partnerships</Eyebrow>
            <Display id="campus-title" className="text-4xl sm:text-5xl">Your counselling cell, with a whole clinical team behind it.</Display>
            <p className="mt-5 text-pretty text-ink-700">
              Most campus counselling teams are two people serving thousands. We extend them, in more languages and at night, without
              replacing them.
            </p>
            <div className="mt-8"><CTA to="/site/employers#demo">Talk to our campus team</CTA></div>
          </Reveal>
          <Reveal delay={0.1}>
            <ul className="space-y-4">
              {[
                ['Annual licence, per enrolled student', 'Students get free sessions; you get one invoice.'],
                ['Anonymous wellbeing reports', 'Themes by department and month, for groups of 10 or more.'],
                ['Shared crisis protocol', 'Your campus counsellor is looped in on risk, with the student\u2019s knowledge.'],
                ['Orientation and exam-week workshops', 'Run by our clinicians, in person or online.'],
              ].map(([t, b]) => (
                <li key={t} className="rounded-2xl bg-surface p-5">
                  <p className="font-semibold text-ink-900">{t}</p>
                  <p className="mt-1 text-pretty text-ink-700">{b}</p>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Section>

      <Section labelledBy="sfaq-title" className="pt-0 sm:pt-0">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <Reveal><Display id="sfaq-title" className="text-4xl sm:text-5xl">Before you book.</Display></Reveal>
          <Reveal delay={0.1}>
            <FAQ items={[
              { q: 'Do my parents have to know?', a: 'Not if you\u2019re 18 or over. Nothing is sent to them and you can pay by UPI from your own account. If you\u2019re under 18, a guardian needs to give consent.' },
              { q: 'Will my college see that I\u2019m using it?', a: 'No. Partner colleges see totals for groups of 10 or more students, never names, dates or topics.' },
              { q: 'My hostel room isn\u2019t private. What can I do?', a: 'Choose a chat session, or audio with earphones. Discreet mode renames the app on your phone to \u201cDaily Notes\u201d.' },
              { q: 'Is this only for exam stress?', a: 'No. Students come to us about loneliness, relationships, family pressure, identity, sleep and focus too.' },
            ]} />
          </Reveal>
        </div>
      </Section>

      <FinalCTA
        title="One conversation won't fix the semester. It might fix tonight."
        body={`Tell us what's going on. We'll show you three student-friendly therapists who are free soon.`}
        primary={{ label: 'Find a student therapist', to: '/app/welcome' }}
        secondary={{ label: 'Crisis help', to: '/site/safety' }}
      />
    </>
  )
}
