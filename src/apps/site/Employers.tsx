import { useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Calculator, CalendarCheck, CircleCheck, Clock, EyeOff, LoaderCircle, Lock, Phone, Presentation, Users } from 'lucide-react'
import { BRAND } from '../../brand'
import { delay } from '../../backend/db'
import { cn } from '../../components/ui'
import { WorkArt } from './illus'
import { Check, CTA, Display, EASE, Eyebrow, FAQ, FinalCTA, inr, inrShort, PageHero, Reveal, Section, useToast } from './kit'

/* ------------------------------------------------------------------ plans */

const PLANS = [
  {
    id: 'starter', name: 'Starter', pepm: 149, range: '50\u2013200 employees', min: 0,
    blurb: 'For start-ups that want real support, not a perk nobody uses.',
    points: ['2 pooled sessions per employee per year', '24/7 crisis line for everyone', 'Quarterly anonymous report', 'Live in two weeks'],
  },
  {
    id: 'growth', name: 'Growth', pepm: 119, range: '200\u20132,000 employees', min: 200, featured: true,
    blurb: 'For teams scaling fast, where managers need help too.',
    points: ['4 pooled sessions per employee per year', 'Manager training, twice a year', 'Monthly anonymous reports', 'Named success manager', 'HRIS eligibility sync'],
  },
  {
    id: 'enterprise', name: 'Enterprise', pepm: 89, range: '2,000+ employees', min: 2000,
    blurb: 'For organisations across cities, shifts and languages.',
    points: ['Custom session credits and dependants', 'On-site workshops in your offices', 'SSO, DPA review and audit log access', 'Dedicated clinical lead', '99.9% uptime SLA'],
  },
] as const

const planFor = (n: number) => [...PLANS].reverse().find((p) => n >= p.min) ?? PLANS[0]

/* ------------------------------------------------------------------ ROI assumptions */

const A = {
  mhShareOfAttrition: 0.25, // share of leavers whose exit is linked to stress or burnout
  replacementCost: 0.5, // cost to replace a leaver, as a share of annual salary
  productivityLoss: 0.03, // payroll lost to presenteeism and absence linked to poor mental health
  reduction: 0.2, // share of those costs the programme is assumed to recover
}

