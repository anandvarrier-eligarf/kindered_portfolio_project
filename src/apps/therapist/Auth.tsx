import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft, ArrowRight, BadgeCheck, Check, CircleAlert, CircleCheck, Clock, Eye, EyeOff, FileText, FileUp, Hourglass, ShieldCheck, Trash2,
} from 'lucide-react'
import { delay, useDb } from '../../backend/db'
import { fmtAgo } from '../../backend/time'
import type { Application } from '../../backend/types'
import { CONCERNS, LANGUAGES } from '../../data/concerns'
import type { Concern, Language } from '../../data/types'
import { getTherapist } from '../../data/therapists'
import { Button, cn } from '../../components/ui'
import { Field, inputCls, Pill, Spinner, TherapistLogo, useAuth, useLocalState, useToast } from './kit'
import { submitApplication } from './actions'

const APP_KEY = 'kindred.therapist.applicationId'

/* ------------------------------------------------------------------ login */

export function Login() {
  const db = useDb()
  const nav = useNavigate()
  const toast = useToast()
  const { setSignedIn } = useAuth()
  const t = getTherapist(db.activeTherapistId)
  const [email, setEmail] = useState(`${(t?.name ?? 'Sana Qureshi').replace('Dr. ', '').toLowerCase().replace(/\s+/g, '.')}@kindred.example`)
  const [pw, setPw] = useState('demo-password')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [appId] = useLocalState<string | null>(APP_KEY, null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setErr(null)
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) { setErr('Enter a valid email address.'); return }
    if (pw.length < 6) { setErr('Password must be at least 6 characters.'); return }
    setBusy(true)
    await delay(900)
    setSignedIn(true)
    setBusy(false)
    nav('/therapist')
  }

  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[1fr_minmax(480px,560px)]">
      <aside className="relative hidden overflow-hidden bg-sage-900 p-12 text-white lg:flex lg:flex-col">
        <div aria-hidden className="absolute -left-24 bottom-0 h-96 w-96 rounded-full bg-sage-600/40 blur-3xl" />
        <div aria-hidden className="absolute right-0 top-10 h-72 w-72 rounded-full bg-clay-500/20 blur-3xl" />
        <span className="relative inline-flex items-center gap-2.5 font-serif text-xl">
          <span className="relative grid h-7 w-7 place-items-center"><span className="absolute inset-0 rounded-full bg-sage-200" /><span className="absolute inset-[5px] rounded-full bg-sage-500" /><span className="absolute inset-[10px] rounded-full bg-sage-900" /></span>
          Kindred <span className="font-sans text-xs font-semibold uppercase tracking-wider text-sage-200">for clinicians</span>
        </span>
        <div className="relative mt-auto max-w-lg">
          <p className="font-serif text-3xl leading-snug">&ldquo;I spend my evenings with clients now, not with paperwork.&rdquo;</p>
          <p className="mt-4 text-sm text-sage-100">Counselling psychologist, Delhi · on Kindred since 2024</p>
          <ul className="mt-10 grid grid-cols-2 gap-4 text-sm text-sage-100">
            {['Verified, well-matched clients', 'Consent-gated note co-pilot', 'Fortnightly payouts, 75% share', 'On-duty crisis backup, 24/7'].map((x) => (
              <li key={x} className="flex items-start gap-2"><Check size={16} className="mt-0.5 shrink-0 text-sage-200" />{x}</li>
            ))}
          </ul>
        </div>
      </aside>

      <main className="flex flex-col justify-center px-5 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <span className="lg:hidden"><TherapistLogo /></span>
          <h1 className="mt-8 font-serif text-3xl text-ink-900 lg:mt-0">Sign in</h1>
          <p className="mt-1 text-sm text-ink-500">Demo account. Details are pre-filled.</p>
          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <Field label="Work email" htmlFor="email"><input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={cn(inputCls, 'h-11')} /></Field>
            <Field label="Password" htmlFor="pw">
              <div className="relative">
                <input id="pw" type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className={cn(inputCls, 'h-11 pr-10')} />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-ink-500 hover:text-ink-900">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </div>
            </Field>
            {err && <p role="alert" className="flex items-center gap-1.5 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"><CircleAlert size={15} /> {err}</p>}
            <div className="flex items-center justify-between text-sm">
              <label className="inline-flex items-center gap-2 text-ink-700"><input type="checkbox" defaultChecked className="h-4 w-4 accent-[#284f3b]" /> Keep me signed in</label>
              <button type="button" onClick={() => toast(`Reset link sent to ${email}`, { tone: 'info' })} className="font-semibold text-sage-700 hover:underline">Forgot password?</button>
            </div>
            <Button type="submit" block disabled={busy} className="rounded-xl">{busy ? <><Spinner /> Signing in…</> : 'Sign in'}</Button>
          </form>
          <div className="mt-8 rounded-xl bg-sand-50 p-4 text-sm ring-1 ring-sand-200">
            <p className="font-semibold text-ink-900">New to Kindred?</p>
            <p className="mt-0.5 text-ink-500">Licensed psychologists and psychiatrists can apply. Verification takes 3–5 working days.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Link to="/therapist/apply" className="inline-flex items-center gap-1 font-semibold text-sage-700 hover:underline">Apply to join <ArrowRight size={14} /></Link>
              {appId && <Link to="/therapist/apply/status" className="font-semibold text-ink-700 hover:underline">Check application status</Link>}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

