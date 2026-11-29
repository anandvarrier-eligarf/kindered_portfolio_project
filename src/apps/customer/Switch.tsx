import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Gift, LoaderCircle, Lock, Shuffle, Sparkles, UserRound } from 'lucide-react'
import { delay } from '../../backend/db'
import { fmtDayTime } from '../../backend/time'
import { useToast } from '../../components/Toast'
import { Avatar, Button, Card, Chip, cn } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import { BackLink } from './Layout'
import { MatchCard } from './Matches'
import { SWITCH_REASONS, matchFor, type SwitchReason } from './matching'
import { firstName, isLate, patchMe, requestSwitch, undoExclude, upcomingBookings } from './model'
import { EmptyState } from './parts'
import { useStore } from './store'

/** "Not the right fit?": ask why, rematch without this therapist, explain what changed. Next first session is free. */
export function SwitchTherapist() {
  const { id = '' } = useParams()
  const { db, me } = useStore()
  const nav = useNavigate()
  const { toast } = useToast()
  const t = getTherapist(id)
  const [reason, setReason] = useState<SwitchReason | null>(null)
  const [note, setNote] = useState('')
  const upcoming = upcomingBookings(db).filter((b) => b.therapistId === id)
  const [cancelUpcoming, setCancelUpcoming] = useState(true)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<SwitchReason | null>(null)

  const results = useMemo(
    () => (done ? matchFor(db, me, { switchFrom: id, switchReason: done }).slice(0, 3) : []),
    [db, me, id, done],
  )

  if (!t) return <EmptyState icon={UserRound} title="Therapist not found" action={<Link to="/app/matches"><Button>See matches</Button></Link>} />
  const name = firstName(t.name)
  const r = SWITCH_REASONS.find((x) => x.id === (done ?? reason))

  const submit = async () => {
    if (!reason) return
    setBusy(true)
    await delay(900)
    const label = SWITCH_REASONS.find((x) => x.id === reason)!.label
    requestSwitch(t.id, note.trim() ? `${label}: ${note.trim()}` : label, cancelUpcoming ? upcoming.map((b) => b.id) : [])
    setBusy(false)
    setDone(reason)
    window.scrollTo({ top: 0 })
    toast({
      title: 'Rematched without ' + name,
      body: cancelUpcoming && upcoming.length ? `${upcoming.length === 1 ? 'Your session was' : 'Your sessions were'} cancelled. ${name} isn\u2019t told why.` : `${name} isn\u2019t told why.`,
    })
  }

  const changedMind = () => {
    undoExclude(t.id)
    patchMe({ switchCredit: undefined })
    toast({ title: `${name} is back in your matches` })
    nav(`/app/therapist/${t.id}`)
  }

  return (
    <div className="mx-auto max-w-4xl">
      <BackLink />
      <AnimatePresence mode="wait">
        {!done ? (
          <motion.div key="ask" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="mx-auto max-w-xl">
            <div className="flex items-center gap-3">
              <Avatar name={t.name} hue={t.hue} size={52} />
              <div>
                <p className="text-sm text-ink-500">Switching from</p>
                <p className="font-semibold text-ink-900">{t.name}</p>
              </div>
            </div>
            <h1 className="mt-5 font-serif text-3xl leading-tight text-ink-900">Not the right fit? That&rsquo;s okay.</h1>
            <p className="mt-2 text-ink-700">About 1 in 4 people try a second therapist before it clicks. Tell us what didn&rsquo;t work and we&rsquo;ll rematch you with that in mind.</p>

            <Card className="mt-6 p-5 sm:p-6">
              <p className="text-sm font-semibold text-ink-700" id="sw-why">What would you like to be different?</p>
              <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-labelledby="sw-why">
                {SWITCH_REASONS.map((x) => (
                  <Chip key={x.id} role="radio" aria-checked={reason === x.id} selected={reason === x.id} onClick={() => setReason(x.id)}>{x.label}</Chip>
                ))}
              </div>
              <label htmlFor="sw-note" className="mb-2 mt-5 block text-sm font-semibold text-ink-700">Anything else? <span className="font-normal text-ink-500">(optional)</span></label>
              <textarea
                id="sw-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2}
                placeholder="e.g. I'd like someone more structured"
                className="w-full resize-none rounded-xl bg-sand-50 p-3 text-[15px] outline-none ring-1 ring-sand-200 placeholder:text-ink-500 focus:ring-2 focus:ring-sage-500"
              />
              <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-500"><Lock size={12} /> Only our care team sees this. {name} is never told why you switched.</p>

              {upcoming.length > 0 && (
                <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl bg-sand-50 p-4 ring-1 ring-sand-200">
                  <input type="checkbox" checked={cancelUpcoming} onChange={(e) => setCancelUpcoming(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-sage-700)]" />
                  <span className="text-sm text-ink-700">
                    <span className="block font-semibold text-ink-900">Cancel my upcoming {upcoming.length === 1 ? 'session' : `${upcoming.length} sessions`} with {name}</span>
                    {upcoming.map((b) => fmtDayTime(b.start)).join(', ')}
                    {upcoming.some(isLate) && <span className="mt-1 block text-xs text-clay-700">Less than 12 hours away, so the usual late-cancellation policy applies.</span>}
                  </span>
                </label>
              )}
            </Card>

            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-sage-50 p-4 text-sm text-ink-700 ring-1 ring-sage-100">
              <Gift size={20} className="shrink-0 text-sage-700" />
              <span><b className="text-ink-900">Your first session with someone new is free.</b> No code needed, it&rsquo;s applied at checkout.</span>
            </div>

            <div className="mt-6 flex gap-3">
              <Link to={`/app/therapist/${t.id}`}><Button variant="ghost">Keep {name}</Button></Link>
              <Button className="flex-1" size="lg" disabled={!reason || busy} onClick={submit}>
                {busy ? <><LoaderCircle size={18} className="animate-spin" /> Rematching&hellip;</> : <><Shuffle size={18} /> Find better matches</>}
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="results" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-sage-600"><Sparkles size={15} /> Rematched just now</p>
            <h1 className="mt-1 font-serif text-3xl text-ink-900">Your new matches</h1>
            <Card className="mt-5 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-sage-700">What changed</p>
              <p className="mt-1.5 text-ink-900">{r?.changed(name)}</p>
              <p className="mt-1 text-sm text-ink-500">{name} won&rsquo;t appear in your matches. Your topics and languages stay the same.</p>
            </Card>

            {results.length === 0 ? (
              <EmptyState
                className="mt-6" icon={Shuffle} tone="sand" title="No one fits that exactly right now"
                body="Try widening your topics or languages. Everyone on the platform is verified."
                action={<Link to="/app/profile/edit"><Button>Edit preferences</Button></Link>}
              />
            ) : (
              <div className="mt-6 grid gap-4 lg:grid-cols-3">
                {results.map((m, i) => (
                  <motion.div key={m.therapist.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i }}>
                    <MatchCard
                      m={m} featured={i === 0}
                      note={<p className={cn('mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-sage-700')}><Gift size={13} /> First session free</p>}
                    />
                  </motion.div>
                ))}
              </div>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
              <button onClick={changedMind} className="text-sm font-semibold text-ink-500 hover:text-ink-900">Changed your mind? Keep {name}</button>
              <Link to="/app/matches"><Button variant="secondary">See all matches <ArrowRight size={16} /></Button></Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