export function Employers() {
  return (
    <>
      <PageHero
        eyebrow="For employers" eyebrowTone="text-sage-700"
        title="Support your people. Never see their names."
        lede="Verified therapists for every employee, in their language, usually within 48 hours. You get anonymous trends you can act on. They get help they actually trust enough to use."
        actions={<>
          <CTA to="/site/employers#demo">Book a demo</CTA>
          <CTA to="/site/employers#roi" variant="secondary" arrow={false}><Calculator size={18} aria-hidden /> Estimate your ROI</CTA>
        </>}
        art={<WorkArt label="A grid of people where a group of ten or more is merged into one shape, showing aggregate-only reporting" />}
        bg="bg-[#f3f6f2]"
      />

      {/* Stats */}
      <section aria-label="The cost of doing nothing" className="border-y border-sand-200 bg-surface px-5 py-14 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <ul className="grid gap-10 md:grid-cols-3">
            {[
              ['80%', 'of Indian employees reported a mental health concern in the past year.', 'Deloitte, 2022'],
              ['$14 bn', 'estimated yearly cost to Indian employers from absence, presenteeism and attrition.', 'Deloitte, 2022'],
              ['5%', 'typical take-up of traditional EAPs. People don\u2019t use what they think HR can see.', 'Industry estimate'],
            ].map(([n, t, s], i) => (
              <Reveal as="li" key={n} delay={i * 0.06}>
                <p className="site-display font-serif text-6xl text-ink-900">{n}</p>
                <p className="mt-3 max-w-xs text-pretty text-ink-700">{t}</p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-ink-500">{s}</p>
              </Reveal>
            ))}
          </ul>
          <p className="mt-10 text-xs text-ink-500">Public figures quoted for this prototype. Verify sources before launch.</p>
        </div>
      </section>

      <Anonymity />

      {/* Value */}
      <Section labelledBy="value-title">
        <Reveal className="max-w-2xl">
          <Eyebrow tone="text-sage-700">What your team gets</Eyebrow>
          <Display id="value-title" className="text-[2.6rem] sm:text-6xl">Care people book on a Tuesday, not just in a crisis.</Display>
        </Reveal>
        <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Clock, t: 'First session in 48 hours', b: 'Not a three-week waitlist. Most employees book the same day they sign up.' },
            { icon: Users, t: 'Matched, not assigned', b: 'Three therapists who fit, by topic and language, with reasons they can read.' },
            { icon: Presentation, t: 'Managers who know what to say', b: 'Workshops on spotting burnout and having the first conversation.' },
            { icon: Phone, t: '24/7 crisis cover', b: `A clear path to ${BRAND.crisisLine.name} and our on-duty counsellor, any hour.` },
          ].map(({ icon: Icon, t, b }, i) => (
            <Reveal as="li" key={t} delay={i * 0.06}>
              <div className="h-full rounded-3xl bg-surface p-7 ring-1 ring-sand-200">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-work-soft text-sage-700"><Icon size={20} aria-hidden /></span>
                <h3 className="mt-5 text-lg font-semibold text-ink-900">{t}</h3>
                <p className="mt-2 text-pretty leading-relaxed text-ink-700">{b}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </Section>

      <RoiCalculator />
      <Plans />
      <DemoForm />

      <Section labelledBy="efaq-title">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <Reveal><Display id="efaq-title" className="text-4xl sm:text-5xl">Questions from HR and legal.</Display></Reveal>
          <Reveal delay={0.1}>
            <FAQ items={[
              { q: 'Can we see which employees use it?', a: 'No, and the contract says so. Reports are aggregate only, for groups of 10 or more. Smaller groups are merged into the next level up or hidden.' },
              { q: 'How does eligibility work without sharing names?', a: 'You share a hashed list of work emails, or connect your HRIS. We use it only to confirm someone is eligible, then forget the link between the email and their care.' },
              { q: 'Are you DPDP-compliant?', a: 'We are built for the DPDP Act and Rules: consent per purpose, data minimisation, breach notice within 72 hours and a named grievance officer. We\u2019ll share our DPA and security pack during evaluation.' },
              { q: 'Can dependants use it?', a: 'Yes on Growth and Enterprise. Spouses, parents and children can be added, with parental consent for anyone under 18.' },
            ]} />
          </Reveal>
        </div>
      </Section>

      <FinalCTA
        title="Two weeks from contract to first session."
        body="We'll set up eligibility, run a launch session for managers, and send your first anonymous report after 30 days."
        primary={{ label: 'Book a demo', to: '/site/employers#demo' }}
        secondary={{ label: 'How care works', to: '/site/how-it-works' }}
      />
    </>
  )
}

/* ------------------------------------------------------------------ anonymity */

