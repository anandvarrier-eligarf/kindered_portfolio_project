import clsx from 'clsx'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, BookOpen, Briefcase, Headphones, NotebookPen, Video, Wind } from 'lucide-react'
import { Avatar, Button, Card, SectionTitle } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import { useStore } from './store'

const MOODS = [
  { v: 1, face: '\u{1F614}', label: 'Rough' },
  { v: 2, face: '\u{1F615}', label: 'Low' },
  { v: 3, face: '\u{1F610}', label: 'Okay' },
  { v: 4, face: '\u{1F642}', label: 'Good' },
  { v: 5, face: '\u{1F604}', label: 'Great' },
]

const PROMPTS = [
  'What took up most of your energy today?',
  'Name one small thing that went okay.',
  'What would you like to bring to your next session?',
]

export function Home() {
  const { profile, bookings, moods, logMood, credits } = useStore()
  const upcoming = bookings.find((b) => b.status === 'upcoming')
  const t = upcoming ? getTherapist(upcoming.therapistId) : null
  const [mood, setMood] = useState<number | null>(null)
  const [breathing, setBreathing] = useState(false)
  const [journal, setJournal] = useState('')
  const [saved, setSaved] = useState(false)
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="space-y-8">
      <div>
        <p className="text-ink-500">{greet}</p>
        <h1 className="font-serif text-3xl text-ink-900 sm:text-4xl">{profile.name || 'there'}</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        {/* Upcoming session */}
        {t && upcoming ? (
          <Card className="relative overflow-hidden bg-sage-700 p-6 text-white ring-0">
            <div className="absolute -right-10 -top-10 h-44 w-44 rounded-full bg-sage-600" />
            <div className="absolute -bottom-16 right-10 h-32 w-32 rounded-full bg-sage-500/50" />
            <div className="relative">
              <p className="text-sm text-sage-100">Your next session</p>
              <p className="mt-1 font-serif text-2xl">{upcoming.day}, {upcoming.time}</p>
              <div className="mt-5 flex items-center gap-3">
                <Avatar name={t.name} hue={t.hue} size={44} />
                <div><p className="font-semibold">{t.name}</p><p className="text-sm text-sage-100">{t.title}</p></div>
              </div>
              <div className="mt-6 flex gap-2">
                <Link to={`/app/session/${upcoming.id}`}>
                  <Button className="bg-white text-sage-900 hover:bg-sage-50"><Video size={18} /> Join waiting room</Button>
                </Link>
              </div>
            </div>
          </Card>
        ) : (
          <Card className="flex flex-col justify-between bg-sand-100 p-6 ring-0">
            <div>
              <p className="font-serif text-2xl text-ink-900">No session booked yet</p>
              <p className="mt-1 text-ink-500">Your matches are ready whenever you are.</p>
            </div>
            <Link to="/app/matches" className="mt-6"><Button>See my matches <ArrowRight size={18} /></Button></Link>
          </Card>
        )}

        {/* Mood check-in */}
        <Card className="p-6">
          <p className="font-semibold text-ink-900">How are you feeling right now?</p>
          <div className="mt-4 flex justify-between">
            {MOODS.map((m) => (
              <button
                key={m.v} onClick={() => { setMood(m.v); logMood(m.v) }}
                className={clsx('flex flex-col items-center gap-1 rounded-2xl px-2 py-2 transition-all', mood === m.v ? 'scale-110 bg-sage-50' : 'hover:bg-sand-50')}
                aria-label={m.label}
              >
                <span className="text-3xl">{m.face}</span>
                <span className="text-[11px] font-medium text-ink-500">{m.label}</span>
              </button>
            ))}
          </div>
          <div className="mt-5 flex h-14 items-end gap-1.5">
            {moods.slice(-7).map((m, i) => (
              <motion.div
                key={`${m.date}-${i}`} className="flex flex-1 flex-col items-center gap-1"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              >
                <motion.span
                  className={clsx('w-full rounded-md', m.date === 'Today' ? 'bg-sage-500' : 'bg-sage-200')}
                  initial={{ height: 0 }} animate={{ height: m.value * 8 }} transition={{ duration: 0.6, delay: i * 0.05 }}
                />
                <span className="text-[10px] text-ink-300">{m.date.slice(0, 3)}</span>
              </motion.div>
            ))}
          </div>
          <AnimatePresence>
            {mood !== null && (
              <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-3 text-sm text-ink-500">
                {mood <= 2 ? 'Thanks for being honest. Want to try a 1-minute breathing exercise?' : 'Logged. Your therapist can see this trend if you choose to share it.'}
              </motion.p>
            )}
          </AnimatePresence>
        </Card>
      </div>

      {profile.entry === 'work' && (
        <Card className="flex items-center gap-4 bg-work-soft/50 p-5 ring-work/20">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-surface text-work"><Briefcase size={20} /></span>
          <div className="flex-1"><p className="font-semibold">{credits} sessions left from your employer</p><p className="text-sm text-ink-500">Renews 1 April · Your employer never sees who you talk to.</p></div>
        </Card>
      )}

      <div>
        <SectionTitle>Between sessions</SectionTitle>
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-campus-soft text-campus"><Wind size={20} /></span>
            <p className="mt-3 font-semibold">Breathe for a minute</p>
            <p className="text-sm text-ink-500">4 seconds in, 4 seconds out</p>
            <Button variant="secondary" size="sm" className="mt-4" onClick={() => setBreathing(true)}>Start</Button>
          </Card>
          <Card className="p-5 md:col-span-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-family-soft text-family"><NotebookPen size={20} /></span>
            <p className="mt-3 font-semibold">{PROMPTS[new Date().getDate() % PROMPTS.length]}</p>
            <textarea
              value={journal} onChange={(e) => { setJournal(e.target.value); setSaved(false) }} rows={2}
              placeholder="Only you can see this unless you share it."
              className="mt-3 w-full resize-none rounded-xl bg-sand-50 p-3 text-sm outline-none ring-1 ring-sand-200 focus:ring-2 focus:ring-sage-500"
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-ink-300">{saved ? 'Saved privately' : ''}</span>
              <Button size="sm" variant="secondary" disabled={!journal.trim()} onClick={() => setSaved(true)}>Save</Button>
            </div>
          </Card>
        </div>
      </div>

      <div>
        <SectionTitle>Short reads</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: BookOpen, title: 'What to expect in your first session', mins: 3 },
            { icon: Headphones, title: 'A 5-minute body scan for exam nights', mins: 5 },
            { icon: BookOpen, title: 'How to tell your therapist it isn\u2019t working', mins: 4 },
          ].map(({ icon: Icon, title, mins }) => (
            <Card key={title} className="flex items-center gap-3 p-4">
              <Icon size={20} className="shrink-0 text-ink-300" />
              <div><p className="font-medium text-ink-900">{title}</p><p className="text-xs text-ink-500">{mins} min</p></div>
            </Card>
          ))}
        </div>
      </div>

      <AnimatePresence>{breathing && <Breathing onClose={() => setBreathing(false)} />}</AnimatePresence>
    </div>
  )
}

function Breathing({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-sage-900/95 text-white"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    >
      <div className="relative grid h-72 w-72 place-items-center">
        <motion.span
          className="absolute inset-0 rounded-full bg-sage-500/30"
          animate={{ scale: [0.55, 1, 0.55] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.span
          className="absolute inset-10 rounded-full bg-sage-500/50"
          animate={{ scale: [0.6, 1, 0.6] }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.p
          className="relative font-serif text-2xl"
          animate={{ opacity: [1, 1, 0, 0, 1] }} transition={{ duration: 8, repeat: Infinity, times: [0, 0.45, 0.5, 0.95, 1] }}
        >
          Breathe in
        </motion.p>
        <motion.p
          className="absolute font-serif text-2xl"
          animate={{ opacity: [0, 0, 1, 1, 0] }} transition={{ duration: 8, repeat: Infinity, times: [0, 0.45, 0.5, 0.95, 1] }}
        >
          Breathe out
        </motion.p>
      </div>
      <Button variant="secondary" className="mt-12" onClick={onClose}>I&rsquo;m done</Button>
    </motion.div>
  )
}