/* ------------------------------------------------------------------ apply */

const STEPS = ['About you', 'Qualifications', 'Specialties', 'Documents', 'Availability', 'Declarations'] as const
const TITLES = ['Clinical Psychologist', 'Counselling Psychologist', 'Child & Adolescent Psychologist', 'Psychiatrist', 'Counsellor'] as const
const DOCS = [
  { key: 'degree', label: 'Degree certificate', hint: 'Highest qualification (M.Phil, M.A./M.Sc, MD)', required: true },
  { key: 'registration', label: 'Registration certificate', hint: 'RCI or NMC certificate', required: true },
  { key: 'id', label: 'Government ID', hint: 'Aadhaar (masked), PAN or passport', required: true },
  { key: 'photo', label: 'Profile photo', hint: 'Optional. Shown to clients after approval', required: false },
] as const
const BANDS = [
  { key: 'morning', label: 'Mornings', hours: ['08:00', '09:00', '10:00', '11:00'] },
  { key: 'afternoon', label: 'Afternoons', hours: ['13:00', '14:00', '15:00', '16:00'] },
  { key: 'evening', label: 'Evenings', hours: ['18:00', '19:00', '20:00', '21:00'] },
] as const
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export const REG_RULES = {
  RCI: { re: /^(A|CRR)-\d{5}$/i, example: 'A-48213 or CRR-33081' },
  NMC: { re: /^\d{2}-\d{4,6}$/, example: '74-1190' },
}

interface Upload { name: string; size: number; progress: number }

