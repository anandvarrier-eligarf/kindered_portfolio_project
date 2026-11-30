import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowRight, ArrowUpRight, BadgeCheck, Building2, ChevronLeft, ChevronRight, EyeOff, Languages, LogOut, Phone, ShieldCheck, UserCheck,
} from 'lucide-react'
import { BRAND } from '../../brand'
import { POLICY_HOURS } from '../../backend/actions'
import { Avatar, cn } from '../../components/ui'
import { THERAPISTS } from '../../data/therapists'
import { AUDIENCES } from './chrome'
import { CampusArt, FamilyArt, HeroOrb, PrideArt, WorkArt } from './illus'
import { CTA, Display, EASE, Eyebrow, FAQ, FinalCTA, inr, Lede, Reveal, Section, useCalm } from './kit'
import { MatchDemo } from './MatchDemo'
import { MotifStrip, Underline } from '../../theme/touches'

export const PRICE_MIN = Math.min(...THERAPISTS.map((t) => t.price))
export const PRICE_MAX = Math.max(...THERAPISTS.map((t) => t.price))

export function Home() {
  return (
    <>
      <Hero />
      <TrustStrip />
      <WhoFor />
      <MatchDemo />
      <Showcase />
      <SafetyPrivacy />
      <Pricing />
      <Stories />
      <Section labelledBy="faq-title" className="bg-canvas">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <Reveal>
            <Eyebrow>Questions</Eyebrow>
            <Display id="faq-title" className="text-4xl sm:text-5xl">What people ask before they book.</Display>
            <p className="mt-5 max-w-sm text-pretty text-ink-700">
              Still unsure? Book the free 15-minute intro call. You can ask your therapist anything, including whether they&rsquo;re right for you.
            </p>
          </Reveal>
          <Reveal delay={0.1}><FAQ items={HOME_FAQ} /></Reveal>
        </div>
      </Section>
      <FinalCTA
        title={<>The first conversation is the hardest. We&rsquo;ll make it easier.</>}
        body="Five minutes to tell us what's going on. Three therapists who fit, with reasons. A free intro call before you pay for anything."
        primary={{ label: 'Find your therapist', to: '/app/welcome' }}
        secondary={{ label: 'See how it works', to: '/site/how-it-works' }}
      />
    </>
  )
}

/* ------------------------------------------------------------------ hero */

