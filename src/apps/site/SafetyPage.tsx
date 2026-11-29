import { Clock, Download, Eraser, FileSearch, LogOut, MessageCircle, Phone, PenLine, Siren, Undo2 } from 'lucide-react'
import { BRAND } from '../../brand'
import { cn } from '../../components/ui'
import { SafetyArt } from './illus'
import { Display, Eyebrow, Reveal, Section, Steps } from './kit'

const tel = (n: string) => `tel:${n.replace(/[^\d+]/g, '')}`

const LINES = [
  {
    name: BRAND.crisisLine.name, org: 'Government of India, Ministry of Health', numbers: [BRAND.crisisLine.number, BRAND.crisisLine.alt],
    hours: '24/7 · free · 20 languages', body: 'The national tele-mental health helpline. Trained counsellors, with referral to a psychiatrist or local services if you need one.', primary: true,
  },
  { name: 'Emergency', org: 'Police, fire and ambulance', numbers: ['112'], hours: '24/7 · free', body: 'If you or someone else is in immediate danger, or has already hurt themselves.' },
  { name: 'iCall', org: 'Tata Institute of Social Sciences', numbers: ['9152987821'], hours: 'Mon\u2013Sat, 10 AM\u20138 PM', body: 'Free psychosocial counselling by trained professionals, by phone and email.' },
  { name: 'Vandrevala Foundation', org: 'Mental health helpline', numbers: ['+91 9999 666 555'], hours: '24/7 · calls and WhatsApp', body: 'Free, confidential support from trained counsellors, at any hour.' },
]

const RIGHTS = [
  { icon: FileSearch, t: 'See your data', b: 'Everything we hold about you, in plain language.' },
  { icon: PenLine, t: 'Correct it', b: 'Fix your name, pronouns or details any time.' },
  { icon: Download, t: 'Download it', b: 'A copy of your records, in a file you can keep.' },
  { icon: Eraser, t: 'Erase it', b: 'Delete your account and data. Confirmed in writing within 72 hours.' },
  { icon: Undo2, t: 'Withdraw consent', b: 'Turn off any use of your data, like AI note drafting, per session.' },
  { icon: MessageCircle, t: 'Raise a grievance', b: 'A named grievance officer replies within 7 days.' },
]

