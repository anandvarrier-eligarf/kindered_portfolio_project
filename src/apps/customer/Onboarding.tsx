import clsx from 'clsx'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowRight, Baby, Briefcase, GraduationCap, Heart, Rainbow, ShieldCheck, User } from 'lucide-react'
import { Button, Chip } from '../../components/ui'
import { LANGUAGES } from '../../data/concerns'
import type { EntryPoint, Language } from '../../data/types'
import { ENTRY_MOTIF, MotifStamp, Underline } from '../../theme/touches'
import { Progress } from './Layout'
import { patchMe } from './model'
import { useStore } from './store'

export const ENTRIES: { id: EntryPoint; title: string; desc: string; icon: typeof User; tone: string }[] = [
  { id: 'direct', title: 'For me', desc: 'I want to talk to someone', icon: User, tone: 'bg-sage-50 text-sage-700' },
  { id: 'family', title: 'For my child', desc: 'I\u2019m a parent or guardian', icon: Baby, tone: 'bg-family-soft text-family' },
  { id: 'campus', title: 'I\u2019m a student', desc: 'Student pricing, campus partners', icon: GraduationCap, tone: 'bg-campus-soft text-campus' },
  { id: 'work', title: 'Through my workplace', desc: 'Use sessions from your employer', icon: Briefcase, tone: 'bg-work-soft text-work' },
  { id: 'pride', title: 'Queer-affirming care', desc: 'Only verified affirming therapists', icon: Rainbow, tone: 'bg-pride-soft text-pride' },
]

export const PRONOUNS = ['she/her', 'he/him', 'they/them', 'she/they', 'he/they']

export function Welcome() {
  const nav = useNavigate()
  const { me } = useStore()
  const [entry, setEntry] = useState<EntryPoint | null>(me.onboarded || me.name ? me.entry : null)

  return (
    <div>
      <Progress step={1} total={3} />
      <motion.div
        className="mx-auto mb-8 h-24 w-24"
        initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.8 }}
      >
        <div className="animate-breathe relative h-full w-full">
          <span className="absolute inset-0 rounded-full bg-sage-100" />
          <span className="absolute inset-4 rounded-full bg-sage-200" />
          <span className="absolute inset-8 grid place-items-center rounded-full bg-sage-500 text-white"><Heart size={16} /></span>
        </div>
      </motion.div>
      <h1 className="text-center font-serif text-3xl leading-tight text-ink-900 sm:text-4xl">Let&rsquo;s find someone who <Underline>gets it</Underline>.</h1>
      <p className="mx-auto mt-3 max-w-md text-center text-ink-500">Who are you looking for support for? This only changes which therapists we show first.</p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Who is this for">
        {ENTRIES.map((e, i) => {
          const Icon = e.icon
          const active = entry === e.id
          return (
            <motion.button
              key={e.id} role="radio" aria-checked={active}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i + 0.2 }}
              onClick={() => setEntry(e.id)}
              className={clsx(
                'k-entry relative flex items-center gap-4 rounded-2xl bg-surface p-4 text-left ring-1 transition-all',
                active ? 'shadow-lift ring-2 ring-sage-500' : 'ring-sand-200 hover:ring-sand-300',
                e.id === 'pride' && 'sm:col-span-2',
              )}
            >
              <MotifStamp kind={ENTRY_MOTIF[e.id]} size={30} className="right-3 top-1/2 -translate-y-1/2" rotate={i % 2 ? 3 : -2} />
              <span className={clsx('grid h-12 w-12 shrink-0 place-items-center rounded-xl', e.tone)}><Icon size={22} /></span>
              <span>
                <span className="block font-semibold text-ink-900">{e.title}</span>
                <span className="text-sm text-ink-500">{e.desc}</span>
              </span>
            </motion.button>
          )
        })}
      </div>

      <div className="mt-8 flex flex-col items-center gap-3">
        <Button
          size="lg" disabled={!entry} className="w-full sm:w-auto sm:min-w-64"
          onClick={() => {
            patchMe({ entry: entry!, wantsAffirming: entry === 'pride' || me.wantsAffirming, consent: entry === 'family' ? me.consent === 'not-needed' ? 'pending' : me.consent : 'not-needed' })
            nav('/app/about-you')
          }}
        >
          Continue <ArrowRight size={18} />
        </Button>
        <p className="flex items-center gap-1.5 text-xs text-ink-500"><ShieldCheck size={14} /> Private by default. We never sell or share your data.</p>
        <Link to={`/app/demo?entry=${entry ?? 'pride'}`} className="mt-2 rounded-full px-3 py-1 text-xs font-semibold text-ink-500 underline decoration-sand-300 underline-offset-4 hover:text-ink-900">
          Just looking around? Load a demo profile
        </Link>
      </div>
    </div>
  )
}