function Hero() {
  const reduce = useCalm()
  const fade = (d: number) => ({
    initial: reduce ? false : { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, ease: EASE, delay: d },
  })
  return (
    <section aria-labelledby="hero-title" className="site-grain relative overflow-hidden bg-canvas px-5 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-16 lg:pt-20">
      <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.1fr_1fr] lg:gap-10">
        <div>
          <motion.p {...fade(0)} className="mb-7 inline-flex items-center gap-2 rounded-full bg-surface py-1.5 pl-1.5 pr-4 text-sm text-ink-700 shadow-soft ring-1 ring-sand-200">
            <span className="rounded-full bg-sage-100 px-2.5 py-0.5 text-xs font-semibold text-sage-700">New</span>
            Now in 10 Indian languages
          </motion.p>
          <motion.h1 {...fade(0.08)} id="hero-title" className="site-display text-balance font-serif text-[3.1rem] font-normal leading-[0.98] text-ink-900 sm:text-7xl lg:text-[5.5rem]">
            Therapy that starts with <Underline className="site-italic text-clay-700" fallbackClassName="site-italic site-underline text-clay-700" lead="being ">understood.</Underline>
          </motion.h1>
          <motion.div {...fade(0.16)}>
            <Lede className="mt-7 max-w-xl">
              Tell us what&rsquo;s going on in your own words. We match you with a verified therapist who speaks your language,
              and show you exactly why they&rsquo;re a fit. Most people book in under ten minutes.
            </Lede>
          </motion.div>
          <motion.div {...fade(0.24)} className="mt-10 flex flex-col gap-3 sm:flex-row">
            <CTA to="/app/welcome">Find your therapist</CTA>
            <CTA to="/site/employers" variant="secondary" arrow={false}><Building2 size={18} aria-hidden /> For employers</CTA>
          </motion.div>
          <motion.ul {...fade(0.32)} className="mt-9 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-ink-700">
            {['Free 15-minute intro call', 'Switch therapist any time', `Sessions from ${inr(PRICE_MIN)}`].map((x) => (
              <li key={x} className="flex items-center gap-2"><span aria-hidden className="h-1.5 w-1.5 rounded-full bg-sage-500" />{x}</li>
            ))}
          </motion.ul>
          <MotifStrip className="mt-9 max-w-lg" count={9} size={22} />
        </div>
        <div className="mx-auto w-full max-w-[22rem] sm:max-w-[30rem] lg:max-w-[34rem]">
          <HeroOrb />
          <p className="mt-6 text-center text-xs text-ink-500 lg:hidden">Breathe with it if you like: four seconds in, four out.</p>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ trust */

function TrustStrip() {
  const items = [
    { icon: BadgeCheck, label: 'RCI-verified therapists' },
    { icon: Languages, label: '10 Indian languages' },
    { icon: ShieldCheck, label: 'DPDP-compliant by design' },
    { icon: Phone, label: `${BRAND.crisisLine.name} crisis handoff` },
  ]
  return (
    <section aria-label="Why people trust us" className="border-y border-sand-200 bg-sand-50 px-5 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 py-7">
        <ul className="grid grid-cols-2 gap-x-6 gap-y-4 sm:flex sm:flex-wrap sm:justify-between sm:gap-x-10">
          {items.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-2.5 text-[15px] font-semibold text-ink-900">
              <Icon size={18} className="shrink-0 text-sage-600" aria-hidden /> {label}
            </li>
          ))}
        </ul>
        <p className="text-xs text-ink-500">Prototype: these describe the intended service, not a live one.</p>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ who it's for */

const WHO = [
  {
    ...AUDIENCES[0], art: FamilyArt, bg: 'bg-family-soft', title: 'For parents',
    body: 'Child specialists who work with you and still give your child a private space of their own.', cta: 'For families',
  },
  {
    ...AUDIENCES[1], art: CampusArt, bg: 'bg-campus-soft', title: 'For students',
    body: 'Student rates, campus partners and therapists who are awake when you are, the night before a paper.', cta: 'For students',
  },
  {
    ...AUDIENCES[2], art: PrideArt, bg: 'bg-pride-soft', title: 'For queer and trans people',
    body: 'Only therapists we\u2019ve checked for affirming practice. Your identity is never the problem to fix.', cta: 'Affirming care',
  },
  {
    ...AUDIENCES[3], art: WorkArt, bg: 'bg-work-soft', title: 'For teams',
    body: 'Sessions on your employer, with reports that never show a name. Not to HR, not to your manager.', cta: 'For workplaces',
  },
]

function WhoFor() {
  return (
    <Section labelledBy="who-title">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <Reveal className="max-w-2xl">
          <Eyebrow>Who it&rsquo;s for</Eyebrow>
          <Display id="who-title" className="text-[2.6rem] sm:text-6xl">Four ways in. One standard of care.</Display>
        </Reveal>
        <Reveal delay={0.1} className="max-w-sm">
          <p className="text-pretty text-ink-700">
            Each door changes who we show you first and what privacy you get by default. The clinical bar behind every door is the same.
          </p>
        </Reveal>
      </div>
      <ul className="mt-14 grid gap-5 md:grid-cols-2">
        {WHO.map((w, i) => (
          <Reveal as="li" key={w.to} delay={i * 0.07}>
            <Link to={w.to} className={cn('group relative flex h-full min-h-[23rem] flex-col overflow-hidden rounded-[2rem] p-7 transition-shadow hover:shadow-lift sm:min-h-[22rem] sm:p-9', w.bg)}>
              <div aria-hidden className="pointer-events-none absolute -bottom-8 -right-8 h-44 w-44 transition-transform duration-700 ease-[var(--ease-calm)] group-hover:-translate-y-2 group-hover:scale-105 sm:h-72 sm:w-72">
                <w.art />
              </div>
              <span className="inline-flex w-fit items-center gap-2 rounded-full bg-surface/80 px-3 py-1.5 text-sm font-semibold text-ink-900">
                <w.icon size={16} aria-hidden /> {w.label}
              </span>
              <h3 className="relative mt-8 max-w-[16rem] font-serif text-4xl leading-[1.05] text-ink-900 sm:max-w-xs">{w.title}</h3>
              <p className="relative mt-4 max-w-[17rem] text-pretty leading-relaxed text-ink-700 sm:max-w-[15rem] lg:max-w-[16rem]">{w.body}</p>
              <span className="relative mt-auto inline-flex items-center gap-2 pt-8 font-semibold text-ink-900">
                {w.cta} <ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>
    </Section>
  )
}

/* ------------------------------------------------------------------ therapist showcase */

function Showcase() {
  const track = useRef<HTMLUListElement>(null)
  const scroll = (dir: 1 | -1) => {
    const el = track.current
    if (!el) return
    const card = el.querySelector('li')
    el.scrollBy({ left: dir * ((card?.clientWidth ?? 320) + 20), behavior: 'smooth' })
  }
  return (
    <section aria-labelledby="showcase-title" className="overflow-hidden py-24 sm:py-32">
      <div className="px-5 sm:px-8"><div className="mx-auto flex max-w-6xl flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <Reveal className="max-w-2xl">
          <Eyebrow>The therapists</Eyebrow>
          <Display id="showcase-title" className="text-[2.6rem] sm:text-6xl">People first. Credentials checked.</Display>
          <p className="mt-5 max-w-xl text-pretty text-ink-700">
            Clinical and counselling psychologists from NIMHANS, TISS, AIIMS and more. Each one is interviewed by our clinical team before
            their profile goes live. This is how they describe their work.
          </p>
        </Reveal>
        <div className="flex gap-2">
          <button onClick={() => scroll(-1)} aria-label="Previous therapists" className="grid h-12 w-12 place-items-center rounded-full ring-1 ring-sand-300 hover:bg-sand-100"><ChevronLeft size={20} aria-hidden /></button>
          <button onClick={() => scroll(1)} aria-label="Next therapists" className="grid h-12 w-12 place-items-center rounded-full ring-1 ring-sand-300 hover:bg-sand-100"><ChevronRight size={20} aria-hidden /></button>
        </div>
      </div></div>
      <ul
        ref={track}
        tabIndex={0}
        aria-label="Therapist profiles, scroll horizontally"
        className="site-snap scrollbar-none mt-12 flex gap-5 overflow-x-auto scroll-px-5 px-5 pb-4 sm:scroll-px-8 sm:px-8 xl:scroll-px-[calc((100%-72rem)/2)] xl:px-[calc((100%-72rem)/2)]"
      >
        {THERAPISTS.map((t) => (
          <li key={t.id} className="w-[19rem] shrink-0 sm:w-[22rem]">
            <article className="flex h-full flex-col rounded-[2rem] bg-surface p-7 shadow-soft ring-1 ring-sand-200/70">
              <div className="flex items-start justify-between">
                <Avatar name={t.name} hue={t.hue} size={68} />
                <span className="rounded-full bg-sand-100 px-3 py-1 text-xs font-semibold text-ink-700">{t.city}</span>
              </div>
              <blockquote className="mt-7 font-serif text-[1.65rem] leading-[1.18] text-ink-900">&ldquo;{t.inTheirWords}&rdquo;</blockquote>
              <div className="mt-auto pt-8">
                <p className="font-semibold text-ink-900">{t.name} <span className="font-normal text-ink-500">({t.pronouns})</span></p>
                <p className="text-sm text-ink-500">{t.title} · {t.yearsExp} yrs</p>
                <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-700"><Languages size={15} className="text-sage-600" aria-hidden /> {t.languages.join(', ')}</p>
              </div>
            </article>
          </li>
        ))}
        <li className="w-[19rem] shrink-0 sm:w-[22rem]">
          <Link to="/app/welcome" className="flex h-full min-h-[24rem] flex-col justify-between rounded-[2rem] bg-sage-700 p-7 text-white transition-colors hover:bg-sage-900">
            <p className="font-serif text-3xl leading-tight">Not sure who to pick? You don&rsquo;t have to.</p>
            <span className="inline-flex items-center gap-2 font-semibold">Get matched <ArrowRight size={18} aria-hidden /></span>
          </Link>
        </li>
      </ul>
      <p className="mx-5 mt-4 text-xs text-ink-500 sm:mx-8 xl:mx-[calc((100%-72rem)/2)]">All therapist profiles in this prototype are fictional. Registration numbers are samples.</p>
    </section>
  )
}

/* ------------------------------------------------------------------ safety & privacy */

function SafetyPrivacy() {
  const items = [
    {
      icon: Phone, title: 'A crisis protocol, not a disclaimer',
      body: <>If you mention harming yourself, matching pauses and {BRAND.crisisLine.name} ({BRAND.crisisLine.number}) appears first. Our on-duty counsellor aims to reach you within 5 minutes.</>,
    },
    { icon: LogOut, title: 'Quick exit, everywhere', body: 'One tap, or Esc twice, swaps the page for a weather search and clears it from Back.' },
    { icon: EyeOff, title: 'Discreet mode', body: 'The app becomes \u201cDaily Notes\u201d and notifications say \u201cReminder\u201d, nothing more.' },
    { icon: ShieldCheck, title: 'Your DPDP rights, one tap away', body: 'See, correct, download or erase your data. Withdraw consent any time. A named grievance officer answers within 7 days.' },
    { icon: UserCheck, title: 'Your employer never sees names', body: 'Companies see totals for groups of 10 or more. Never who booked, when, or why.' },
  ]
  return (
    <Section labelledBy="safety-title" className="site-grain bg-sand-100">
      <div className="grid gap-14 lg:grid-cols-[1fr_1.35fr]">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <Eyebrow>Safety and privacy</Eyebrow>
          <Display id="safety-title" className="text-[2.6rem] sm:text-6xl">Designed for shared phones and hard nights.</Display>
          <p className="mt-6 max-w-md text-pretty text-lg leading-relaxed text-ink-700">
            In many Indian homes, a phone is shared and privacy is rare. We built for that from the first screen, not as a settings page you
            have to find.
          </p>
          <Link to="/site/safety" className="mt-8 inline-flex items-center gap-2 font-semibold text-clay-700 hover:underline">
            Crisis resources and our protocol <ArrowUpRight size={18} aria-hidden />
          </Link>
        </Reveal>
        <ul className="grid gap-4 sm:grid-cols-2">
          {items.map((it, i) => (
            <Reveal as="li" key={it.title} delay={i * 0.06} className={cn(i === 0 && 'sm:col-span-2')}>
              <div className={cn('h-full rounded-3xl p-7', i === 0 ? 'bg-clay-700 text-white' : 'bg-surface ring-1 ring-sand-200')}>
                <span className={cn('grid h-11 w-11 place-items-center rounded-2xl', i === 0 ? 'bg-white/15 text-white' : 'bg-sage-50 text-sage-700')}>
                  <it.icon size={20} aria-hidden />
                </span>
                <h3 className={cn('mt-5 text-xl font-semibold', i === 0 ? 'text-white' : 'text-ink-900')}>{it.title}</h3>
                <p className={cn('mt-2 text-pretty leading-relaxed', i === 0 ? 'text-clay-50' : 'text-ink-700')}>{it.body}</p>
                {i === 0 && (
                  <a href={`tel:${BRAND.crisisLine.number}`} className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-semibold text-clay-700">
                    <Phone size={16} aria-hidden /> Call {BRAND.crisisLine.number}
                  </a>
                )}
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </Section>
  )
}

/* ------------------------------------------------------------------ pricing */

function Pricing() {
  const plans = [
    {
      name: 'Pay per session', price: `${inr(PRICE_MIN)}\u2013${inr(PRICE_MAX).replace('\u20B9', '')}`, unit: 'per 50-min session',
      body: 'Each therapist sets their own fee within our band. You see it before you book, and that\u2019s what you pay.',
      points: ['Free 15-minute intro call', `Free reschedule up to ${POLICY_HOURS} hours before`, 'UPI, cards and netbanking'],
      tone: 'bg-surface ring-1 ring-sand-200',
    },
    {
      name: 'Students', price: 'from \u20B9600', unit: 'with a valid college ID',
      body: 'Up to 40% off with student-friendly therapists. At partner campuses, your first six sessions are on your college.',
      points: ['Late-night slots till 11 PM', 'Verified with your college email', 'No parent account needed if you\u2019re 18+'],
      tone: 'bg-campus-soft', link: { to: '/site/students', label: 'Student pricing' },
    },
    {
      name: 'Session packs', price: 'save 10\u201315%', unit: 'on 4 or 8 sessions',
      body: 'Most people feel a shift between sessions four and eight. Packs make that easier to commit to.',
      points: ['4 sessions: 10% off', '8 sessions: 15% off', 'Unused sessions refunded, no questions'],
      tone: 'bg-surface ring-1 ring-sand-200', featured: true,
    },
    {
      name: 'Employers', price: 'from \u20B989', unit: 'per employee per month',
      body: 'Pooled session credits, manager training and anonymous reports. Your team books like any other client.',
      points: ['Aggregate reports, groups of 10+', '24/7 crisis line on every plan', 'Live in two weeks'],
      tone: 'bg-work-soft', link: { to: '/site/employers', label: 'Employer plans' },
    },
  ]
  return (
    <Section id="pricing" labelledBy="pricing-title">
      <div className="mx-auto max-w-3xl text-center">
        <Reveal>
          <Eyebrow className="justify-center">Pricing</Eyebrow>
          <Display id="pricing-title" className="text-[2.6rem] sm:text-6xl">Clear prices, shown before you book.</Display>
          <Lede className="mx-auto mt-5 max-w-xl">No subscription you forget to cancel. Pay for the session you have, or let your college or employer cover it.</Lede>
        </Reveal>
      </div>
      <ul className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((p, i) => (
          <Reveal as="li" key={p.name} delay={i * 0.06}>
            <div className={cn('relative flex h-full flex-col rounded-[1.75rem] p-7', p.tone, p.featured && 'ring-2 ring-sage-700')}>
              {p.featured && <span className="absolute -top-3 left-7 rounded-full bg-sage-700 px-3 py-1 text-xs font-semibold text-white">Most chosen</span>}
              <h3 className="font-semibold text-ink-900">{p.name}</h3>
              <p className="mt-4 font-serif text-[2.1rem] leading-none text-ink-900">{p.price}</p>
              <p className="mt-2 text-sm text-ink-500">{p.unit}</p>
              <p className="mt-5 text-pretty text-[15px] leading-relaxed text-ink-700">{p.body}</p>
              <ul className="mt-5 space-y-2 border-t border-ink-900/10 pt-5 text-sm text-ink-700">
                {p.points.map((pt) => <li key={pt} className="flex gap-2"><span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sage-500" />{pt}</li>)}
              </ul>
              {p.link && (
                <Link to={p.link.to} className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-ink-900 hover:underline">
                  {p.link.label} <ArrowRight size={16} aria-hidden />
                </Link>
              )}
            </div>
          </Reveal>
        ))}
      </ul>
      <p className="mt-6 text-center text-sm text-ink-500">Prices are prototype figures, inclusive of GST. Psychiatry consults follow the Telemedicine Practice Guidelines 2020.</p>
    </Section>
  )
}

/* ------------------------------------------------------------------ testimonials */

function Stories() {
  const side = [
    { q: 'He knew what a placement week feels like. I didn\u2019t have to explain why one interview felt like my whole future.', who: 'Engineering student, Hyderabad' },
    { q: 'My daughter tells me she likes her sessions. That\u2019s all I wanted. She doesn\u2019t have to tell me what she says there.', who: 'Parent of a 14-year-old, Pune' },
  ]
  return (
    <Section labelledBy="stories-title" className="bg-canvas pt-8 sm:pt-12">
      <Reveal>
        <Eyebrow>In their words</Eyebrow>
        <h2 id="stories-title" className="sr-only">Stories from people who used {BRAND.name}</h2>
      </Reveal>
      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
        <Reveal>
          <figure className="relative h-full rounded-[2rem] bg-pride-soft p-8 sm:p-12">
            <span aria-hidden className="font-serif text-8xl leading-none text-pride/40">&ldquo;</span>
            <blockquote className="site-display -mt-6 text-balance font-serif text-3xl leading-[1.15] text-ink-900 sm:text-[2.75rem]">
              For the first time, I spent a session on what I came in with, not on explaining who I am.
            </blockquote>
            <figcaption className="mt-8 flex items-center gap-3 text-ink-700">
              <Avatar name="A K" hue={280} size={40} /> <span><b className="font-semibold text-ink-900">Designer, 26</b>, Delhi · saw a queer-affirmative therapist</span>
            </figcaption>
          </figure>
        </Reveal>
        <div className="flex flex-col gap-8">
          {side.map((s, i) => (
            <Reveal key={s.who} delay={0.1 + i * 0.08}>
              <figure className="border-l-2 border-clay-500 pl-6">
                <blockquote className="font-serif text-2xl leading-snug text-ink-900">&ldquo;{s.q}&rdquo;</blockquote>
                <figcaption className="mt-4 text-sm font-semibold text-ink-700">{s.who}</figcaption>
              </figure>
            </Reveal>
          ))}
          <p className="text-xs text-ink-500">Illustrative stories written for this prototype. Not real clients.</p>
        </div>
      </div>
    </Section>
  )
}

/* ------------------------------------------------------------------ FAQ */

const HOME_FAQ = [
  {
    q: 'How is this different from scrolling a list of therapists?',
    a: 'You describe what\u2019s going on and we suggest three people, each with plain reasons: the topics they work with, the languages they speak, the kind of care you asked for and when they\u2019re free. You can still browse everyone if you prefer.',
  },
  {
    q: 'Who are the therapists?',
    a: 'Clinical psychologists registered with the Rehabilitation Council of India (RCI), counselling psychologists with a master\u2019s degree and supervised practice, and psychiatrists registered with the NMC. We check every licence and interview every therapist before they can take clients.',
  },
  {
    q: 'What if my therapist isn\u2019t right for me?',
    a: 'Switch from your sessions page in two taps. You don\u2019t have to explain or have an awkward conversation, and your next match learns from what didn\u2019t fit.',
  },
  {
    q: 'Will my parents or employer find out?',
    a: 'Employers only see totals for groups of 10 or more people, never names. If you\u2019re over 18, nobody is told anything. For under-18s, parents see attendance and summaries the therapist shares with the child\u2019s agreement, unless there\u2019s a safety concern.',
  },
  {
    q: 'Does AI do the therapy?',
    a: 'No. AI helps turn what you write into topics you can edit, and helps therapists draft notes they review and sign. A human therapist makes every clinical decision, and you can skip the AI step entirely.',
  },
  {
    q: 'Can I use this in an emergency?',
    a: <>We&rsquo;re not an emergency service. If you&rsquo;re in danger, call 112. If you&rsquo;re thinking about suicide, call {BRAND.crisisLine.name} on <a className="font-semibold text-clay-700 underline" href={`tel:${BRAND.crisisLine.number}`}>{BRAND.crisisLine.number}</a>, free and 24/7. We show these numbers the moment anything you write suggests you&rsquo;re at risk.</>,
  },
]
