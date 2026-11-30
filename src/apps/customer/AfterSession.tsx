import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { CalendarPlus, Check, ClipboardList, FileText, Shuffle } from 'lucide-react'
import { slotsFor } from '../../backend/actions'
import { delay } from '../../backend/db'
import { addDays, fmtDay, fmtDayTime } from '../../backend/time'
import { useToast } from '../../components/Toast'
import { Avatar, Button, Card, Chip, cn } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import { completeBooking, firstName, myHomework, noteFor, rateBooking, upcomingBookings } from './model'
import { EmptyState } from './parts'
import { useStore } from './store'

const LABELS = ['', 'Not helpful', 'A little helpful', 'Okay', 'Helpful', 'Really helpful']
const TAGS = ['Felt heard', 'Practical tools', 'Good pace', 'Hard to open up', 'Felt rushed', 'Tech problems']

export function AfterSession() {
  const { id } = useParams()
  const { db } = useStore()
  const nav = useNavigate()
  const { toast } = useToast()
  const b = db.bookings.find((x) => x.id === id && x.clientId === db.meId)
  const [step, setStep] = useState<'rate' | 'summary'>(b?.rating ? 'summary' : 'rate')
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [tags, setTags] = useState<string[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (b && b.status === 'confirmed' && new Date(b.start).getTime() < Date.now()) completeBooking(b.id)
  }, [b])

  const nextSlot = useMemo(() => {
    if (!b) return null
    const sameTime = new Date(b.start)
    for (let i = 5; i < 12; i++) {
      const s = slotsFor(db, b.therapistId, addDays(new Date(), i)).find((x) => x.available && new Date(x.iso).getHours() === sameTime.getHours())
      if (s) return s
    }
    for (let i = 1; i < 14; i++) {
      const s = slotsFor(db, b.therapistId, addDays(new Date(), i)).find((x) => x.available)
      if (s) return s
    }
    return null
  }, [db, b])

  if (!b) return <EmptyState icon={FileText} title="Session not found" action={<Link to="/app/sessions"><Button>Go to sessions</Button></Link>} />
  const t = getTherapist(b.therapistId)!
  const note = noteFor(db, b.id)
  const summary = note?.signedAt ? note.sharedSummary : undefined
  const homework = myHomework(db).filter((h) => h.therapistId === t.id && !h.doneAt)
  const upcoming = upcomingBookings(db).find((x) => x.therapistId === t.id)
  const shown = hover || rating

  const submit = async () => {
    setBusy(true)
    await delay(600)
    rateBooking(b.id, rating, [tags.join(', '), text.trim()].filter(Boolean).join(' \u2014 '))
    setBusy(false)
    setStep('summary')
    toast({ title: 'Thanks for the feedback', body: 'It helps us keep matches good.' })
  }

  return (
    <div className="mx-auto max-w-xl">
      <AnimatePresence mode="wait">
        {step === 'rate' ? (
          <motion.div key="rate" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <div className="flex flex-col items-center text-center">
              <Avatar name={t.name} hue={t.hue} size={72} />
              <p className="mt-4 text-sm text-ink-500">{fmtDayTime(b.start)} &middot; {b.durationMin} min</p>
              <h1 className="mt-1 font-serif text-3xl text-ink-900">How was your session with {firstName(t.name)}?</h1>
            </div>
            <Card className="mt-8 p-6">
              <div className="flex justify-center gap-2" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i} role="radio" aria-checked={rating === i} aria-label={`${i} star${i > 1 ? 's' : ''}: ${LABELS[i]}`}
                    onClick={() => setRating(i)} onMouseEnter={() => setHover(i)}
                    className="rounded-full p-1 transition-transform hover:scale-110"
                  >
                    <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden>
                      <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill={i <= shown ? 'var(--color-family)' : 'var(--color-sand-200)'} />
                    </svg>
                  </button>
                ))}
              </div>
              <p className="mt-2 h-5 text-center text-sm font-semibold text-ink-700">{LABELS[shown]}</p>
              <p className="mb-2 mt-6 text-sm font-semibold text-ink-700">What stood out? <span className="font-normal text-ink-500">(optional)</span></p>
              <div className="flex flex-wrap gap-2">
                {TAGS.map((tg) => <Chip key={tg} selected={tags.includes(tg)} onClick={() => setTags((l) => (l.includes(tg) ? l.filter((x) => x !== tg) : [...l, tg]))}>{tg}</Chip>)}
              </div>
              <label htmlFor="fb-text" className="mb-2 mt-6 block text-sm font-semibold text-ink-700">Private feedback <span className="font-normal text-ink-500">(optional)</span></label>
              <textarea
                id="fb-text" value={text} onChange={(e) => setText(e.target.value)} rows={3}
                placeholder="Anything we should know?"
                className="w-full resize-none rounded-xl bg-sand-50 p-3 text-[15px] outline-none ring-1 ring-sand-200 placeholder:text-ink-500 focus:ring-2 focus:ring-sage-500"
              />
              <p className="mt-1.5 text-xs text-ink-500">Read by our care-quality team. {firstName(t.name)} only sees ratings averaged across many sessions.</p>
            </Card>
            <div className="mt-6 flex gap-3">
              <Button variant="ghost" onClick={() => setStep('summary')}>Skip</Button>
              <Button className="flex-1" size="lg" disabled={!rating || busy} onClick={submit}>{busy ? 'Sending\u2026' : 'Send feedback'}</Button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="summary" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <div className="text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-sage-500 text-white"><Check size={26} /></span>
              <h1 className="mt-4 font-serif text-3xl text-ink-900">Well done for showing up.</h1>
              <p className="mt-1 text-ink-500">Here&rsquo;s what to carry into the week.</p>
            </div>

            <Card className="p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-sage-700"><FileText size={16} /> Session summary</p>
              {summary
                ? <p className="mt-2 font-serif text-lg leading-relaxed text-ink-900">{summary}</p>
                : <p className="mt-2 text-ink-700">{firstName(t.name)} usually shares a short summary within 48 hours. We&rsquo;ll notify you when it&rsquo;s ready.</p>}
            </Card>

            <Card className="p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-family"><ClipboardList size={16} /> Homework</p>
              {homework.length ? homework.map((h) => (
                <Link key={h.id} to={`/app/homework/${h.id}`} className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-sand-50 p-3 hover:bg-sand-100">
                  <span><span className="block font-medium text-ink-900">{h.title}</span>{h.due && <span className="text-sm text-ink-500">By {fmtDay(h.due)}</span>}</span>
                  <span className="text-sm font-semibold text-sage-700">Open</span>
                </Link>
              )) : <p className="mt-2 text-ink-700">Nothing set this week. Rest counts too.</p>}
            </Card>

            <Card className="p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink-700"><CalendarPlus size={16} /> Next session</p>
              {upcoming ? (
                <p className="mt-2 text-ink-900">Booked for <b>{fmtDayTime(upcoming.start)}</b>.</p>
              ) : nextSlot ? (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <p className="flex-1 text-ink-700">Keep the rhythm going. {firstName(t.name)} is free <b className="text-ink-900">{fmtDayTime(nextSlot.iso)}</b>.</p>
                  <Button size="sm" onClick={() => nav(`/app/book/${t.id}?slot=${encodeURIComponent(nextSlot.iso)}`)}>Book it</Button>
                </div>
              ) : <p className="mt-2 text-ink-700">{firstName(t.name)} is fully booked for two weeks. <Link to="/app/matches" className="font-semibold text-sage-700 underline">See other times</Link></p>}
            </Card>

            <div className={cn('flex flex-wrap items-center gap-3 pt-2', 'justify-between')}>
              <Link to={`/app/switch/${t.id}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-500 hover:text-ink-900"><Shuffle size={15} /> Not the right fit?</Link>
              <Link to="/app"><Button>Done</Button></Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
