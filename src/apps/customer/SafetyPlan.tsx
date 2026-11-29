import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Check, Download, Pencil, Phone, Plus, X } from 'lucide-react'
import { now } from '../../backend/db'
import { fmtDayTime } from '../../backend/time'
import { BRAND } from '../../brand'
import { useToast } from '../../components/Toast'
import { Button, Card, Chip, cn } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import { downloadFile, pastBookings, updateMe, upcomingBookings, type SafetyPlan as Plan, type SafetyStepId } from './model'
import { PageTitle } from './parts'
import { useStore } from './store'

const STEPS: { id: SafetyStepId; title: string; prompt: string; placeholder: string; ideas: string[] }[] = [
  { id: 'warning', title: 'My warning signs', prompt: 'Thoughts, feelings or situations that tell me a hard time may be starting.', placeholder: 'e.g. I stop replying to friends', ideas: ['I can\u2019t sleep for nights', 'I stop eating properly', 'I keep thinking \u201CWhat\u2019s the point\u201D', 'After a fight at home'] },
  { id: 'coping', title: 'Things I can do on my own', prompt: 'Small things that help me feel even slightly calmer, without contacting anyone.', placeholder: 'e.g. A cold shower', ideas: ['Slow breathing for 2 minutes', 'Walk around the block', 'Music with headphones', 'Hold something cold', 'Write it down'] },
  { id: 'distract', title: 'People and places that take my mind off things', prompt: 'Somewhere to go, or someone to be around, even without talking about it.', placeholder: 'e.g. The chai stall near college', ideas: ['A caf\u00E9 or library', 'A cousin\u2019s place', 'Temple, mosque, church or gurdwara', 'Calling a friend about anything else'] },
  { id: 'helpers', title: 'People I can ask for help', prompt: 'People I trust to tell when I\u2019m not okay. Add a number if you like.', placeholder: 'e.g. Didi \u00B7 98xxx xxxxx', ideas: [] },
  { id: 'pros', title: 'Professionals I can contact', prompt: 'Your therapist, a doctor, and free 24/7 helplines.', placeholder: 'e.g. Family doctor \u00B7 number', ideas: [] },
  { id: 'safe', title: 'Making my space safer', prompt: 'Steps to put distance between me and anything I could use to hurt myself.', placeholder: 'e.g. Give my extra medicines to Mum to keep', ideas: ['Ask someone to keep medicines', 'Remove sharp objects from my room', 'Stay where others are around', 'Delete apps that make it worse'] },
]

const empty = (): Plan['steps'] => ({ warning: [], coping: [], distract: [], helpers: [], pros: [], safe: [] })

