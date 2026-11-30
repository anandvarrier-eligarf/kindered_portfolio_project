import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ChartLine, ClipboardCheck, Info, LifeBuoy, X } from 'lucide-react'
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtDay } from '../../backend/time'
import type { Assessment } from '../../backend/types'
import { BRAND } from '../../brand'
import { useToast } from '../../components/Toast'
import { Button, Card, cn } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import { myAssessments, pastBookings, setAssessmentShared, submitAssessment, upcomingBookings } from './model'
import { EmptyState, PageTitle, Switch } from './parts'
import { useStore } from './store'

type Kind = Assessment['kind']

/** PHQ-9 and GAD-7 (Spitzer, Williams, Kroenke et al.). Public domain; no permission required to reproduce. */
export const INSTRUMENTS: Record<Kind, { title: string; about: string; stem: string; items: string[]; max: number; bands: { max: number; label: string; tone: string; fill: string }[] }> = {
  'PHQ-9': {
    title: 'Mood check-in', about: 'PHQ-9 \u00B7 9 questions about low mood',
    stem: 'Over the last 2 weeks, how often have you been bothered by any of the following problems?',
    items: [
      'Little interest or pleasure in doing things',
      'Feeling down, depressed, or hopeless',
      'Trouble falling or staying asleep, or sleeping too much',
      'Feeling tired or having little energy',
      'Poor appetite or overeating',
      'Feeling bad about yourself \u2014 or that you are a failure or have let yourself or your family down',
      'Trouble concentrating on things, such as reading the newspaper or watching television',
      'Moving or speaking so slowly that other people could have noticed? Or the opposite \u2014 being so fidgety or restless that you have been moving around a lot more than usual',
      'Thoughts that you would be better off dead or of hurting yourself in some way',
    ],
    max: 27,
    bands: [
      { max: 4, label: 'Minimal', tone: 'text-sage-700 bg-sage-50', fill: 'var(--color-sage-50)' },
      { max: 9, label: 'Mild', tone: 'text-sage-700 bg-sage-50', fill: 'var(--k-band-mild, #f4f1e6)' },
      { max: 14, label: 'Moderate', tone: 'text-[#8a5a12] bg-family-soft', fill: 'var(--color-family-soft)' },
      { max: 19, label: 'Moderately severe', tone: 'text-clay-700 bg-clay-50', fill: 'var(--color-clay-50)' },
      { max: 27, label: 'Severe', tone: 'text-danger bg-danger-soft', fill: 'var(--color-danger-soft)' },
    ],
  },
  'GAD-7': {
    title: 'Anxiety check-in', about: 'GAD-7 \u00B7 7 questions about worry and anxiety',
    stem: 'Over the last 2 weeks, how often have you been bothered by the following problems?',
    items: [
      'Feeling nervous, anxious, or on edge',
      'Not being able to stop or control worrying',
      'Worrying too much about different things',
      'Trouble relaxing',
      'Being so restless that it is hard to sit still',
      'Becoming easily annoyed or irritable',
      'Feeling afraid, as if something awful might happen',
    ],
    max: 21,
    bands: [
      { max: 4, label: 'Minimal', tone: 'text-sage-700 bg-sage-50', fill: 'var(--color-sage-50)' },
      { max: 9, label: 'Mild', tone: 'text-sage-700 bg-sage-50', fill: 'var(--k-band-mild, #f4f1e6)' },
      { max: 14, label: 'Moderate', tone: 'text-[#8a5a12] bg-family-soft', fill: 'var(--color-family-soft)' },
      { max: 21, label: 'Severe', tone: 'text-danger bg-danger-soft', fill: 'var(--color-danger-soft)' },
    ],
  },
}

const OPTIONS = ['Not at all', 'Several days', 'More than half the days', 'Nearly every day']
export const bandFor = (kind: Kind, score: number) => INSTRUMENTS[kind].bands.find((b) => score <= b.max)!

const BAND_COPY: Record<string, string> = {
  Minimal: 'Your answers suggest few symptoms right now. Keep doing what helps.',
  Mild: 'Your answers suggest mild symptoms. Worth keeping an eye on, and talking about with your therapist.',
  Moderate: 'Your answers suggest moderate symptoms. This is a good thing to bring to your next session.',
  'Moderately severe': 'Your answers suggest these feelings are weighing on you a lot. Please share this with your therapist soon.',
  Severe: 'Your answers suggest you\u2019re having a very hard time. Please talk to your therapist, and reach out for support today if you need it.',
}