export function Apply() {
  const nav = useNavigate()
  const toast = useToast()
  const [, setAppId] = useLocalState<string | null>(APP_KEY, null)
  const [step, setStep] = useState(0)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [f, setF] = useState({
    name: '', email: '', phone: '', city: '',
    title: 'Counselling Psychologist' as (typeof TITLES)[number], qualification: '', years: '', body: 'RCI' as 'RCI' | 'NMC', reg: '',
    specialties: [] as Concern[], languages: ['English'] as Language[],
    days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as string[], bands: ['evening'] as string[],
    decl: { accurate: false, verify: false, conduct: false, noaction: false },
  })
  const [docs, setDocs] = useState<Record<string, Upload | undefined>>({})
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))

  useEffect(() => { if (f.title === 'Psychiatrist') set('body', 'NMC'); else if (f.body === 'NMC') set('body', 'RCI') }, [f.title]) // eslint-disable-line react-hooks/exhaustive-deps

  const errors = useMemo(() => {
    const e: Record<string, string> = {}
    if (step === 0) {
      if (f.name.trim().length < 3) e.name = 'Enter your full name.'
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(f.email)) e.email = 'Enter a valid email.'
      if (!/^(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/.test(f.phone.trim())) e.phone = 'Enter a 10-digit Indian mobile number.'
      if (!f.city.trim()) e.city = 'Where do you practise from?'
    }
    if (step === 1) {
      if (f.qualification.trim().length < 6) e.qualification = 'Add your highest qualification and institution.'
      const y = Number(f.years)
      if (!f.years || Number.isNaN(y) || y < 0 || y > 50) e.years = 'Enter years of practice (0–50).'
      if (!REG_RULES[f.body].re.test(f.reg.trim())) e.reg = `Format: ${REG_RULES[f.body].example}`
      else if (f.title === 'Clinical Psychologist' && !/^A-/i.test(f.reg.trim())) e.reg = 'Clinical psychologists need an RCI A-series (CRN) registration.'
    }
    if (step === 2) {
      if (!f.specialties.length) e.specialties = 'Pick at least one area.'
      if (!f.languages.length) e.languages = 'Pick at least one language.'
    }
    if (step === 3) {
      DOCS.filter((d) => d.required).forEach((d) => { const u = docs[d.key]; if (!u || u.progress < 100) e[d.key] = 'Required' })
    }
    if (step === 4 && (!f.days.length || !f.bands.length)) e.avail = 'Choose at least one day and one time of day.'
    if (step === 5 && !Object.values(f.decl).every(Boolean)) e.decl = 'Please confirm all declarations.'
    return e
  }, [f, step, docs])

  const next = async () => {
    setTried(true)
    if (Object.keys(errors).length) return
    setTried(false)
    if (step < STEPS.length - 1) { setStep(step + 1); window.scrollTo({ top: 0 }); return }
    setBusy(true)
    await delay(1100)
    const id = submitApplication({
      name: f.name.trim(), email: f.email.trim(), phone: f.phone.trim(), title: f.title, qualification: f.qualification.trim(),
      registration: `${f.body} ${f.reg.trim().toUpperCase()}`, yearsExp: Number(f.years), languages: f.languages, specialties: f.specialties, city: f.city.trim(),
    })
    setAppId(id)
    setBusy(false)
    toast('Application submitted. We\u2019ve emailed you a copy.')
    nav('/therapist/apply/status')
  }

  const err = (k: string) => (tried ? errors[k] : undefined)
  const slots = f.days.length * f.bands.reduce((s, b) => s + (BANDS.find((x) => x.key === b)?.hours.length ?? 0), 0)

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-sand-200 bg-canvas/90">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link to="/therapist/login" aria-label="Back to sign in"><TherapistLogo /></Link>
          <Link to="/therapist/login" className="text-sm font-semibold text-ink-500 hover:text-ink-900">Sign in</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:pt-10">
        <p className="text-sm font-semibold text-sage-700">Apply to join · step {step + 1} of {STEPS.length}</p>
        <h1 className="mt-1 font-serif text-2xl text-ink-900 sm:text-3xl">{STEPS[step]}</h1>
        <ol className="mt-4 flex gap-1.5" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} className="flex-1">
              <span className="block h-1 overflow-hidden rounded-full bg-sand-200"><motion.span className="block h-full bg-sage-500" animate={{ width: i <= step ? '100%' : '0%' }} transition={{ duration: 0.4 }} /></span>
              <span className={cn('mt-1.5 hidden text-[11px] font-semibold sm:block', i === step ? 'text-ink-900' : 'text-ink-500')}>{s}</span>
            </li>
          ))}
        </ol>

        <div className="mt-6 rounded-2xl bg-surface p-5 ring-1 ring-sand-200 sm:p-7">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.22 }}>
              {step === 0 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" htmlFor="a-name" error={err('name')}><input id="a-name" className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Dr. Riya Menon" /></Field>
                  <Field label="Email" htmlFor="a-email" error={err('email')}><input id="a-email" type="email" className={inputCls} value={f.email} onChange={(e) => set('email', e.target.value)} placeholder="riya@example.in" /></Field>
                  <Field label="Mobile" htmlFor="a-phone" error={err('phone')} hint="We’ll only call about your application."><input id="a-phone" inputMode="tel" className={inputCls} value={f.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91 98765 43210" /></Field>
                  <Field label="City" htmlFor="a-city" error={err('city')}><input id="a-city" className={inputCls} value={f.city} onChange={(e) => set('city', e.target.value)} placeholder="Bengaluru" /></Field>
                </div>
              )}

              {step === 1 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Professional title" htmlFor="a-title">
                    <select id="a-title" className={inputCls} value={f.title} onChange={(e) => set('title', e.target.value as typeof f.title)}>{TITLES.map((x) => <option key={x}>{x}</option>)}</select>
                  </Field>
                  <Field label="Years of practice" htmlFor="a-years" error={err('years')}><input id="a-years" inputMode="numeric" className={inputCls} value={f.years} onChange={(e) => set('years', e.target.value.replace(/\D/g, ''))} placeholder="6" /></Field>
                  <div className="sm:col-span-2"><Field label="Highest qualification" htmlFor="a-q" error={err('qualification')}><input id="a-q" className={inputCls} value={f.qualification} onChange={(e) => set('qualification', e.target.value)} placeholder="M.Phil Clinical Psychology, NIMHANS" /></Field></div>
                  <div className="sm:col-span-2">
                    <Field label="Registration number" htmlFor="a-reg" error={err('reg')} hint={`${f.body === 'RCI' ? 'Rehabilitation Council of India' : 'National Medical Commission'} · format ${REG_RULES[f.body].example}. We check it against the public registry.`}>
                      <div className="flex gap-2">
                        <div className="flex rounded-lg bg-sand-100 p-0.5">
                          {(['RCI', 'NMC'] as const).map((b) => (
                            <button key={b} type="button" onClick={() => set('body', b)} aria-pressed={f.body === b} className={cn('rounded-md px-3 text-sm font-semibold', f.body === b ? 'bg-surface text-ink-900 shadow-soft' : 'text-ink-500')}>{b}</button>
                          ))}
                        </div>
                        <input id="a-reg" className={cn(inputCls, 'flex-1 uppercase', REG_RULES[f.body].re.test(f.reg.trim()) && 'ring-sage-500')} value={f.reg} onChange={(e) => set('reg', e.target.value)} placeholder={f.body === 'RCI' ? 'CRR-33081' : '74-1190'} />
                      </div>
                    </Field>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <p className="text-sm font-medium text-ink-700">Areas you work with <span className="font-normal text-ink-500">(up to 6)</span></p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(Object.keys(CONCERNS) as Concern[]).map((k) => {
                        const on = f.specialties.includes(k)
                        return <ChipBtn key={k} on={on} onClick={() => set('specialties', on ? f.specialties.filter((x) => x !== k) : f.specialties.length >= 6 ? f.specialties : [...f.specialties, k])}>{CONCERNS[k].label}</ChipBtn>
                      })}
                    </div>
                    {err('specialties') && <p className="mt-1.5 text-xs font-medium text-danger">{err('specialties')}</p>}
                    {f.specialties.length >= 6 && <p className="mt-1.5 text-xs text-ink-500">Maximum reached. Remove one to pick another.</p>}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ink-700">Languages you can do therapy in</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {LANGUAGES.map((l) => { const on = f.languages.includes(l); return <ChipBtn key={l} on={on} onClick={() => set('languages', on ? f.languages.filter((x) => x !== l) : [...f.languages, l])}>{l}</ChipBtn> })}
                    </div>
                    {err('languages') && <p className="mt-1.5 text-xs font-medium text-danger">{err('languages')}</p>}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-3">
                  <p className="text-sm text-ink-500">PDF, JPG or PNG, up to 5 MB each. Files are encrypted and only seen by the verification team.</p>
                  {DOCS.map((d) => <DocRow key={d.key} label={d.label} hint={d.hint} required={d.required} value={docs[d.key]} error={err(d.key)}
                    onChange={(u) => setDocs((x) => ({ ...x, [d.key]: u }))} />)}
                  <p className="pt-1 text-xs text-ink-500">Prototype: files stay on your device. Nothing is uploaded.</p>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-5">
                  <p className="text-sm text-ink-500">A rough idea helps us plan matching. You&rsquo;ll set exact hours after approval.</p>
                  <div>
                    <p className="text-sm font-medium text-ink-700">Days</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">{WEEK.map((d) => { const on = f.days.includes(d); return <ChipBtn key={d} on={on} onClick={() => set('days', on ? f.days.filter((x) => x !== d) : [...f.days, d])}>{d}</ChipBtn> })}</div>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ink-700">Times of day</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">{BANDS.map((b) => { const on = f.bands.includes(b.key); return <ChipBtn key={b.key} on={on} onClick={() => set('bands', on ? f.bands.filter((x) => x !== b.key) : [...f.bands, b.key])}>{b.label} <span className="opacity-70">{b.hours[0]}–{String(Number(b.hours[3].slice(0, 2)) + 1)}:00</span></ChipBtn> })}</div>
                  </div>
                  {err('avail') && <p className="text-xs font-medium text-danger">{err('avail')}</p>}
                  <div className="rounded-xl bg-sand-50 p-3 ring-1 ring-sand-200">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">Preview · {slots} sessions a week</p>
                    <div className="grid grid-cols-[64px_repeat(7,minmax(0,1fr))] gap-1 text-[11px]">
                      <span />
                      {WEEK.map((d) => <span key={d} className="text-center font-semibold text-ink-500">{d}</span>)}
                      {BANDS.map((b) => (
                        <FragmentRow key={b.key} label={b.label}>
                          {WEEK.map((d) => <span key={d} className={cn('h-6 rounded', f.days.includes(d) && f.bands.includes(b.key) ? 'bg-sage-500' : 'bg-sand-200/70')} />)}
                        </FragmentRow>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-5">
                  <dl className="grid gap-3 rounded-xl bg-sand-50 p-4 text-sm ring-1 ring-sand-200 sm:grid-cols-2">
                    {[['Name', f.name], ['Title', f.title], ['Registration', `${f.body} ${f.reg.toUpperCase()}`], ['Experience', `${f.years} years`], ['Specialties', f.specialties.map((k) => CONCERNS[k].label).join(', ')], ['Languages', f.languages.join(', ')], ['Documents', `${Object.values(docs).filter((d) => d && d.progress === 100).length} uploaded`], ['Availability', `${slots} sessions/week`]].map(([k, v]) => (
                      <div key={k}><dt className="text-xs text-ink-500">{k}</dt><dd className="font-medium text-ink-900 [overflow-wrap:anywhere]">{v || '—'}</dd></div>
                    ))}
                  </dl>
                  <fieldset className="space-y-2.5">
                    <legend className="mb-2 text-sm font-medium text-ink-700">Declarations</legend>
                    {([
                      ['accurate', 'The information and documents I\u2019ve provided are accurate and my own.'],
                      ['verify', 'I consent to Kindred verifying my registration, degree, identity and references.'],
                      ['conduct', 'I agree to the clinician code of conduct, the crisis escalation protocol and the AI-assist policy (AI drafts only, I sign off).'],
                      ['noaction', 'I have no pending disciplinary action with RCI, NMC or any other body.'],
                    ] as const).map(([k, label]) => (
                      <label key={k} className="flex items-start gap-2.5 text-sm text-ink-700">
                        <input type="checkbox" checked={f.decl[k]} onChange={(e) => set('decl', { ...f.decl, [k]: e.target.checked })} className="mt-0.5 h-4 w-4 shrink-0 accent-[#284f3b]" />
                        {label}
                      </label>
                    ))}
                    {err('decl') && <p className="text-xs font-medium text-danger">{err('decl')}</p>}
                  </fieldset>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-7 flex items-center justify-between gap-3 border-t border-sand-200 pt-5">
            {step > 0 ? <Button variant="ghost" size="sm" onClick={() => { setStep(step - 1); setTried(false) }} disabled={busy}><ArrowLeft size={15} /> Back</Button> : <Link to="/therapist/login" className="text-sm font-semibold text-ink-500 hover:text-ink-900">Cancel</Link>}
            <Button size="sm" onClick={next} disabled={busy}>
              {busy ? <><Spinner /> Submitting…</> : step === STEPS.length - 1 ? <>Submit application <Check size={15} /></> : <>Continue <ArrowRight size={15} /></>}
            </Button>
          </div>
          {tried && Object.keys(errors).length > 0 && <p role="alert" className="mt-2 text-right text-xs font-medium text-danger">Fix the highlighted fields to continue.</p>}
        </div>
      </main>
    </div>
  )
}

function FragmentRow({ label, children }: { label: string; children: ReactNode }) {
  return <><span className="self-center font-medium text-ink-500">{label}</span>{children}</>
}

function ChipBtn({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn('inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors', on ? 'bg-sage-700 text-white ring-sage-700' : 'bg-surface text-ink-700 ring-sand-300 hover:bg-sand-50')}>
      {on && <Check size={13} />}{children}
    </button>
  )
}