export function SafetyPlan() {
  const { me, db } = useStore()
  const { toast } = useToast()
  const tid = upcomingBookings(db)[0]?.therapistId ?? pastBookings(db)[0]?.therapistId
  const t = tid ? getTherapist(tid) : undefined
  const defaults = (): Plan['steps'] => {
    const s = empty()
    s.pros = [`${BRAND.crisisLine.name} \u00B7 ${BRAND.crisisLine.number} (free, 24/7)`, 'Emergency \u00B7 112']
    if (t) s.pros.unshift(`${t.name} \u00B7 message in the app`)
    return s
  }
  const [editing, setEditing] = useState(!me.safetyPlan)
  const [step, setStep] = useState(0)
  const [steps, setSteps] = useState<Plan['steps']>(() => me.safetyPlan?.steps ?? defaults())
  const [reason, setReason] = useState(me.safetyPlan?.reason ?? '')
  const [draft, setDraft] = useState('')

  const cur = STEPS[step]
  const add = (text: string) => {
    const v = text.trim()
    if (!v || steps[cur.id].includes(v)) return
    setSteps((s) => ({ ...s, [cur.id]: [...s[cur.id], v] }))
    setDraft('')
  }
  const removeItem = (id: SafetyStepId, v: string) => setSteps((s) => ({ ...s, [id]: s[id].filter((x) => x !== v) }))

  const save = () => {
    if (draft.trim()) add(draft)
    updateMe((m) => { m.safetyPlan = { steps: { ...steps, [cur.id]: draft.trim() && !steps[cur.id].includes(draft.trim()) ? [...steps[cur.id], draft.trim()] : steps[cur.id] }, reason: reason.trim() || undefined, updatedAt: now() } })
    setEditing(false)
    setDraft('')
    toast({ title: 'Safety plan saved', body: 'You can open it any time from Get help or your profile.' })
  }

  const exportText = () => {
    const plan = me.safetyPlan
    if (!plan) return
    const lines = [`My safety plan (${me.name || 'me'})`, '']
    STEPS.forEach((s, i) => { lines.push(`${i + 1}. ${s.title}`); plan.steps[s.id].forEach((x) => lines.push(`   - ${x}`)); lines.push('') })
    if (plan.reason) lines.push(`What matters to me: ${plan.reason}`)
    downloadFile('safety-plan.txt', lines.join('\n'), 'text/plain;charset=utf-8')
  }

  if (!editing && me.safetyPlan) {
    const plan = me.safetyPlan
    return (
      <div className="mx-auto max-w-2xl">
        <PageTitle
          title="My safety plan" sub={`Updated ${fmtDayTime(plan.updatedAt)}. Go through the steps in order when things feel hard.`}
          action={<div className="flex gap-2"><Button size="sm" variant="secondary" onClick={exportText}><Download size={15} /> Save copy</Button><Button size="sm" onClick={() => { setSteps(plan.steps); setReason(plan.reason ?? ''); setStep(0); setEditing(true) }}><Pencil size={15} /> Edit</Button></div>}
        />
        <a href={`tel:${BRAND.crisisLine.number}`} className="mb-5 flex items-center justify-between rounded-2xl bg-clay-500 px-5 py-4 text-white">
          <span><span className="block text-sm opacity-90">If you&rsquo;re in danger right now</span><span className="text-xl font-semibold">Call {BRAND.crisisLine.name} {BRAND.crisisLine.number}</span></span><Phone />
        </a>
        {plan.reason && (
          <Card className="mb-4 bg-sage-50 p-5 ring-sage-100">
            <p className="text-xs font-semibold uppercase tracking-wide text-sage-700">What matters to me</p>
            <p className="mt-1 font-serif text-lg text-ink-900">{plan.reason}</p>
          </Card>
        )}
        <ol className="space-y-3">
          {STEPS.map((s, i) => (
            <Card key={s.id} className="p-5">
              <p className="flex items-center gap-3 font-semibold text-ink-900"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sage-700 text-sm text-white">{i + 1}</span>{s.title}</p>
              {plan.steps[s.id].length ? (
                <ul className="mt-3 space-y-1.5 pl-10">{plan.steps[s.id].map((x) => <li key={x} className="list-disc text-ink-700 marker:text-sage-500">{x}</li>)}</ul>
              ) : <p className="mt-2 pl-10 text-sm text-ink-500">Nothing added yet.</p>}
            </Card>
          ))}
        </ol>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={me.safetyPlan ? 'Edit safety plan' : 'Make a safety plan'} sub={'Six short steps, based on the Stanley\u2013Brown Safety Planning approach. Write in your own words. You can change it any time.'} />
      <div className="mb-6 flex gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
        {STEPS.map((s, i) => (
          <button key={s.id} onClick={() => setStep(i)} aria-label={`Step ${i + 1}: ${s.title}`} className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand-200">
            <span className={cn('block h-full rounded-full bg-sage-500 transition-all', i <= step ? 'w-full' : 'w-0')} />
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={cur.id} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }}>
          <Card className="p-5 sm:p-6">
            <p className="text-sm font-semibold text-sage-700">Step {step + 1} of {STEPS.length}</p>
            <h2 className="mt-1 font-serif text-2xl text-ink-900">{cur.title}</h2>
            <p className="mt-1 text-ink-500">{cur.prompt}</p>
            <ul className="mt-4 space-y-2">
              {steps[cur.id].map((x) => (
                <li key={x} className="flex items-center gap-3 rounded-xl bg-sand-50 px-4 py-2.5 ring-1 ring-sand-200">
                  <Check size={15} className="shrink-0 text-sage-600" />
                  <span className="flex-1 text-ink-900">{x}</span>
                  <button onClick={() => removeItem(cur.id, x)} aria-label={`Remove ${x}`} className="rounded-full p-1 text-ink-500 hover:bg-sand-200"><X size={15} /></button>
                </li>
              ))}
            </ul>
            <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); add(draft) }}>
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={cur.placeholder} aria-label={`Add to ${cur.title}`} className="input" />
              <Button type="submit" variant="secondary" disabled={!draft.trim()} className="h-12 shrink-0"><Plus size={16} /> Add</Button>
            </form>
            {cur.ideas.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">Ideas</p>
                <div className="flex flex-wrap gap-2">
                  {cur.ideas.filter((x) => !steps[cur.id].includes(x)).map((x) => <Chip key={x} onClick={() => add(x)}><Plus size={13} /> {x}</Chip>)}
                </div>
              </div>
            )}
            {cur.id === 'safe' && (
              <div className="mt-5">
                <label htmlFor="sp-reason" className="text-sm font-semibold text-ink-700">One thing that matters to me <span className="font-normal text-ink-500">(optional)</span></label>
                <input id="sp-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. My little brother, my cat, finishing my degree" className="input mt-2" />
              </div>
            )}
          </Card>
        </motion.div>
      </AnimatePresence>
      <div className="mt-6 flex gap-3">
        {step > 0 ? <Button variant="secondary" onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Back</Button>
          : me.safetyPlan ? <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button> : null}
        {step < STEPS.length - 1
          ? <Button className="flex-1" onClick={() => { if (draft.trim()) add(draft); setStep(step + 1) }}>Next <ArrowRight size={16} /></Button>
          : <Button className="flex-1" onClick={save}><Check size={16} /> Save my plan</Button>}
      </div>
      <p className="mt-4 text-center text-xs text-ink-500">Saved to your account only. Your therapist can help you refine it.</p>
    </div>
  )
}