function Disclaimer() {
  return (
    <p className="flex gap-2 rounded-xl bg-sand-100 p-3 text-xs text-ink-700">
      <Info size={15} className="mt-px shrink-0" />
      These are screening questionnaires, not a diagnosis. Only a qualified professional can diagnose a condition. Scores help you and your therapist notice change over time.
    </p>
  )
}

export function CheckIns() {
  const { db } = useStore()
  return (
    <div>
      <PageTitle title="Check-ins" sub="Two short, widely used questionnaires. Most people do one every two weeks." />
      <div className="grid gap-4 lg:grid-cols-2">
        {(['PHQ-9', 'GAD-7'] as Kind[]).map((k) => {
          const list = myAssessments(db, k)
          const last = list.at(-1)
          const band = last ? bandFor(k, last.score) : null
          return (
            <Card key={k} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink-900">{INSTRUMENTS[k].title}</p>
                  <p className="text-sm text-ink-500">{INSTRUMENTS[k].about}</p>
                </div>
                {band && last && <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold', band.tone)}>{last.score} &middot; {band.label}</span>}
              </div>
              {list.length > 1 ? <TrendChart kind={k} list={list} height={150} /> : (
                <div className="my-4 rounded-xl bg-sand-50 p-4 text-sm text-ink-500">{last ? 'One more check-in and you\u2019ll see a trend here.' : 'No check-ins yet. It takes about 2 minutes.'}</div>
              )}
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                <Link to={`/app/checkins/new/${k}`}><Button size="sm">{last ? 'Check in again' : 'Start'}</Button></Link>
                {last && <Link to={`/app/checkins/result/${last.id}`}><Button size="sm" variant="ghost">Last result</Button></Link>}
                {last && <span className="ml-auto text-xs text-ink-500">Last: {fmtDay(last.at)}</span>}
              </div>
            </Card>
          )
        })}
      </div>
      <div className="mt-6"><Disclaimer /></div>
    </div>
  )
}

export function TrendChart({ kind, list, height = 200 }: { kind: Kind; list: Assessment[]; height?: number }) {
  const data = list.map((a) => ({ day: new Date(a.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), score: a.score }))
  const inst = INSTRUMENTS[kind]
  let lo = 0
  return (
    <div className="my-3 -ml-3" style={{ height }} aria-label={`${kind} scores over time: ${list.map((a) => a.score).join(', ')}`} role="img">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          {inst.bands.map((b) => {
            const area = <ReferenceArea key={b.label} y1={lo} y2={b.max} fill={b.fill} fillOpacity={0.8} strokeOpacity={0} ifOverflow="hidden" />
            lo = b.max
            return area
          })}
          <CartesianGrid vertical={false} stroke="var(--color-sand-200)" strokeDasharray="3 3" />
          <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--color-ink-500)' }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, inst.max]} width={30} tick={{ fontSize: 11, fill: 'var(--color-ink-500)' }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ borderRadius: 12, background: 'var(--color-surface)', border: '1px solid var(--color-sand-200)', fontSize: 13 }} formatter={(v) => [`${v} \u00B7 ${bandFor(kind, Number(v)).label}`, 'Score']} />
          <Line type="monotone" dataKey="score" stroke="var(--color-sage-700)" strokeWidth={2.5} dot={{ r: 4, fill: 'var(--color-sage-700)' }} activeDot={{ r: 6 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

export function CheckInFlow() {
  const { kind: raw = 'PHQ-9' } = useParams()
  const kind: Kind = raw === 'GAD-7' ? 'GAD-7' : 'PHQ-9'
  const inst = INSTRUMENTS[kind]
  const nav = useNavigate()
  const { db, openCrisis } = useStore()
  const [search] = useSearchParams()
  // ?skipIntro=1 starts at question 1 (used when the user has already seen the intro, e.g. from a reminder).
  const [i, setI] = useState(search.get('skipIntro') === '1' ? 0 : -1)
  const [answers, setAnswers] = useState<(number | null)[]>(() => inst.items.map(() => null))
  const [dir, setDir] = useState(1)
  const hasTherapist = upcomingBookings(db).length > 0 || pastBookings(db).length > 0
  const [share, setShare] = useState(hasTherapist)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (i < 0 || i >= inst.items.length) return
      const n = Number(e.key)
      if (n >= 1 && n <= 4) choose(n - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const choose = (v: number) => {
    const next = [...answers]
    next[i] = v
    setAnswers(next)
    setDir(1)
    setTimeout(() => setI((x) => Math.min(inst.items.length, x + 1)), 220)
  }
  const back = () => { setDir(-1); setI((x) => Math.max(-1, x - 1)) }
  const submit = () => {
    const { id, risk } = submitAssessment(kind, answers.map((a) => a ?? 0), share)
    if (risk) openCrisis()
    nav(`/app/checkins/result/${id}`, { replace: true })
  }

  const done = i >= inst.items.length
  const progress = Math.max(0, Math.min(i, inst.items.length)) / inst.items.length

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6 flex items-center gap-3">
        <button onClick={i < 0 ? () => nav(-1) : back} aria-label="Back" className="-ml-2 grid h-9 w-9 place-items-center rounded-full text-ink-700 hover:bg-sand-100"><ArrowLeft size={18} /></button>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand-200" role="progressbar" aria-valuemin={0} aria-valuemax={inst.items.length} aria-valuenow={Math.max(0, i)}>
          <motion.span className="block h-full rounded-full bg-sage-500" animate={{ width: `${progress * 100}%` }} transition={{ duration: 0.4 }} />
        </div>
        <span className="w-12 text-right text-sm font-semibold tabular-nums text-ink-500">{i < 0 ? '' : done ? 'Done' : `${i + 1}/${inst.items.length}`}</span>
        <Link to="/app/checkins" aria-label="Close check-in" className="-mr-2 grid h-9 w-9 place-items-center rounded-full text-ink-700 hover:bg-sand-100"><X size={18} /></Link>
      </div>

      <AnimatePresence mode="wait" custom={dir}>
        {i < 0 ? (
          <motion.div key="intro" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-campus-soft text-campus"><ClipboardCheck size={22} /></span>
            <h1 className="mt-4 font-serif text-3xl text-ink-900">{inst.title}</h1>
            <p className="mt-2 text-ink-700">{inst.items.length} questions about the last two weeks. Answer with your first instinct; there are no right answers.</p>
            <div className="mt-5"><Disclaimer /></div>
            <Button size="lg" block className="mt-8" onClick={() => setI(0)}>Begin</Button>
          </motion.div>
        ) : !done ? (
          <motion.div
            key={i} custom={dir}
            initial={{ opacity: 0, x: dir * 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -24 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-sm text-ink-500">{inst.stem}</p>
            <h1 id="q" className="mt-3 font-serif text-2xl leading-snug text-ink-900 sm:text-[28px]">{inst.items[i]}</h1>
            <div className="mt-7 space-y-2.5" role="radiogroup" aria-labelledby="q">
              {OPTIONS.map((o, v) => (
                <button
                  key={o} role="radio" aria-checked={answers[i] === v} onClick={() => choose(v)}
                  className={cn('flex w-full items-center gap-3 rounded-2xl px-4 py-4 text-left ring-1 transition-colors',
                    answers[i] === v ? 'bg-sage-50 ring-2 ring-sage-500' : 'bg-surface ring-sand-200 hover:ring-sage-500')}
                >
                  <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold', answers[i] === v ? 'bg-sage-700 text-white' : 'bg-sand-100 text-ink-700')}>{v + 1}</span>
                  <span className="font-medium text-ink-900">{o}</span>
                </button>
              ))}
            </div>
            {kind === 'PHQ-9' && i === 8 && (
              <p className="mt-4 text-sm text-ink-500">If you answer anything other than &ldquo;Not at all&rdquo;, we&rsquo;ll show you ways to get support straight away, and our on-duty counsellor will be told so they can check in.</p>
            )}
            <p className="mt-6 hidden text-center text-xs text-ink-500 sm:block">Tip: press 1&ndash;4 on your keyboard</p>
          </motion.div>
        ) : (
          <motion.div key="review" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="font-serif text-3xl text-ink-900">That&rsquo;s everything.</h1>
            <p className="mt-2 text-ink-700">Thank you for taking the time. Want your therapist to see this result?</p>
            <Card className="mt-6 flex items-center gap-4 p-5">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-ink-900">Share with my therapist</p>
                <p className="text-sm text-ink-500">{hasTherapist ? 'They\u2019ll see the score and your answers before your next session.' : 'You can share later, once you\u2019ve booked.'}</p>
              </div>
              <Switch on={share} onChange={setShare} label="Share with my therapist" />
            </Card>
            <div className="mt-8 flex gap-3">
              <Button variant="secondary" onClick={back}>Back</Button>
              <Button className="flex-1" size="lg" onClick={submit}>See my result</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function CheckInResult() {
  const { id } = useParams()
  const { db, openCrisis } = useStore()
  const { toast } = useToast()
  const a = db.assessments.find((x) => x.id === id && x.clientId === db.meId)
  if (!a) return <EmptyState icon={ChartLine} title="Result not found" action={<Link to="/app/checkins"><Button>Back to check-ins</Button></Link>} />
  const inst = INSTRUMENTS[a.kind]
  const band = bandFor(a.kind, a.score)
  const list = myAssessments(db, a.kind)
  const prev = list[list.findIndex((x) => x.id === a.id) - 1]
  const delta = prev ? a.score - prev.score : null
  const risk = a.kind === 'PHQ-9' && (a.answers[8] ?? 0) > 0
  const tid = upcomingBookings(db)[0]?.therapistId ?? pastBookings(db)[0]?.therapistId
  const t = tid ? getTherapist(tid) : undefined

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link to="/app/checkins" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft size={16} /> Check-ins</Link>

      {risk && (
        <Card className="bg-clay-50 p-5 ring-clay-100">
          <p className="font-semibold text-ink-900">Thank you for telling us how you&rsquo;re really doing.</p>
          <p className="mt-1 text-sm text-ink-700">
            You mentioned thoughts of being better off dead or hurting yourself. Our on-duty counsellor has been notified and may call to check in. You can also talk to someone right now: {BRAND.crisisLine.name} {BRAND.crisisLine.number}, free and 24/7.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" onClick={openCrisis}><LifeBuoy size={15} /> Get help now</Button>
            <Link to="/app/safety-plan"><Button size="sm" variant="secondary">Open my safety plan</Button></Link>
          </div>
        </Card>
      )}

      <Card className="p-6">
        <p className="text-sm text-ink-500">{inst.title} &middot; {a.kind} &middot; {fmtDay(a.at)}</p>
        <div className="mt-3 flex flex-wrap items-end gap-4">
          <p className="font-serif text-6xl leading-none text-ink-900">{a.score}<span className="text-2xl text-ink-500">/{inst.max}</span></p>
          <span className={cn('mb-1 rounded-full px-3 py-1 text-sm font-semibold', band.tone)}>{band.label}</span>
          {delta !== null && (
            <span className="mb-1.5 text-sm text-ink-500">{delta === 0 ? 'Same as last time' : delta < 0 ? `${Math.abs(delta)} lower than last time` : `${delta} higher than last time`}</span>
          )}
        </div>
        <div className="mt-5 flex h-2 overflow-hidden rounded-full" aria-hidden>
          {inst.bands.map((b, k) => {
            const from = k === 0 ? 0 : inst.bands[k - 1].max
            return <span key={b.label} style={{ flex: b.max - from, background: b.fill }} className="relative border-r border-white last:border-0" />
          })}
        </div>
        <div className="relative mt-1 h-3" aria-hidden>
          <span className="absolute -ml-1.5 h-3 w-3 rotate-45 rounded-sm bg-ink-900" style={{ left: `${(a.score / inst.max) * 100}%` }} />
        </div>
        <p className="mt-4 text-ink-700">{BAND_COPY[band.label]}</p>
      </Card>

      {list.length > 1 && (
        <Card className="p-5">
          <p className="font-semibold text-ink-900">Over time</p>
          <TrendChart kind={a.kind} list={list} />
        </Card>
      )}

      <Card className="flex items-center gap-4 p-5">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink-900">Shared with {t ? t.name : 'your therapist'}</p>
          <p className="text-sm text-ink-500">{a.shared ? 'They can see this result and your answers.' : 'Only you can see this result.'}</p>
        </div>
        <Switch
          on={a.shared} label="Share with therapist"
          onChange={(v) => { setAssessmentShared(a.id, v); toast({ title: v ? 'Shared with your therapist' : 'Now private to you' }) }}
        />
      </Card>
      <Disclaimer />
      <div className="flex flex-wrap gap-2">
        <Link to="/app"><Button variant="secondary">Back to home</Button></Link>
        <Link to={`/app/checkins/new/${a.kind === 'PHQ-9' ? 'GAD-7' : 'PHQ-9'}`}><Button variant="ghost">Also do the {a.kind === 'PHQ-9' ? 'anxiety' : 'mood'} check-in</Button></Link>
      </div>
    </div>
  )
}