function Anonymity() {
  const rows = [
    { team: 'Engineering', n: 142, sessions: 61, themes: 'Stress, sleep' },
    { team: 'Sales', n: 88, sessions: 34, themes: 'Burnout, anxiety' },
    { team: 'Customer support', n: 46, sessions: 22, themes: 'Stress, low mood' },
    { team: 'Design', n: 8, hidden: true },
  ]
  return (
    <section aria-labelledby="anon-title" className="site-grain site-grain-light relative overflow-hidden bg-sage-900 px-5 py-24 text-white sm:px-8 sm:py-32">
      <div aria-hidden className="site-morph absolute -right-40 top-10 h-[30rem] w-[30rem] bg-sage-700/50" />
      <div className="relative mx-auto grid max-w-6xl gap-14 lg:grid-cols-[1fr_1.15fr] lg:items-center">
        <Reveal>
          <Eyebrow tone="text-sage-200">The anonymity guarantee</Eyebrow>
          <Display id="anon-title" className="text-[2.6rem] text-white sm:text-6xl">The 10-person rule.</Display>
          <p className="mt-6 max-w-md text-pretty text-lg leading-relaxed text-sage-100">
            You only ever see numbers for groups of 10 or more people. Smaller teams are folded into the level above, or hidden. No names,
            no session dates, no notes. It&rsquo;s in the contract, and in the code.
          </p>
          <ul className="mt-8 space-y-3 text-sage-50">
            {['No individual usage, ever', 'No dates that could identify someone', 'Clinical notes never leave the therapist', 'Employees told this before they sign up'].map((x) => (
              <li key={x} className="flex gap-3"><CircleCheck size={20} className="mt-0.5 shrink-0 text-sage-200" aria-hidden /> {x}</li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={0.1}>
          <figure className="rounded-[2rem] bg-canvas p-6 text-ink-900 shadow-lift sm:p-8">
            <figcaption className="flex items-center justify-between">
              <span className="font-semibold">Monthly report · Acme Fintech</span>
              <span className="rounded-full bg-sand-100 px-3 py-1 text-xs font-semibold text-ink-700">Sample</span>
            </figcaption>
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[['18%', 'monthly active'], ['117', 'sessions'], ['4.8', 'avg. rating']].map(([v, l]) => (
                <div key={l} className="rounded-2xl bg-surface p-4 ring-1 ring-sand-200">
                  <p className="font-serif text-3xl">{v}</p>
                  <p className="text-xs text-ink-500">{l}</p>
                </div>
              ))}
            </div>
            <table className="mt-6 w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-ink-500">
                <tr><th className="pb-2 pr-3 font-semibold">Team</th><th className="pb-2 pr-3 font-semibold">Size</th><th className="pb-2 pr-3 font-semibold">Sessions</th><th className="hidden pb-2 font-semibold sm:table-cell">Top themes</th></tr>
              </thead>
              <tbody className="divide-y divide-sand-200">
                {rows.map((r) => (
                  <tr key={r.team} className={cn(r.hidden && 'text-ink-500')}>
                    <td className="py-3 font-semibold">{r.team}</td>
                    <td className="py-3">{r.n}</td>
                    {r.hidden ? (
                      <td colSpan={2} className="py-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-2.5 py-1 text-xs font-semibold text-ink-700"><Lock size={12} aria-hidden /> Hidden: fewer than 10 people</span>
                      </td>
                    ) : (
                      <>
                        <td className="py-3">{r.sessions}</td>
                        <td className="hidden py-3 sm:table-cell">{r.themes}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </figure>
        </Reveal>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ ROI */

function RoiCalculator() {
  const [employees, setEmployees] = useState(500)
  const [salaryL, setSalaryL] = useState(12)
  const [attrition, setAttrition] = useState(18)

  const r = useMemo(() => {
    const salary = salaryL * 1e5
    const payroll = employees * salary
    const attritionCost = employees * (attrition / 100) * A.mhShareOfAttrition * salary * A.replacementCost
    const productivityCost = payroll * A.productivityLoss
    const burnout = attritionCost + productivityCost
    const plan = planFor(employees)
    const planCost = employees * plan.pepm * 12
    const saving = burnout * A.reduction
    return { attritionCost, productivityCost, burnout, plan, planCost, saving, net: saving - planCost, roi: saving / planCost }
  }, [employees, salaryL, attrition])

  const max = Math.max(r.burnout, r.planCost)

  return (
    <Section id="roi" labelledBy="roi-title" className="bg-sand-50">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <Reveal>
          <Eyebrow tone="text-sage-700">ROI calculator</Eyebrow>
          <Display id="roi-title" className="text-[2.6rem] sm:text-5xl">What burnout is already costing you.</Display>
          <p className="mt-5 text-pretty text-lg text-ink-700">Move the sliders to match your company. Every assumption is listed below, so your finance team can check our maths.</p>
          <div className="mt-10 space-y-8">
            <Slider label="Employees" value={employees} min={50} max={10000} step={10} onChange={setEmployees} display={employees.toLocaleString('en-IN')} />
            <Slider label="Average annual salary" value={salaryL} min={3} max={60} step={0.5} onChange={setSalaryL} display={`\u20B9${salaryL} lakh`} />
            <Slider label="Current yearly attrition" value={attrition} min={3} max={45} step={1} onChange={setAttrition} display={`${attrition}%`} />
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="rounded-[2rem] bg-surface p-6 shadow-soft ring-1 ring-sand-200 sm:p-9" aria-live="polite">
            <p className="text-sm font-semibold text-ink-700">Estimated yearly cost of burnout</p>
            <p className="site-display mt-1 font-serif text-6xl text-clay-700 sm:text-7xl">{inrShort(r.burnout)}</p>
            <div className="mt-8 space-y-5">
              <Bar label="Burnout-linked attrition" value={r.attritionCost} max={max} cls="bg-clay-500" />
              <Bar label="Lost productivity" value={r.productivityCost} max={max} cls="bg-family" />
              <Bar label={`${BRAND.name} ${r.plan.name} plan (${inr(r.plan.pepm)}/employee/month)`} value={r.planCost} max={max} cls="bg-sage-500" />
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-sage-50 p-5">
                <p className="text-sm text-ink-700">Estimated yearly saving</p>
                <p className="mt-1 font-serif text-3xl text-sage-700">{inrShort(r.saving)}</p>
              </div>
              <div className="rounded-2xl bg-sage-700 p-5 text-white">
                <p className="text-sm text-sage-100">Return on plan cost</p>
                <p className="mt-1 font-serif text-3xl">{r.roi.toFixed(1)}&times;</p>
              </div>
            </div>
            <details className="group mt-7 rounded-2xl bg-sand-50 p-5 ring-1 ring-sand-200">
              <summary className="cursor-pointer list-none font-semibold text-ink-900 marker:hidden">
                <span className="flex items-center justify-between">Assumptions <span className="text-sm font-medium text-ink-500 group-open:hidden">Show</span><span className="hidden text-sm font-medium text-ink-500 group-open:inline">Hide</span></span>
              </summary>
              <ul className="mt-4 space-y-2 text-sm leading-relaxed text-ink-700">
                <li>{pct(A.mhShareOfAttrition)} of leavers cite stress or burnout as a main reason.</li>
                <li>Replacing a leaver costs {pct(A.replacementCost)} of their annual salary (hiring, notice gaps, ramp-up).</li>
                <li>{pct(A.productivityLoss)} of payroll is lost to presenteeism and absence linked to poor mental health.</li>
                <li>The programme recovers {pct(A.reduction)} of those costs. This is a hypothesis to test in a 6-month pilot.</li>
                <li>Plan price is chosen by company size and excludes GST.</li>
              </ul>
            </details>
            <p className="mt-4 text-xs text-ink-500">Illustrative estimate, not financial advice.</p>
          </div>
        </Reveal>
      </div>
    </Section>
  )
}

const pct = (n: number) => `${Math.round(n * 100)}%`

function Slider({ label, value, min, max, step, onChange, display }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; display: string }) {
  const id = useId()
  const fill = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="font-semibold text-ink-900">{label}</label>
        <span className="font-serif text-2xl text-ink-900">{display}</span>
      </div>
      <input
        id={id} type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={display}
        className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full accent-[var(--color-sage-700)]"
        style={{ background: `linear-gradient(to right, var(--color-sage-500) ${fill}%, var(--color-sand-200) ${fill}%)` }}
      />
    </div>
  )
}

function Bar({ label, value, max, cls }: { label: string; value: number; max: number; cls: string }) {
  return (
    <div>
      <div className="flex justify-between gap-4 text-sm">
        <span className="text-ink-700">{label}</span>
        <span className="shrink-0 font-semibold text-ink-900">{inrShort(value)}</span>
      </div>
      <div className="mt-2 h-3 overflow-hidden rounded-full bg-sand-100">
        <motion.div className={cn('h-full rounded-full', cls)} initial={false} animate={{ width: `${Math.max(1.5, (value / max) * 100)}%` }} transition={{ duration: 0.6, ease: EASE }} />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ plans */

function Plans() {
  return (
    <Section id="plans" labelledBy="plans-title">
      <div className="mx-auto max-w-2xl text-center">
        <Reveal>
          <Eyebrow tone="text-sage-700" className="justify-center">Plans</Eyebrow>
          <Display id="plans-title" className="text-[2.6rem] sm:text-6xl">Priced per employee. Billed simply.</Display>
          <p className="mt-5 text-pretty text-lg text-ink-700">Every plan includes the 10-person rule, 24/7 crisis cover and every therapist on the platform.</p>
        </Reveal>
      </div>
      <ul className="mt-14 grid gap-5 lg:grid-cols-3">
        {PLANS.map((p, i) => {
          const featured = 'featured' in p && p.featured
          return (
            <Reveal as="li" key={p.id} delay={i * 0.07}>
              <div className={cn('relative flex h-full flex-col rounded-[2rem] p-8', featured ? 'bg-sage-900 text-white' : 'bg-surface ring-1 ring-sand-200')}>
                {featured && <span className="absolute right-8 top-8 rounded-full bg-sage-200 px-3 py-1 text-xs font-semibold text-sage-900">Most teams</span>}
                <h3 className="text-xl font-semibold">{p.name}</h3>
                <p className={cn('mt-1 text-sm', featured ? 'text-sage-100' : 'text-ink-500')}>{p.range}</p>
                <p className="mt-6 font-serif text-5xl leading-none">
                  {p.id === 'enterprise' && <span className="text-xl">from </span>}{inr(p.pepm)}
                </p>
                <p className={cn('mt-2 text-sm', featured ? 'text-sage-100' : 'text-ink-500')}>per employee per month</p>
                <p className={cn('mt-5 text-pretty', featured ? 'text-sage-50' : 'text-ink-700')}>{p.blurb}</p>
                <ul className={cn('mt-6 space-y-3 border-t pt-6', featured ? 'border-white/15' : 'border-sand-200')}>
                  {p.points.map((x) => featured
                    ? <li key={x} className="flex gap-3 text-sage-50"><CircleCheck size={20} className="mt-0.5 shrink-0 text-sage-200" aria-hidden /> {x}</li>
                    : <Check key={x}>{x}</Check>)}
                </ul>
                <div className="mt-auto pt-8">
                  <CTA to={`/site/employers?plan=${p.id}#demo`} variant={featured ? 'light' : 'secondary'} size="md" className="w-full">
                    {p.id === 'enterprise' ? 'Talk to sales' : `Choose ${p.name}`}
                  </CTA>
                </div>
              </div>
            </Reveal>
          )
        })}
      </ul>
    </Section>
  )
}

/* ------------------------------------------------------------------ demo form */

const FREE_DOMAINS = ['gmail.com', 'yahoo.com', 'yahoo.co.in', 'hotmail.com', 'outlook.com', 'rediffmail.com', 'icloud.com', 'proton.me', 'protonmail.com']
const SIZES = ['50\u2013200', '200\u20131,000', '1,000\u20135,000', '5,000+']

interface Lead { id: string; name: string; email: string; company: string; size: string; role: string; message: string; plan: string; createdAt: string; source: 'site' }
type Errors = Partial<Record<'name' | 'email' | 'company' | 'size' | 'consent', string>>

function validate(f: { name: string; email: string; company: string; size: string; consent: boolean }): Errors {
  const e: Errors = {}
  if (f.name.trim().length < 2) e.name = 'Please tell us your name.'
  const email = f.email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) e.email = 'Enter an email like priya@company.com.'
  else if (FREE_DOMAINS.includes(email.split('@')[1])) e.email = 'Please use your work email so we can suggest the right plan.'
  if (f.company.trim().length < 2) e.company = 'Which company are you with?'
  if (!f.size) e.size = 'Choose your company size.'
  if (!f.consent) e.consent = 'We need your permission to contact you.'
  return e
}

function DemoForm() {
  const toast = useToast()
  const { search } = useLocation()
  const initialPlan = PLANS.find((p) => p.id === new URLSearchParams(search).get('plan'))?.id ?? ''
  const [f, setF] = useState({ name: '', email: '', company: '', size: '', role: '', message: '', consent: false })
  const [errors, setErrors] = useState<Errors>({})
  const [touched, setTouched] = useState(false)
  const [status, setStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle')
  const [saved, setSaved] = useState<Lead | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    const next = { ...f, [k]: v }
    setF(next)
    if (touched) setErrors(validate(next))
  }

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    setTouched(true)
    const e = validate(f)
    setErrors(e)
    if (Object.keys(e).length) {
      const first = Object.keys(e)[0]
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    setStatus('saving')
    try {
      await delay(900)
      const lead: Lead = {
        id: `lead_${Date.now().toString(36)}`, name: f.name.trim(), email: f.email.trim().toLowerCase(), company: f.company.trim(),
        size: f.size, role: f.role.trim(), message: f.message.trim(), plan: initialPlan, createdAt: new Date().toISOString(), source: 'site',
      }
      const prev = JSON.parse(localStorage.getItem('kindred.leads') ?? '[]') as Lead[]
      localStorage.setItem('kindred.leads', JSON.stringify([...(Array.isArray(prev) ? prev : []), lead]))
      setSaved(lead)
      setStatus('done')
      toast('Demo request sent')
    } catch {
      setStatus('error')
    }
  }

  const reset = () => {
    setF({ name: '', email: '', company: '', size: '', role: '', message: '', consent: false })
    setErrors({}); setTouched(false); setStatus('idle'); setSaved(null)
  }

  return (
    <Section id="demo" labelledBy="demo-title" className="bg-work-soft/60">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.25fr]">
        <Reveal>
          <Eyebrow tone="text-sage-700"><CalendarCheck size={14} aria-hidden /> Book a demo</Eyebrow>
          <Display id="demo-title" className="text-[2.6rem] sm:text-5xl">30 minutes with our team, no slides unless you want them.</Display>
          <ul className="mt-8 space-y-4">
            <Check>See the employee experience end to end, from sign-up to a booked session.</Check>
            <Check>Walk through a sample anonymous report with your HR and legal teams.</Check>
            <Check>Get a pilot proposal sized to your headcount, within two working days.</Check>
          </ul>
          <p className="mt-8 flex items-center gap-2 text-sm text-ink-500"><EyeOff size={16} aria-hidden /> We&rsquo;ll only use these details to contact you about {BRAND.name}.</p>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="rounded-[2rem] bg-surface p-6 shadow-soft ring-1 ring-sand-200 sm:p-9">
            <AnimatePresence mode="wait">
              {status === 'done' && saved ? (
                <motion.div key="done" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="py-6 text-center" role="status">
                  <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-sage-100 text-sage-700"><CircleCheck size={30} aria-hidden /></span>
                  <h3 className="mt-6 font-serif text-3xl text-ink-900">Thanks, {saved.name.split(' ')[0]}.</h3>
                  <p className="mx-auto mt-3 max-w-sm text-pretty text-ink-700">
                    We&rsquo;ll email <b className="font-semibold text-ink-900">{saved.email}</b> within one working day to find a time that suits {saved.company}.
                  </p>
                  <p className="mt-2 text-sm text-ink-500">Reference {saved.id.replace('lead_', '').toUpperCase()}</p>
                  <button onClick={reset} className="mt-8 rounded-full px-5 py-2.5 text-sm font-semibold text-ink-700 ring-1 ring-sand-300 hover:bg-sand-50">Send another request</button>
                </motion.div>
              ) : (
                <motion.form key="form" ref={formRef} onSubmit={submit} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-5">
                  {initialPlan && (
                    <p className="inline-flex items-center gap-2 rounded-full bg-sage-50 px-3.5 py-1.5 text-sm font-semibold text-sage-700">
                      <CircleCheck size={15} aria-hidden /> Interested in: {PLANS.find((p) => p.id === initialPlan)?.name} plan
                    </p>
                  )}
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Field name="name" label="Full name" error={errors.name}>
                      {(p) => <input {...p} autoComplete="name" value={f.name} onChange={(e) => set('name', e.target.value)} className={inputCls(errors.name)} placeholder="Priya Nair" />}
                    </Field>
                    <Field name="email" label="Work email" error={errors.email}>
                      {(p) => <input {...p} type="email" autoComplete="email" value={f.email} onChange={(e) => set('email', e.target.value)} className={inputCls(errors.email)} placeholder="priya@company.com" />}
                    </Field>
                    <Field name="company" label="Company" error={errors.company}>
                      {(p) => <input {...p} autoComplete="organization" value={f.company} onChange={(e) => set('company', e.target.value)} className={inputCls(errors.company)} placeholder="Acme Fintech" />}
                    </Field>
                    <Field name="role" label="Your role (optional)">
                      {(p) => <input {...p} autoComplete="organization-title" value={f.role} onChange={(e) => set('role', e.target.value)} className={inputCls()} placeholder="Head of People" />}
                    </Field>
                  </div>
                  <fieldset>
                    <legend className="mb-2 text-sm font-semibold text-ink-700">Company size</legend>
                    <div className="flex flex-wrap gap-2" role="radiogroup" aria-describedby={errors.size ? 'size-err' : undefined}>
                      {SIZES.map((s) => (
                        <label key={s} className={cn('cursor-pointer rounded-full px-4 py-2.5 text-sm font-medium ring-1 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-sage-500', f.size === s ? 'bg-sage-700 text-white ring-sage-700' : 'bg-surface text-ink-700 ring-sand-300 hover:bg-sand-50')}>
                          <input type="radio" name="size" value={s} checked={f.size === s} onChange={() => set('size', s)} className="sr-only" />
                          {s}
                        </label>
                      ))}
                    </div>
                    {errors.size && <p id="size-err" className="mt-2 text-sm text-danger">{errors.size}</p>}
                  </fieldset>
                  <Field name="message" label="Anything we should know? (optional)">
                    {(p) => <textarea {...p} rows={3} value={f.message} onChange={(e) => set('message', e.target.value)} className={cn(inputCls(), 'h-auto py-3')} placeholder="e.g. Shift workers in three cities, mostly Hindi and Tamil speakers." />}
                  </Field>
                  <div>
                    <label className="flex cursor-pointer gap-3 text-sm text-ink-700">
                      <input name="consent" type="checkbox" checked={f.consent} onChange={(e) => set('consent', e.target.checked)} aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'consent-err' : undefined} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-sage-700)]" />
                      I agree to {BRAND.name} contacting me about this request. We won&rsquo;t add you to a newsletter.
                    </label>
                    {errors.consent && <p id="consent-err" className="mt-2 text-sm text-danger">{errors.consent}</p>}
                  </div>
                  {status === 'error' && <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">Something went wrong saving your request. Please try again.</p>}
                  <button
                    type="submit" disabled={status === 'saving'}
                    className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-sage-700 py-3.5 font-semibold text-white shadow-soft transition-colors hover:bg-sage-900 disabled:opacity-70"
                  >
                    {status === 'saving' ? <><LoaderCircle size={18} className="animate-spin" aria-hidden /> Sending&hellip;</> : 'Request a demo'}
                  </button>
                  {touched && Object.keys(errors).length > 0 && (
                    <p role="alert" className="text-center text-sm text-danger">Please fix {Object.keys(errors).length === 1 ? 'the highlighted field' : `the ${Object.keys(errors).length} highlighted fields`}.</p>
                  )}
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </Section>
  )
}

const inputCls = (err?: string) => cn('input', err && 'ring-2 ring-danger focus:ring-danger')

function Field({ name, label, error, children }: {
  name: string; label: string; error?: string
  children: (p: { id: string; name: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode
}) {
  const id = `f-${name}`
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold text-ink-700">{label}</label>
      {children({ id, name, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-err` : undefined })}
      {error && <p id={`${id}-err`} className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  )
}
