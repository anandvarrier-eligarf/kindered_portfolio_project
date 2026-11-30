import clsx from 'clsx'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRight, BookOpen, Briefcase, Check, ChevronRight, ClipboardCheck, ClipboardList, Headphones, MessageCircle, NotebookPen, RefreshCw, Star, Wind,
} from 'lucide-react'
import { addDays, dateKey, fmtDay, fmtDayTime, fmtTime, startOfDay } from '../../backend/time'
import { MOOD_META, MoodFace, type MoodValue } from '../../components/MoodFace'
import { useToast } from '../../components/Toast'
import { Avatar, Button, Card, SectionTitle, cn } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import { ARTICLES } from './articles'
import { JoinControl, MODE_ICON, RescheduleDialog } from './booking-ui'
import {
  addJournal, firstName, fmtDuration, joinState, myAssessments, myHomework, myMoods, saveMood, unratedRecent, upcomingBookings, useNow,
} from './model'
import { useStore } from './store'
import { detectCrisis } from '../../backend/actions'
import { useTheme } from '../../theme/context'
import { tint, tintInk } from '../../theme/tone'
import { ENTRY_MOTIF, Glow, MarginNote, MotifStamp, MotifStrip, Underline } from '../../theme/touches'

export const PROMPTS = [
  'What took up most of your energy today?',
  'Name one small thing that went okay.',
  'What would you like to bring to your next session?',
  'When did you feel most like yourself this week?',
]
export const todaysPrompt = () => PROMPTS[new Date().getDate() % PROMPTS.length]

