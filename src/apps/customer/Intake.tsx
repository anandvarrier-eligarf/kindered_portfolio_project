import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Info, Pencil, Sparkles } from 'lucide-react'
import { Button, Chip } from '../../components/ui'
import { CONCERNS } from '../../data/concerns'
import type { Concern } from '../../data/types'
import { analyseIntake, type IntakeResult } from '../../lib/intake'
import { raiseCrisis } from '../../backend/actions'
import { Progress } from './Layout'
import { patchMe } from './model'
import { useStore } from './store'

const EXAMPLES: Record<string, string> = {
  direct: 'I can\u2019t sleep, I keep overthinking at night and I feel low most days.',
  family: 'My son is 9, he has tantrums and refuses to go to school since he was bullied.',
  campus: 'Placements are next month, I\u2019m anxious all the time and I feel lonely in the hostel.',
  work: 'My manager keeps adding deadlines, I\u2019m burnt out and snapping at my partner.',
  pride: 'I want to come out to my parents but I\u2019m scared of how they\u2019ll react. I\u2019d like to talk in Hindi.',
}

export function Intake() {
  const nav = useNavigate()
  const { me: profile, openCrisis, db } = useStore()
  const [text, setText] = useState(profile.intakeText ?? '')
  const [phase, setPhase] = useState<'write' | 'thinking' | 'review'>('write')
  const [result, setResult] = useState<IntakeResult | null>(null)
  const [selected, setSelected] = useState<Concern[]>(profile.concerns)
  const [typed, setTyped] = useState('')

  const analyse = () => {
    const r = analyseIntake(text)
    setResult(r)
    setSelected(r.concerns)
    setPhase('thinking')
    if (r.crisis) {
      raiseCrisis({ clientId: db.meId, source: 'intake', excerpt: text.slice(0, 140) })
      openCrisis()
    }
    setTimeout(() => setPhase('review'), 1400)
  }

  // Stream the AI summary like a typing response.
  useEffect(() => {
    if (phase !== 'review' || !result) return
    let i = 0
    setTyped('')
    const id = setInterval(() => {
      i += 2
      setTyped(result.summary.slice(0, i))
      if (i >= result.summary.length) clearInterval(id)
    }, 18)
    return () => clearInterval(id)
  }, [phase, result])

  const toggle = (c: Concern) => setSelected((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]))

  const finish = () => {
    patchMe({
      concerns: selected, intakeText: text.trim() || undefined,
      languages: Array.from(new Set([...profile.languages, ...(result?.languages ?? [])])),
      wantsAffirming: profile.wantsAffirming || !!result?.wantsAffirming,
      onboarded: true,
    })
    nav('/app/matches?fresh=1')
  }

  const who = profile.entry === 'family' ? (profile.childName || 'your child') : null

  return (
    <div>
      <Progress step={3} total={3} />
      <h1 className="font-serif text-3xl text-ink-900">
        {who ? `What\u2019s been happening with ${who}?` : 'What\u2019s on your mind?'}
      </h1>
      <p className="mt-2 text-ink-500">Write it the way you&rsquo;d say it to a friend. Our assistant turns it into a few topics, and you can change anything.</p>

      <AnimatePresence mode="wait">
        {phase === 'write' && (
          <motion.div key="write" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-6">
            <div className="rounded-2xl bg-surface p-1 ring-1 ring-sand-300 focus-within:ring-2 focus-within:ring-sage-500">
              <textarea
                value={text} onChange={(e) => setText(e.target.value.slice(0, 500))} rows={5} aria-label="Describe what's on your mind"
                placeholder={EXAMPLES[profile.entry]}
                className="w-full resize-none rounded-xl bg-transparent p-4 text-[16px] leading-relaxed text-ink-900 outline-none placeholder:text-ink-300"
              />
              <div className="flex items-center justify-between px-3 pb-2">
                <button onClick={() => setText(EXAMPLES[profile.entry])} className="text-xs font-semibold text-sage-600 hover:underline">
                  Use an example
                </button>
                <span className="text-xs text-ink-500">{text.length}/500</span>
              </div>
            </div>
            <div className="mt-4 flex gap-2 rounded-xl bg-sand-100 p-3 text-xs text-ink-500">
              <Info size={16} className="shrink-0" />
              The assistant only helps with matching. It doesn&rsquo;t diagnose and it isn&rsquo;t therapy. Your text is shared only with the therapist you book.
            </div>
            <div className="mt-8 flex gap-3">
              <Button variant="secondary" onClick={() => setPhase('review')}>Skip, I&rsquo;ll pick topics</Button>
              <Button className="flex-1" disabled={text.trim().length < 8} onClick={analyse}>
                <Sparkles size={18} /> Find my topics
              </Button>
            </div>
          </motion.div>
        )}

        {phase === 'thinking' && (
          <motion.div key="thinking" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-16 flex flex-col items-center">
            <div className="relative h-20 w-20">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i} className="absolute inset-0 rounded-full bg-sage-200"
                  animate={{ scale: [0.6, 1.3], opacity: [0.7, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, delay: i * 0.6, ease: 'easeOut' }}
                />
              ))}
              <span className="absolute inset-5 grid place-items-center rounded-full bg-sage-500 text-white"><Sparkles size={18} /></span>
            </div>
            <p className="mt-6 text-ink-500">Reading carefully&hellip;</p>
          </motion.div>
        )}

        {phase === 'review' && (
          <motion.div key="review" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
            {result && (
              <div className="mb-6 flex gap-3 rounded-2xl bg-sage-50 p-4 ring-1 ring-sage-100">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sage-500 text-white"><Sparkles size={15} /></span>
                <div>
                  <p className="text-ink-900">{typed}<span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-sage-500 align-middle" /></p>
                  {result.languages.filter((l) => l !== 'English').length > 0 && (
                    <p className="mt-1 text-sm text-ink-500">I&rsquo;ve also added {result.languages.filter((l) => l !== 'English').join(', ')} as a language.</p>
                  )}
                  {result.wantsAffirming && <p className="mt-1 text-sm text-ink-500">I&rsquo;ll prioritise verified queer-affirmative therapists.</p>}
                  <button onClick={() => setPhase('write')} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-sage-600 hover:underline">
                    <Pencil size={12} /> Edit what I wrote
                  </button>
                </div>
              </div>
            )}
            <p className="mb-3 text-sm font-semibold text-ink-700">Topics {selected.length > 0 && <span className="font-normal text-ink-500">({selected.length} selected)</span>}</p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(CONCERNS) as Concern[])
                .filter((c) => profile.entry === 'family' || !['parenting', 'child-behaviour'].includes(c))
                .map((c) => (
                  <Chip key={c} selected={selected.includes(c)} onClick={() => toggle(c)}>{CONCERNS[c].label}</Chip>
                ))}
            </div>
            <div className="mt-10">
              <Button size="lg" block disabled={selected.length === 0} onClick={finish}>
                Show my matches <ArrowRight size={18} />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