export function AboutYou() {
  const nav = useNavigate()
  const { me } = useStore()
  const [name, setName] = useState(me.name)
  const [pronouns, setPronouns] = useState(me.pronouns)
  const [langs, setLangs] = useState<Language[]>(me.languages)
  const [childName, setChildName] = useState(me.childName ?? '')
  const [childAge, setChildAge] = useState(me.childAge ?? 9)
  const [consent, setConsent] = useState(me.consent === 'pending' || me.consent === 'given' || me.consent === 'verified')
  const family = me.entry === 'family'

  const canContinue = name.trim().length > 0 && (!family || (childName.trim() && consent))
  const toggleLang = (l: Language) => setLangs((ls) => (ls.includes(l) ? ls.filter((x) => x !== l) : [...ls, l]))

  return (
    <div>
      <Progress step={2} total={3} />
      <h1 className="font-serif text-3xl text-ink-900">A little about {family ? 'you both' : 'you'}</h1>
      <p className="mt-2 text-ink-500">Use any name you like. It doesn&rsquo;t have to be your legal name.</p>

      <div className="mt-8 space-y-6">
        <Field label={family ? 'Your name' : 'What should we call you?'} htmlFor="ob-name">
          <input id="ob-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Priya" className="input" autoComplete="given-name" />
        </Field>

        {!family && (
          <Field label="Pronouns (optional)">
            <div className="flex flex-wrap gap-2">
              {PRONOUNS.map((p) => (
                <Chip key={p} selected={pronouns === p} onClick={() => setPronouns(pronouns === p ? '' : p)}>{p}</Chip>
              ))}
              <input
                aria-label="Other pronouns"
                value={PRONOUNS.includes(pronouns) ? '' : pronouns}
                onChange={(e) => setPronouns(e.target.value)} placeholder="Other" className="input h-10 w-28 py-0"
              />
            </div>
          </Field>
        )}

        {family && (
          <div className="rounded-2xl bg-family-soft/60 p-5 ring-1 ring-family/20">
            <p className="mb-4 text-sm font-semibold text-family">About your child</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={'Child\u2019s first name'} htmlFor="ob-child">
                <input id="ob-child" value={childName} onChange={(e) => setChildName(e.target.value)} placeholder="e.g. Aarav" className="input" />
              </Field>
              <Field label={`Age: ${childAge}`} htmlFor="ob-age">
                <input id="ob-age" type="range" min={5} max={17} value={childAge} onChange={(e) => setChildAge(+e.target.value)} className="mt-3 w-full accent-[var(--color-family)]" />
              </Field>
            </div>
            <label className="mt-5 flex cursor-pointer gap-3 rounded-xl bg-surface p-4 text-sm text-ink-700 ring-1 ring-sand-200">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-sage-700)]" />
              <span>
                I&rsquo;m {childName || 'my child'}&rsquo;s parent or legal guardian and I consent to them receiving counselling.
                <span className="mt-1 block text-xs text-ink-500">
                  Required under the DPDP Act for anyone under 18. We&rsquo;ll verify this with DigiLocker before the first session.
                </span>
              </span>
            </label>
            <p className="mt-3 text-xs text-ink-500">
              What you&rsquo;ll see: session attendance and summaries the therapist shares with {childName || 'your child'}&rsquo;s agreement.
              What stays private: what {childName || 'they'} says in session, unless there&rsquo;s a safety concern.
            </p>
          </div>
        )}

        <Field label={'Languages you\u2019re comfortable in'}>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => <Chip key={l} selected={langs.includes(l)} onClick={() => toggleLang(l)}>{l}</Chip>)}
          </div>
        </Field>
      </div>

      <div className="mt-10 flex gap-3">
        <Button variant="secondary" onClick={() => nav('/app/welcome')}>Back</Button>
        <Button
          className="flex-1" disabled={!canContinue}
          onClick={() => {
            patchMe({
              name: name.trim(), pronouns, languages: langs.length ? langs : ['English'],
              childName: family ? childName.trim() : undefined, childAge: family ? childAge : undefined,
              consent: family ? (me.consent === 'given' || me.consent === 'verified' ? me.consent : 'pending') : 'not-needed',
            })
            nav('/app/intake')
          }}
        >
          Continue <ArrowRight size={18} />
        </Button>
      </div>
    </div>
  )
}

export function Field({ label, children, htmlFor }: { label: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div>
      {htmlFor ? <label htmlFor={htmlFor} className="mb-2 block text-sm font-semibold text-ink-700">{label}</label> : <p className="mb-2 text-sm font-semibold text-ink-700">{label}</p>}
      {children}
    </div>
  )
}