export function Home() {
  const { db, me, pendingCancels } = useStore()
  const nav = useNavigate()
  const upcoming = upcomingBookings(db).filter((b) => !pendingCancels.includes(b.id))
  const next = upcoming[0]
  const t = next ? getTherapist(next.therapistId) : null
  const toRate = unratedRecent(db)
  const homework = myHomework(db).filter((h) => !h.doneAt).slice(0, 3)
  const lastPhq = myAssessments(db, 'PHQ-9').at(-1)
  const checkinDue = !lastPhq || Date.now() - new Date(lastPhq.at).getTime() > 13 * 86400000
  const [breathing, setBreathing] = useState(false)
  const [resched, setResched] = useState(false)
  useNow(30000)
  const hour = new Date().getHours()
  const { theme } = useTheme()
  // Dusk is night-first, so its greeting acknowledges the hour.
  const greet = theme === 'dusk' && (hour >= 22 || hour < 5)
    ? 'Still up? That\u2019s okay.'
    : theme === 'dusk' && hour >= 18 ? 'Good evening. The light\u2019s on'
    : hour < 5 ? 'Up late' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const js = next ? joinState(next) : null

  return (
    <div className="space-y-8">
      <div className="relative">
        <p className="text-ink-500">{greet} &middot; {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        <h1 className="font-serif text-3xl text-ink-900 sm:text-4xl"><Underline>{me.name.split(' ')[0] || 'there'}</Underline></h1>
        <MotifStrip className="mt-3" count={9} />
        <MotifStamp kind={ENTRY_MOTIF[me.entry]} size={44} className="right-0 top-0" rotate={4} />
      </div>

      {toRate && (
        <Card className="flex flex-wrap items-center gap-4 p-5">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-family-soft text-family"><Star size={20} /></span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink-900">How was your session with {firstName(getTherapist(toRate.therapistId)!.name)}?</p>
            <p className="text-sm text-ink-500">{fmtDayTime(toRate.start)} &middot; takes 20 seconds, stays private</p>
          </div>
          <Link to={`/app/sessions/${toRate.id}/feedback`}><Button size="sm">Rate session</Button></Link>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        {t && next && js ? (
          <Glow>
          <Card className="k-next relative overflow-hidden bg-sage-700 p-6 text-white ring-0">
            <div aria-hidden className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-sage-600" />
            <div aria-hidden className="absolute -bottom-16 right-10 h-32 w-32 rounded-full bg-sage-500/50" />
            <div className="relative">
              <p className="text-sm text-sage-100">{next.kind === 'intro' ? 'Your free intro call' : 'Your next session'}</p>
              <p className="mt-1 font-serif text-2xl">{fmtDay(next.start)}, {fmtTime(next.start)}</p>
              <p className="mt-0.5 text-sm text-sage-100">
                {js.phase === 'open' ? (js.live ? 'Happening now' : `Starts in ${fmtDuration(js.minutesToStart)}`) : js.phase === 'early' ? `In ${fmtDuration(js.minutesToStart)}` : ''}
              </p>
              <div className="mt-5 flex items-center gap-3">
                <Avatar name={t.name} hue={t.hue} size={44} />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{t.name}</p>
                  <p className="flex items-center gap-1.5 text-sm text-sage-100">{(() => { const I = MODE_ICON[next.mode]; return <I size={14} /> })()} {next.mode === 'chat' ? 'Chat' : next.mode === 'audio' ? 'Audio' : 'Video'} &middot; {next.durationMin} min</p>
                </div>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <JoinControl b={next} onDark />
                <button onClick={() => setResched(true)} className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-white hover:bg-white/10"><RefreshCw size={15} /> Reschedule</button>
                <Link to={`/app/messages/${t.id}`} className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-white hover:bg-white/10"><MessageCircle size={15} /> Message</Link>
              </div>
            </div>
            <RescheduleDialog b={next} open={resched} onClose={() => setResched(false)} />
          </Card>
          </Glow>
        ) : (
          <Card className="relative flex flex-col justify-between overflow-hidden bg-sand-100 p-6 ring-0">
            <div aria-hidden className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-sand-200" />
            <div className="relative">
              <p className="font-serif text-2xl text-ink-900">No session booked yet</p>
              <p className="mt-1 text-ink-500">Your matches are ready whenever you are. Start with a free 15-minute intro if you&rsquo;re unsure.</p>
            </div>
            <Link to="/app/matches" className="relative mt-6"><Button>See my matches <ArrowRight size={18} /></Button></Link>
          </Card>
        )}

        <div className="grid">
          <MarginNote className="-mb-1 ml-2" arrow="down-left">no wrong answers here, just today</MarginNote>
          <MoodCard />
        </div>
      </div>

      {me.entry === 'work' && (
        <Card className="flex items-center gap-4 bg-work-soft/50 p-5 ring-work/20">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface text-work"><Briefcase size={20} /></span>
          <div className="flex-1"><p className="font-semibold">{me.credits} session{me.credits === 1 ? '' : 's'} left from your employer</p><p className="text-sm text-ink-500">Renews 1 April &middot; Your employer never sees who you talk to.</p></div>
        </Card>
      )}

      {(homework.length > 0 || checkinDue) && (
        <div className="grid gap-5 lg:grid-cols-2">
          {homework.length > 0 && (
            <div>
              <SectionTitle>From your therapist</SectionTitle>
              <Card className="divide-y divide-sand-100">
                {homework.map((h) => {
                  const ht = getTherapist(h.therapistId)
                  return (
                    <Link key={h.id} to={`/app/homework/${h.id}`} className="flex items-center gap-3 px-5 py-4 hover:bg-sand-50">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-family-soft text-family"><ClipboardList size={17} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink-900">{h.title}</span>
                        <span className="text-sm text-ink-500">{ht ? firstName(ht.name) : 'Therapist'}{h.due ? ` \u00B7 by ${fmtDay(h.due)}` : ''}</span>
                      </span>
                      <ChevronRight size={18} className="text-ink-300" />
                    </Link>
                  )
                })}
              </Card>
            </div>
          )}
          {checkinDue && (
            <div>
              <SectionTitle>Check-in</SectionTitle>
              <Card className="flex items-start gap-4 p-5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-campus-soft text-campus"><ClipboardCheck size={20} /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink-900">{lastPhq ? 'Time for your fortnightly check-in' : 'Try a 2-minute check-in'}</p>
                  <p className="text-sm text-ink-500">9 short questions about the last two weeks. It helps you and your therapist see change over time.</p>
                  <Button size="sm" variant="secondary" className="mt-3" onClick={() => nav('/app/checkins/new/PHQ-9')}>Start check-in</Button>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}

      <div>
        <SectionTitle>Between sessions</SectionTitle>
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="flex flex-col p-5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-campus-soft text-campus"><Wind size={20} /></span>
            <p className="mt-3 font-semibold">Breathe for a minute</p>
            <p className="text-sm text-ink-500">4 seconds in, 4 seconds out</p>
            <div className="mt-auto pt-4"><Button variant="secondary" size="sm" onClick={() => setBreathing(true)}>Start</Button></div>
          </Card>
          <JournalQuick />
        </div>
        <Link to="/app/safety-plan" className="mt-4 flex items-center gap-3 rounded-2xl bg-clay-50/70 p-4 ring-1 ring-clay-100 hover:bg-clay-50">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-clay-700"><ClipboardList size={18} /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-ink-900">{me.safetyPlan ? 'Your safety plan' : 'Make a safety plan'}</span>
            <span className="text-sm text-ink-500">{me.safetyPlan ? 'Six steps you wrote for hard moments' : 'Six short steps for hard moments. Takes about 5 minutes.'}</span>
          </span>
          <ChevronRight size={18} className="text-ink-300" />
        </Link>
      </div>

      <div>
        <SectionTitle>Short reads</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ARTICLES.map((a) => {
            const Icon = a.kind === 'practice' ? Headphones : BookOpen
            return (
              <Link key={a.slug} to={`/app/reads/${a.slug}`}>
                <Card className="flex h-full items-center gap-3 p-4 transition-shadow hover:shadow-lift">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: tint(a.hue, 40, 93), color: tintInk(a.hue, 35, 32) }}><Icon size={18} /></span>
                  <div className="min-w-0"><p className="font-medium text-ink-900">{a.title}</p><p className="text-xs text-ink-500">{a.mins} min {a.kind === 'practice' ? 'practice' : 'read'}</p></div>
                </Card>
              </Link>
            )
          })}
        </div>
      </div>

      <AnimatePresence>{breathing && <Breathing onClose={() => setBreathing(false)} />}</AnimatePresence>
    </div>
  )
}

export function MoodCard() {
  const { db } = useStore()
  const { toast } = useToast()
  const moods = myMoods(db)
  const todayKey = dateKey(new Date())
  const today = moods.filter((m) => dateKey(m.at) === todayKey).at(-1)
  const week = useMemo(() => {
    const out: { key: string; label: string; v: number | null }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = addDays(startOfDay(new Date()), -i)
      const k = dateKey(d)
      const m = moods.filter((x) => dateKey(x.at) === k).at(-1)
      out.push({ key: k, label: i === 0 ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short' }), v: m?.value ?? null })
    }
    return out
  }, [moods])

  const pick = (v: MoodValue) => {
    const undo = saveMood(v)
    toast({ title: `Logged: ${MOOD_META[v].label}`, body: v <= 2 ? 'Thanks for being honest. A minute of slow breathing can help.' : 'Saved to your 14-day trend.', action: { label: 'Undo', onClick: undo } })
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-ink-900">How are you feeling right now?</p>
        <Link to="/app/journal" className="text-sm font-semibold text-sage-700 hover:underline">14 days</Link>
      </div>
      <div className="mt-4 flex justify-between" role="radiogroup" aria-label="Mood">
        {([1, 2, 3, 4, 5] as MoodValue[]).map((v) => (
          <button
            key={v} role="radio" aria-checked={today?.value === v} onClick={() => pick(v)}
            className={clsx('flex flex-col items-center gap-1 rounded-2xl px-1.5 py-2 transition-all sm:px-2', today?.value === v ? 'bg-sage-50 ring-2 ring-sage-500' : 'hover:bg-sand-50')}
          >
            <MoodFace value={v} size={40} muted={!!today && today.value !== v} />
            <span className="text-[11px] font-medium text-ink-500">{MOOD_META[v].label}</span>
          </button>
        ))}
      </div>
      <div className="mt-5 flex h-16 items-end gap-1.5" aria-label="Mood over the last 7 days">
        {week.map((d, i) => (
          <div key={d.key} className="flex flex-1 flex-col items-center gap-1">
            {d.v ? (
              <motion.span
                className={cn('w-full rounded-md', d.label === 'Today' ? 'bg-sage-500' : 'bg-sage-200')}
                initial={{ height: 0 }} animate={{ height: d.v * 9 }} transition={{ duration: 0.6, delay: i * 0.04 }}
                title={`${d.label}: ${MOOD_META[d.v as MoodValue].label}`}
              />
            ) : <span className="h-1 w-full rounded-md bg-sand-200" title={`${d.label}: no entry`} />}
            <span className="text-[10px] text-ink-500">{d.label.slice(0, 3)}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

function JournalQuick() {
  const { openCrisis } = useStore()
  const { toast } = useToast()
  const nav = useNavigate()
  const [text, setText] = useState('')
  const [shared, setShared] = useState(false)
  const prompt = todaysPrompt()
  const save = () => {
    addJournal(prompt, text, shared)
    if (detectCrisis(text)) openCrisis()
    setText('')
    toast({ title: shared ? 'Saved and shared with your therapist' : 'Saved privately', action: { label: 'View', onClick: () => nav('/app/journal') } })
  }
  return (
    <Card className="p-5 md:col-span-2">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-family-soft text-family"><NotebookPen size={20} /></span>
      <p className="mt-3 font-semibold">{prompt}</p>
      <textarea
        value={text} onChange={(e) => setText(e.target.value)} rows={2} aria-label={prompt}
        placeholder="Only you can see this unless you share it."
        className="mt-3 w-full resize-none rounded-xl bg-sand-50 p-3 text-sm outline-none ring-1 ring-sand-200 placeholder:text-ink-500 focus:ring-2 focus:ring-sage-500"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-700">
          <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} className="h-4 w-4 accent-[var(--color-sage-700)]" />
          Share with my therapist
        </label>
        <Button size="sm" variant="secondary" disabled={!text.trim()} onClick={save}><Check size={15} /> Save</Button>
      </div>
    </Card>
  )
}

export function Breathing({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      role="dialog" aria-modal="true" aria-label="Breathing exercise"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-sage-900/95 text-white"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}
    >
      <div className="relative grid h-72 w-72 place-items-center">
        <motion.span className="absolute inset-0 rounded-full bg-sage-500/30" animate={{ scale: [0.55, 1, 0.55] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.span className="absolute inset-10 rounded-full bg-sage-500/50" animate={{ scale: [0.6, 1, 0.6] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.p className="relative font-serif text-2xl" animate={{ opacity: [1, 1, 0, 0, 1] }} transition={{ duration: 8, repeat: Infinity, times: [0, 0.45, 0.5, 0.95, 1] }}>Breathe in</motion.p>
        <motion.p className="absolute font-serif text-2xl" animate={{ opacity: [0, 0, 1, 1, 0] }} transition={{ duration: 8, repeat: Infinity, times: [0, 0.45, 0.5, 0.95, 1] }}>Breathe out</motion.p>
      </div>
      <Button variant="secondary" className="mt-12" onClick={onClose} autoFocus>I&rsquo;m done</Button>
    </motion.div>
  )
}