function DocRow({ label, hint, required, value, error, onChange }: { label: string; hint: string; required: boolean; value?: Upload; error?: string; onChange: (u: Upload | undefined) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [localErr, setLocalErr] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  useEffect(() => () => { if (timer.current) clearInterval(timer.current) }, [])

  const pick = (file: File) => {
    setLocalErr(null)
    if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) { setLocalErr('Use a PDF, JPG or PNG.'); return }
    if (file.size > 5 * 1024 * 1024) { setLocalErr('That file is over 5 MB.'); return }
    let p = 0
    const u = { name: file.name, size: file.size, progress: 0 }
    onChange(u)
    if (timer.current) clearInterval(timer.current)
    timer.current = setInterval(() => {
      p = Math.min(100, p + 7 + Math.random() * 14)
      onChange({ ...u, progress: Math.round(p) })
      if (p >= 100 && timer.current) clearInterval(timer.current)
    }, 120)
  }

  const shownErr = localErr ?? error
  return (
    <div className={cn('rounded-xl p-3 ring-1', shownErr ? 'ring-danger/50' : 'ring-sand-200')}>
      <div className="flex items-center gap-3">
        <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg', value?.progress === 100 ? 'bg-sage-50 text-sage-700' : 'bg-sand-100 text-ink-500')}>{value?.progress === 100 ? <CircleCheck size={17} /> : <FileText size={17} />}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink-900">{label}{required && <span className="text-danger"> *</span>}</p>
          <p className="truncate text-xs text-ink-500">{value ? `${value.name} · ${(value.size / 1024).toFixed(0)} KB` : hint}</p>
        </div>
        <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" aria-label={`Upload ${label}`} onChange={(e) => { const file = e.target.files?.[0]; if (file) pick(file); e.target.value = '' }} />
        {value ? (
          <button type="button" onClick={() => { if (timer.current) clearInterval(timer.current); onChange(undefined) }} aria-label={`Remove ${label}`} className="rounded-lg p-2 text-ink-500 hover:bg-sand-100 hover:text-danger"><Trash2 size={15} /></button>
        ) : (
          <Button type="button" size="sm" variant="secondary" onClick={() => input.current?.click()}><FileUp size={14} /> Choose file</Button>
        )}
      </div>
      {value && value.progress < 100 && (
        <div className="mt-2.5 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand-100"><div className="h-full rounded-full bg-sage-500 transition-[width] duration-100" style={{ width: `${value.progress}%` }} /></div>
          <span className="w-9 text-right text-xs tabular-nums text-ink-500">{value.progress}%</span>
        </div>
      )}
      {shownErr && <p className="mt-1.5 text-xs font-medium text-danger">{shownErr}</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ application status */

const CHECKS: { key: keyof Application['checks']; label: string; sub: string }[] = [
  { key: 'identity', label: 'Identity verified', sub: 'Government ID matched to your name' },
  { key: 'degree', label: 'Degree verified', sub: 'Certificate checked with the institution' },
  { key: 'registry', label: 'Registration checked', sub: 'Looked up on the RCI / NMC public registry' },
  { key: 'reference', label: 'Professional reference', sub: 'One supervisor or peer reference' },
  { key: 'interview', label: 'Clinical interview', sub: '30-minute video call with our clinical lead' },
]

export function ApplicationStatus() {
  const db = useDb()
  const [appId] = useLocalState<string | null>(APP_KEY, null)
  const a = db.applications.find((x) => x.id === appId)

  if (!a) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas px-4">
        <div className="max-w-sm text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-sand-100 text-ink-500"><FileText size={20} /></span>
          <h1 className="mt-4 font-serif text-2xl text-ink-900">No application found</h1>
          <p className="mt-1 text-sm text-ink-500">We couldn&rsquo;t find an application from this device. The demo data may have been reset.</p>
          <div className="mt-5 flex justify-center gap-2"><Link to="/therapist/apply"><Button size="sm">Apply to join</Button></Link><Link to="/therapist/login"><Button size="sm" variant="secondary">Sign in</Button></Link></div>
        </div>
      </div>
    )
  }

  const done = CHECKS.filter((c) => a.checks[c.key] === true).length
  const head = {
    pending: { icon: <Hourglass size={20} />, title: 'Under review', sub: 'Typically 3–5 working days. We\u2019ll email you at each step.', cls: 'bg-family-soft text-[#7a4f10]' },
    'needs-info': { icon: <CircleAlert size={20} />, title: 'We need a little more information', sub: 'Please check the note below and reply to our email.', cls: 'bg-clay-50 text-clay-700' },
    approved: { icon: <BadgeCheck size={20} />, title: 'You\u2019re approved', sub: 'Welcome to Kindred. Sign in to set your hours and go live.', cls: 'bg-sage-50 text-sage-700' },
    rejected: { icon: <CircleAlert size={20} />, title: 'Application not approved', sub: 'Thank you for applying. See the reviewer\u2019s note below.', cls: 'bg-danger-soft text-danger' },
  }[a.status]

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-sand-200">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4"><TherapistLogo /><Link to="/therapist/login" className="text-sm font-semibold text-ink-500 hover:text-ink-900">Sign in</Link></div>
      </header>
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-8">
        <div className="rounded-2xl bg-surface p-5 ring-1 ring-sand-200 sm:p-7">
          <div className="flex items-start gap-4">
            <span className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-full', head.cls)}>{head.icon}</span>
            <div className="min-w-0">
              <p className="text-sm text-ink-500">Application {a.id.toUpperCase().slice(0, 10)} · submitted {fmtAgo(a.submittedAt)}</p>
              <h1 className="mt-0.5 font-serif text-2xl text-ink-900">{head.title}{a.status === 'pending' && <span className="text-ink-500"> · typically 3–5 working days</span>}</h1>
              <p className="mt-1 text-sm text-ink-500">{head.sub}</p>
            </div>
          </div>
          {a.reviewerNote && <p className="mt-4 rounded-lg bg-sand-50 px-3 py-2.5 text-sm text-ink-700"><b>Reviewer note:</b> {a.reviewerNote}</p>}

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-sm"><span className="font-semibold text-ink-900">Verification checks</span><span className="text-ink-500">{done} of {CHECKS.length} done</span></div>
            <div className="h-1.5 overflow-hidden rounded-full bg-sand-100"><motion.div className="h-full rounded-full bg-sage-500" animate={{ width: `${(done / CHECKS.length) * 100}%` }} transition={{ duration: 0.5 }} /></div>
            <ul className="mt-4 space-y-1">
              {CHECKS.map((c) => {
                const v = a.checks[c.key]
                return (
                  <li key={c.key} className="flex items-center gap-3 rounded-lg px-2 py-2.5">
                    <motion.span key={String(v)} initial={{ scale: 0.7 }} animate={{ scale: 1 }}
                      className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full', v === true ? 'bg-sage-600 text-white' : v === false ? 'bg-danger text-white' : 'bg-sand-100 text-ink-500')}>
                      {v === true ? <Check size={15} /> : v === false ? <CircleAlert size={15} /> : <Clock size={14} />}
                    </motion.span>
                    <div className="min-w-0 flex-1"><p className="text-sm font-medium text-ink-900">{c.label}</p><p className="text-xs text-ink-500">{c.sub}</p></div>
                    <Pill tone={v === true ? 'sage' : v === false ? 'danger' : 'neutral'}>{v === true ? 'Done' : v === false ? 'Issue found' : 'Pending'}</Pill>
                  </li>
                )
              })}
            </ul>
          </div>

          <dl className="mt-6 grid gap-3 border-t border-sand-200 pt-5 text-sm sm:grid-cols-2">
            {[['Name', a.name], ['Title', a.title], ['Registration', a.registration], ['Languages', a.languages.join(', ')]].map(([k, v]) => (
              <div key={k}><dt className="text-xs text-ink-500">{k}</dt><dd className="font-medium text-ink-900">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-5 flex items-center gap-1.5 text-xs text-ink-500"><ShieldCheck size={13} /> This page updates live as our verification team works through your checks.</p>
          {a.status === 'approved' && <Link to="/therapist/login" className="mt-4 inline-block"><Button size="sm">Sign in to get started <ArrowRight size={15} /></Button></Link>}
        </div>
      </main>
    </div>
  )
}