export function SafetyPage() {
  return (
    <>
      {/* Urgent hero: numbers first, decoration second */}
      <section aria-labelledby="safety-h1" className="site-grain relative overflow-hidden bg-clay-50 px-5 pb-20 pt-12 sm:px-8 sm:pb-24 sm:pt-20">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <Eyebrow>Crisis help</Eyebrow>
            <Display as="h1" id="safety-h1" className="text-[2.75rem] sm:text-6xl lg:text-7xl">If you&rsquo;re not safe right now, call someone now.</Display>
            <p className="mt-6 max-w-xl text-pretty text-lg leading-relaxed text-ink-700 sm:text-xl">
              You don&rsquo;t need a booking or an account. These lines are free and confidential. Tap a number to call.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a href={tel(BRAND.crisisLine.number)} className="inline-flex h-16 items-center justify-center gap-3 rounded-full bg-clay-700 px-8 text-lg font-semibold text-white shadow-lift hover:brightness-110">
                <Phone size={20} aria-hidden /> {BRAND.crisisLine.name} {BRAND.crisisLine.number}
              </a>
              <a href="tel:112" className="inline-flex h-16 items-center justify-center gap-3 rounded-full bg-ink-900 px-8 text-lg font-semibold text-white hover:bg-ink-700">
                <Siren size={20} aria-hidden /> Emergency 112
              </a>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[18rem] lg:max-w-[24rem]"><SafetyArt label="Concentric clay rings around a phone handset" /></div>
        </div>
      </section>

      <Section labelledBy="lines-title">
        <Reveal className="max-w-2xl">
          <Display id="lines-title" className="text-4xl sm:text-5xl">Helplines in India</Display>
          <p className="mt-4 text-pretty text-ink-700">Run by people trained to listen, not judge. You can call for yourself or for someone you&rsquo;re worried about.</p>
        </Reveal>
        <ul className="mt-10 grid gap-4 md:grid-cols-2">
          {LINES.map((l, i) => (
            <Reveal as="li" key={l.name} delay={i * 0.05}>
              <div className={cn('flex h-full flex-col rounded-[2rem] p-7 sm:p-8', l.primary ? 'bg-clay-700 text-white' : 'bg-surface ring-1 ring-sand-200')}>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-3xl">{l.name}</h3>
                    <p className={cn('mt-1 text-sm', l.primary ? 'text-clay-50' : 'text-ink-500')}>{l.org}</p>
                  </div>
                  <span className={cn('inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold', l.primary ? 'bg-white/15 text-white' : 'bg-sand-100 text-ink-700')}>
                    <Clock size={12} aria-hidden /> {l.hours}
                  </span>
                </div>
                <p className={cn('mt-4 max-w-md text-pretty leading-relaxed', l.primary ? 'text-clay-50' : 'text-ink-700')}>{l.body}</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-6">
                  {l.numbers.map((n) => (
                    <a key={n} href={tel(n)} aria-label={`Call ${l.name} on ${n}`} className={cn('inline-flex items-center gap-2 rounded-full px-5 py-3 font-semibold', l.primary ? 'bg-white text-clay-700' : 'bg-clay-50 text-clay-700 hover:bg-clay-100')}>
                      <Phone size={16} aria-hidden /> {n}
                    </a>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </ul>
        <p className="mt-6 rounded-2xl bg-sand-100 px-5 py-4 text-sm text-ink-700">
          <b className="font-semibold">Prototype note:</b> numbers and hours were correct when this page was written. Verify every one with the provider before launch, and re-check every quarter.
        </p>
      </Section>

      <Section labelledBy="protocol-title" className="bg-sand-50">
        <Reveal className="max-w-2xl">
          <Eyebrow>Our crisis protocol</Eyebrow>
          <Display id="protocol-title" className="text-[2.6rem] sm:text-5xl">What happens if you tell us you&rsquo;re struggling.</Display>
          <p className="mt-5 text-pretty text-lg text-ink-700">
            {BRAND.name} isn&rsquo;t an emergency service, but we never leave a risk signal sitting in a queue. This is what happens, every time.
          </p>
        </Reveal>
        <div className="mt-14">
          <Steps accent="bg-clay-700" items={[
            { title: 'We pause and show help first', meta: 'Instantly', body: `If anything you write suggests risk, matching stops and ${BRAND.crisisLine.name} appears with a one-tap call button. We\u2019d rather be wrong and kind.` },
            { title: 'A person reaches out', meta: 'Target: 5 min', body: 'You can ask our on-duty counsellor to call you. It\u2019s a human, not a bot, and the call is free.' },
            { title: 'Your therapist is told, with care', meta: 'Same day', body: 'If you have a therapist, they\u2019re informed so your next session can start from where you are.' },
            { title: 'We follow up', meta: 'Within 24 hours', body: 'A check-in message from the care team, and a priority slot if you want one.' },
            { title: 'Everything is logged and reviewed', meta: 'Weekly', body: 'Our clinical lead reviews every crisis flag and response time so the protocol keeps getting better.' },
          ]} />
        </div>
      </Section>

      <Section labelledBy="someone-title">
        <div className="grid gap-12 lg:grid-cols-2">
          <Reveal>
            <Eyebrow>Worried about someone?</Eyebrow>
            <Display id="someone-title" className="text-4xl sm:text-5xl">You don&rsquo;t need the perfect words.</Display>
            <p className="mt-5 text-pretty text-lg text-ink-700">Asking someone directly whether they&rsquo;re thinking about suicide does not put the idea in their head. It often brings relief.</p>
          </Reveal>
          <Reveal delay={0.1}>
            <ol className="space-y-4">
              {[
                ['Ask', '\u201cAre you thinking about ending your life?\u201d Say it plainly and calmly.'],
                ['Listen', 'Let them talk. You don\u2019t have to fix it or argue them out of how they feel.'],
                ['Stay', 'If they\u2019re in danger, stay with them, or keep them on the phone.'],
                ['Call together', `Dial ${BRAND.crisisLine.number} with them, or 112 if they\u2019ve already hurt themselves.`],
              ].map(([t, b], i) => (
                <li key={t} className="flex gap-5 rounded-3xl bg-surface p-6 ring-1 ring-sand-200">
                  <span className="font-serif text-3xl text-clay-700">{i + 1}</span>
                  <span><b className="block text-lg font-semibold text-ink-900">{t}</b><span className="text-pretty text-ink-700">{b}</span></span>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </Section>

      <section aria-labelledby="rights-title" className="site-grain site-grain-light bg-sage-900 px-5 py-24 text-white sm:px-8 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
            <Reveal>
              <Eyebrow tone="text-sage-200">Privacy and your rights</Eyebrow>
              <Display id="rights-title" className="text-4xl text-white sm:text-5xl">Your data belongs to you. The law says so, and so do we.</Display>
              <p className="mt-5 text-pretty text-lg text-sage-100">Under India&rsquo;s Digital Personal Data Protection Act 2023, you have these rights. In {BRAND.name}, each one is a button, not an email to a legal team.</p>
              <div className="mt-8 flex items-center gap-3 rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/15">
                <LogOut size={20} className="shrink-0 text-sage-200" aria-hidden />
                <p className="text-sm text-sage-50">Quick exit is on every screen of the app. Tap it, or press Esc twice, and you&rsquo;re on a weather page with no way Back.</p>
              </div>
            </Reveal>
            <ul className="grid gap-3 sm:grid-cols-2">
              {RIGHTS.map(({ icon: Icon, t, b }, i) => (
                <Reveal as="li" key={t} delay={i * 0.04}>
                  <div className="h-full rounded-3xl bg-white/[0.06] p-6 ring-1 ring-white/15">
                    <Icon size={20} className="text-sage-200" aria-hidden />
                    <p className="mt-4 font-semibold text-white">{t}</p>
                    <p className="mt-1 text-pretty text-sm text-sage-100">{b}</p>
                  </div>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  )
}
