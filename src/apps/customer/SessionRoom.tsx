import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft, CalendarPlus, Clock, Headphones, LifeBuoy, Lock, MessageSquareText, Mic, MicOff, PhoneOff, SendHorizontal,
  SignalHigh, SignalLow, SignalMedium, Star, Video, VideoOff, X,
} from 'lucide-react'
import { detectCrisis, raiseCrisis } from '../../backend/actions'
import { fmtTime } from '../../backend/time'
import type { Booking } from '../../backend/types'
import { Dialog } from '../../components/Dialog'
import { useToast } from '../../components/Toast'
import { Avatar, Button, cn } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import type { Therapist } from '../../data/types'
import { completeBooking, downloadIcs, firstName, joinState, sendRunningLate, useNow } from './model'
import { useStore } from './store'

/** Therapists usually open the room a little early; in the demo they join this long after you enter the waiting room. */
const THERAPIST_JOIN_MS = 7000

type Quality = 'good' | 'fair' | 'poor'
interface ChatLine { id: string; from: 'me' | 'them' | 'system'; text: string; at: number }

const mmss = (s: number) => {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.floor(s % 60)
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

/**
 * Simulated session room.
 * early (more than 10 min to go) -> countdown; open -> waiting room with device check; call -> video, audio or chat-first layout.
 * Leaving ends the session for the client and goes to the rating screen.
 */
export function SessionRoom() {
  const { id } = useParams()
  const { db } = useStore()
  const b = db.bookings.find((x) => x.id === id && x.clientId === db.meId)
  const t = b ? getTherapist(b.therapistId) : undefined
  const [demoOpen, setDemoOpen] = useState(false)
  const [inCall, setInCall] = useState(false)
  useNow(1000)

  if (!b || !t) {
    return <Shell><Notice title={'We couldn\u2019t find this session'} body="It may have been moved or cancelled." action={<Link to="/app/sessions"><Button className="bg-white text-ink-900 hover:bg-sand-100">Go to sessions</Button></Link>} /></Shell>
  }

  const js = joinState(b)
  if (!inCall) {
    if (b.status === 'cancelled') {
      return <Shell><Notice title="This session was cancelled" body={b.cancelReason ? `Reason: ${b.cancelReason}` : undefined} action={<Link to={`/app/book/${t.id}`}><Button className="bg-white text-ink-900 hover:bg-sand-100">Book a new time</Button></Link>} /></Shell>
    }
    if (b.status === 'completed' || b.status === 'no-show' || js.phase === 'ended') {
      return (
        <Shell>
          <Notice
            title="This session has ended" body={`It was ${fmtTime(b.start)} with ${t.name}.`}
            action={<div className="flex flex-wrap justify-center gap-2">
              {b.kind === 'session' && <Link to={`/app/sessions/${b.id}/feedback`}><Button className="bg-white text-ink-900 hover:bg-sand-100"><Star size={16} /> {b.rating ? 'See summary' : 'Rate and see summary'}</Button></Link>}
              <Link to="/app/sessions"><Button variant="ghost" className="text-white hover:bg-white/10">Sessions</Button></Link>
            </div>}
          />
        </Shell>
      )
    }
    if (js.phase === 'early' && !demoOpen) return <Early b={b} t={t} minutesToOpen={js.minutesToOpen} onDemoOpen={() => setDemoOpen(true)} />
    return <WaitingRoom b={b} t={t} onJoin={() => setInCall(true)} />
  }
  return <Call b={b} t={t} />
}

// ------------------------------------------------------------------ shells

function Shell({ children }: { children: ReactNode }) {
  return <div className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-ink-900 text-white">{children}</div>
}

function TopBar({ left, center, right }: { left?: ReactNode; center?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-3 text-sm sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-2">{left}</div>
      <div className="shrink-0 font-semibold tabular-nums">{center}</div>
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2">{right}</div>
    </div>
  )
}

function LeaveLink({ label = 'Leave' }: { label?: string }) {
  return <Link to="/app/sessions" className="inline-flex items-center gap-1.5 rounded-full px-2 py-1.5 font-semibold text-white/70 hover:bg-white/10 hover:text-white"><ArrowLeft size={16} /> {label}</Link>
}

function Notice({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <>
      <TopBar left={<LeaveLink label="Back" />} />
      <div className="grid flex-1 place-items-center p-6 text-center">
        <div className="max-w-sm">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/10"><Clock size={24} /></span>
          <h1 className="mt-5 font-serif text-2xl">{title}</h1>
          {body && <p className="mt-2 text-white/70">{body}</p>}
          {action && <div className="mt-6">{action}</div>}
        </div>
      </div>
    </>
  )
}

// ------------------------------------------------------------------ too early

function Early({ b, t, minutesToOpen, onDemoOpen }: { b: Booking; t: Therapist; minutesToOpen: number; onDemoOpen: () => void }) {
  const { me } = useStore()
  const { toast } = useToast()
  const secs = Math.max(0, (new Date(b.start).getTime() - 10 * 60000 - Date.now()) / 1000)
  return (
    <Shell>
      <TopBar left={<LeaveLink label="Back" />} center={<span className="text-white/70">Waiting room</span>} />
      <div className="grid flex-1 place-items-center p-6 text-center">
        <div className="w-full max-w-md">
          <Avatar name={t.name} hue={t.hue} size={88} className="mx-auto ring-4 ring-white/10" />
          <p className="mt-5 text-sm text-white/70">{b.kind === 'intro' ? 'Free intro call' : 'Session'} with {t.name} &middot; {fmtTime(b.start)}</p>
          <h1 className="mt-2 font-serif text-3xl">The room opens in</h1>
          <p className="mt-3 font-mono text-5xl font-semibold tabular-nums" aria-live="off">{mmss(secs)}</p>
          <p className="mt-3 text-white/70">
            You can join from {fmtTime(new Date(new Date(b.start).getTime() - 10 * 60000).toISOString())}, ten minutes before the start.
            {minutesToOpen > 60 && ' We\u2019ll send you a reminder an hour before.'}
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            <Button variant="secondary" className="bg-white/10 text-white ring-white/15 hover:bg-white/15" onClick={() => { downloadIcs(b, me.discreet); toast({ title: 'Calendar file downloaded' }) }}>
              <CalendarPlus size={16} /> Add to calendar
            </Button>
            <Link to="/app"><Button className="bg-white text-ink-900 hover:bg-sand-100">Back to home</Button></Link>
          </div>
          <button onClick={onDemoOpen} className="mt-10 rounded-full border border-dashed border-white/30 px-3 py-1.5 text-xs font-semibold text-white/70 hover:border-white/60 hover:text-white">
            Demo only: open the room now
          </button>
        </div>
      </div>
    </Shell>
  )
}

// ------------------------------------------------------------------ waiting room

function useMicLevel(on: boolean) {
  const [lvl, setLvl] = useState(0)
  useEffect(() => {
    if (!on) { setLvl(0); return }
    let k = 0
    const iv = setInterval(() => { k++; setLvl(0.25 + 0.55 * Math.abs(Math.sin(k * 0.9) * Math.cos(k * 0.37))) }, 140)
    return () => clearInterval(iv)
  }, [on])
  return lvl
}

function WaitingRoom({ b, t, onJoin }: { b: Booking; t: Therapist; onJoin: () => void }) {
  const { me } = useStore()
  const { toast } = useToast()
  const [enteredAt] = useState(() => Date.now())
  const [mic, setMic] = useState(true)
  const [cam, setCam] = useState(b.mode === 'video')
  const [lateSent, setLateSent] = useState<number | null>(null)
  const lvl = useMicLevel(mic && b.mode !== 'chat')
  const start = new Date(b.start).getTime()
  const joined = Date.now() >= start || Date.now() - enteredAt > THERAPIST_JOIN_MS
  const toStart = Math.max(0, (start - Date.now()) / 1000)
  const name = firstName(t.name)

  const late = (m: number) => {
    sendRunningLate(t.id, m)
    setLateSent(m)
    toast({ title: `${name} knows you\u2019re ${m} min late`, body: 'Sent as a message. Join whenever you can.' })
  }

  return (
    <Shell>
      <TopBar
        left={<LeaveLink />}
        center={<span className="text-white/80">Waiting room</span>}
        right={<span className="hidden items-center gap-1.5 text-white/70 sm:inline-flex"><Lock size={14} /> Encrypted</span>}
      />
      <div className="mx-auto grid w-full max-w-5xl flex-1 content-center gap-6 px-4 pb-8 sm:px-6 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
        {/* Self preview */}
        <div>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-ink-700 ring-1 ring-white/10 sm:aspect-video">
            {b.mode === 'chat' ? (
              <div className="absolute inset-0 grid place-items-center p-6 text-center">
                <div><MessageSquareText size={36} className="mx-auto text-white/60" /><p className="mt-3 font-semibold">Chat session</p><p className="mt-1 text-sm text-white/60">No camera or microphone needed. Just a quiet place to type.</p></div>
              </div>
            ) : cam ? (
              <div className="absolute inset-0 grid place-items-center" style={{ background: 'radial-gradient(circle at 50% 35%, #4a5a60, #222d31)' }}>
                <span className="grid h-28 w-28 place-items-center rounded-full bg-white/10 font-serif text-5xl">{(me.name || 'Y').slice(0, 1)}</span>
                <span className="absolute bottom-3 left-3 rounded-full bg-black/40 px-2.5 py-1 text-xs font-semibold">You &middot; preview</span>
              </div>
            ) : (
              <div className="absolute inset-0 grid place-items-center text-white/60"><div className="text-center"><VideoOff size={32} className="mx-auto" /><p className="mt-2 text-sm">{b.mode === 'audio' ? 'Audio session: camera stays off' : 'Camera is off'}</p></div></div>
            )}
          </div>
          {b.mode !== 'chat' && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <RoundBtn on={mic} onClick={() => setMic(!mic)} label={mic ? 'Mute microphone' : 'Unmute microphone'}>{mic ? <Mic size={20} /> : <MicOff size={20} />}</RoundBtn>
              {b.mode === 'video' && <RoundBtn on={cam} onClick={() => setCam(!cam)} label={cam ? 'Turn camera off' : 'Turn camera on'}>{cam ? <Video size={20} /> : <VideoOff size={20} />}</RoundBtn>}
              <div className="min-w-0 flex-1 rounded-2xl bg-white/5 px-4 py-2.5">
                <p className="text-xs text-white/60">Microphone</p>
                <div className="mt-1.5 flex h-2 gap-0.5" aria-hidden>
                  {Array.from({ length: 16 }).map((_, i) => <span key={i} className={cn('flex-1 rounded-sm transition-colors', i / 16 < lvl ? 'bg-sage-200' : 'bg-white/10')} />)}
                </div>
              </div>
            </div>
          )}
          <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
            <Check label="Connection" value="Good" />
            <Check label={b.mode === 'chat' ? 'Keyboard' : 'Speakers'} value="Ready" />
            <Check label="Privacy" value="Encrypted" />
          </div>
        </div>

        {/* Therapist status */}
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-3">
            <div className="relative">
              {joined && <span className="animate-pulse-ring absolute inset-0 rounded-full bg-sage-500/50" />}
              <Avatar name={t.name} hue={t.hue} size={56} className="relative" />
              <span className={cn('absolute bottom-0 right-0 h-4 w-4 rounded-full ring-2 ring-ink-900', joined ? 'bg-sage-500' : 'bg-white/30')} />
            </div>
            <div className="min-w-0">
              <p className="font-semibold">{t.name}</p>
              <p className="text-sm text-white/70">{joined ? 'In the room, ready for you' : 'Getting ready\u2026'}</p>
            </div>
          </div>
          <h1 className="mt-6 font-serif text-3xl leading-tight">{joined ? `${name} is ready when you are.` : toStart > 0 ? `Starts at ${fmtTime(b.start)}` : `${name} will join any moment`}</h1>
          <p className="mt-2 text-white/70">{toStart > 0 ? `In ${mmss(toStart)}. ` : ''}Take a slow breath. There&rsquo;s no right way to start.</p>
          <Button size="lg" className="mt-6 bg-white text-ink-900 hover:bg-sand-100" onClick={onJoin}>
            {b.mode === 'chat' ? <MessageSquareText size={18} /> : b.mode === 'audio' ? <Headphones size={18} /> : <Video size={18} />} {joined ? 'Join session' : 'Join and wait inside'}
          </Button>

          <div className="mt-6 rounded-2xl bg-white/5 p-4">
            <p className="text-sm font-semibold">Running late? Let {name} know</p>
            {lateSent ? (
              <p className="mt-1.5 text-sm text-sage-200">Sent: &ldquo;Running about {lateSent} minutes late.&rdquo;</p>
            ) : (
              <div className="mt-2.5 flex gap-2">
                {[5, 10, 15].map((m) => (
                  <button key={m} onClick={() => late(m)} className="flex-1 rounded-full bg-white/10 py-2 text-sm font-semibold hover:bg-white/20">{m} min</button>
                ))}
              </div>
            )}
          </div>
          <p className="mt-4 text-xs text-white/60">Tip: find a private spot{b.mode !== 'chat' ? ' and use headphones' : ''}. Press Esc twice to leave instantly.</p>
        </div>
      </div>
    </Shell>
  )
}

function Check({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/5 px-3 py-2">
      <p className="text-white/60">{label}</p>
      <p className="mt-0.5 font-semibold text-sage-200">{value}</p>
    </div>
  )
}

function RoundBtn({ on, onClick, label, children, className }: { on: boolean; onClick: () => void; label: string; children: ReactNode; className?: string }) {
  return (
    <button onClick={onClick} aria-label={label} aria-pressed={!on} title={label} className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-full transition-colors sm:h-14 sm:w-14', on ? 'bg-white/10 hover:bg-white/20' : 'bg-white text-ink-900', className)}>
      {children}
    </button>
  )
}

// ------------------------------------------------------------------ call

const REPLIES = [
  'Thank you for sharing that. What did you notice in your body when it happened?',
  'That makes a lot of sense. Take your time.',
  'Let\u2019s stay with that for a moment. What would you have wanted to happen instead?',
  'I hear you. You\u2019ve been carrying a lot this week.',
  'That\u2019s a really honest thing to say. How does it feel to put it into words?',
]

function useConnection() {
  const [q, setQ] = useState<Quality>('good')
  useEffect(() => {
    let alive = true
    const tick = () => {
      if (!alive) return
      const r = Math.random()
      setQ(r < 0.12 ? 'poor' : r < 0.3 ? 'fair' : 'good')
    }
    const iv = setInterval(tick, 9000)
    return () => { alive = false; clearInterval(iv) }
  }, [])
  return q
}

function ConnectionChip({ q }: { q: Quality }) {
  const Icon = q === 'good' ? SignalHigh : q === 'fair' ? SignalMedium : SignalLow
  return (
    <span
      role="status" aria-live="polite"
      className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
        q === 'good' ? 'bg-sage-500/20 text-sage-200' : q === 'fair' ? 'bg-family/25 text-family-soft' : 'bg-danger/30 text-danger-soft')}
    >
      <Icon size={14} /> {q === 'good' ? 'Good connection' : q === 'fair' ? 'Unstable' : 'Weak signal'}
    </span>
  )
}

function Call({ b, t }: { b: Booking; t: Therapist }) {
  const { me, db, openCrisis } = useStore()
  const nav = useNavigate()
  const chatFirst = b.mode === 'chat'
  const [joinedAt] = useState(() => Date.now())
  const [mic, setMic] = useState(true)
  const [cam, setCam] = useState(b.mode === 'video')
  const [chatOpen, setChatOpen] = useState(chatFirst)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [lines, setLines] = useState<ChatLine[]>([])
  const [typing, setTyping] = useState(false)
  const [unseen, setUnseen] = useState(0)
  const q = useConnection()
  const name = firstName(t.name)
  const first = (me.name || '').split(' ')[0]
  const replyIdx = useRef(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useNow(1000)

  const start = new Date(b.start).getTime()
  const elapsed = (Date.now() - Math.max(joinedAt, Math.min(start, Date.now()))) / 1000
  const left = Math.round((start + b.durationMin * 60000 - Date.now()) / 60000)

  const push = (l: Omit<ChatLine, 'id' | 'at'>) => {
    setLines((x) => [...x, { ...l, id: `${Date.now()}${Math.random()}`, at: Date.now() }])
    if (l.from === 'them' && !chatOpenRef.current) setUnseen((n) => n + 1)
  }
  const chatOpenRef = useRef(chatOpen)
  chatOpenRef.current = chatOpen
  useEffect(() => { if (chatOpen) setUnseen(0) }, [chatOpen])

  // The therapist greets you once you're in.
  useEffect(() => {
    push({ from: 'system', text: 'In-session chat is private to this session and isn\u2019t saved afterwards.' })
    const greet = setTimeout(() => {
      push({ from: 'them', text: chatFirst ? `Hi${first ? ` ${first}` : ''}, I\u2019m here. How has the week been since we last spoke?` : 'I\u2019ll drop links or worksheets here if we need them.' })
    }, chatFirst ? 1800 : 3000)
    timers.current.push(greet)
    const ts = timers.current
    return () => ts.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const send = (text: string) => {
    push({ from: 'me', text })
    if (detectCrisis(text)) {
      raiseCrisis({ clientId: db.meId, therapistId: t.id, source: 'message', excerpt: text.slice(0, 140) })
      openCrisis()
      timers.current.push(setTimeout(() => push({ from: 'them', text: `Thank you for telling me. I\u2019m right here with you, and we\u2019ll talk about this now. You\u2019re not in trouble.` }), 2000))
      return
    }
    setTyping(true)
    timers.current.push(setTimeout(() => {
      setTyping(false)
      push({ from: 'them', text: REPLIES[replyIdx.current++ % REPLIES.length] })
    }, 2600 + Math.random() * 1800))
  }

  const end = () => {
    completeBooking(b.id)
    nav(`/app/sessions/${b.id}/feedback`, { replace: true })
  }

  const controls = (
    <div className="flex shrink-0 items-center justify-center gap-3 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 sm:gap-4">
      {!chatFirst && <RoundBtn on={mic} onClick={() => setMic(!mic)} label={mic ? 'Mute' : 'Unmute'}>{mic ? <Mic size={20} /> : <MicOff size={20} />}</RoundBtn>}
      {b.mode === 'video' && <RoundBtn on={cam} onClick={() => setCam(!cam)} label={cam ? 'Camera off' : 'Camera on'}>{cam ? <Video size={20} /> : <VideoOff size={20} />}</RoundBtn>}
      {!chatFirst && (
        <div className="relative">
          <RoundBtn on={!chatOpen} onClick={() => setChatOpen(!chatOpen)} label={chatOpen ? 'Hide chat' : 'Show chat'}><MessageSquareText size={20} /></RoundBtn>
          {unseen > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-clay-500 px-1 text-[11px] font-bold ring-2 ring-ink-900">{unseen}</span>}
        </div>
      )}
      <RoundBtn on onClick={openCrisis} label="Get help now" className="text-clay-100"><LifeBuoy size={20} /></RoundBtn>
      <button onClick={() => setConfirmEnd(true)} aria-label="End session" className="inline-flex h-12 items-center gap-2 rounded-full bg-danger px-5 font-semibold hover:brightness-110 sm:h-14 sm:px-6">
        <PhoneOff size={20} /> <span className="hidden sm:inline">End</span>
      </button>
    </div>
  )

  return (
    <Shell>
      <TopBar
        left={<span className="inline-flex items-center gap-1.5 text-white/70"><Lock size={14} /> <span className="hidden sm:inline">Encrypted</span></span>}
        center={<span className="inline-flex items-center gap-2"><span className="h-2 w-2 animate-pulse rounded-full bg-danger" />{mmss(Math.max(0, elapsed))}</span>}
        right={<><span className="hidden text-white/60 md:inline">{left > 0 ? `${left} min left` : 'Over time'}</span><ConnectionChip q={q} /></>}
      />

      <div className="flex min-h-0 flex-1 gap-4 px-3 sm:px-6">
        {/* Stage */}
        {!chatFirst && (
          <div className="relative min-h-0 flex-1 overflow-hidden rounded-3xl" style={{ background: `radial-gradient(circle at 50% 40%, hsl(${t.hue} 30% 32%), hsl(${t.hue} 25% 13%))` }}>
            <div className="absolute inset-0 grid place-items-center">
              <div className="relative">
                <motion.span className="absolute -inset-4 rounded-full bg-white/10" animate={{ scale: [1, 1.08, 1], opacity: [0.4, 0.15, 0.4] }} transition={{ duration: 2.6, repeat: Infinity }} />
                <Avatar name={t.name} hue={t.hue} size={140} className="relative" />
              </div>
            </div>
            <p className="absolute bottom-4 left-4 rounded-full bg-black/40 px-3 py-1 text-sm">{t.name}{b.mode === 'audio' && ' \u00B7 audio'}</p>
            {q === 'poor' && <p className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1.5 text-xs font-semibold">Weak connection. Audio is prioritised.</p>}
            {b.mode === 'video' && (
              <div className="absolute bottom-4 right-4 grid h-32 w-24 place-items-center rounded-2xl bg-ink-700 ring-2 ring-white/10 sm:h-40 sm:w-32">
                {cam ? <span className="font-serif text-2xl">{(me.name || 'You').slice(0, 1)}</span> : <VideoOff className="text-white/50" />}
                {!mic && <span className="absolute left-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-black/50"><MicOff size={12} /></span>}
              </div>
            )}
          </div>
        )}

        {/* Chat */}
        <AnimatePresence initial={false}>
          {chatOpen && (
            <motion.aside
              key="chat"
              initial={chatFirst ? false : { opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }}
              className={cn('flex min-h-0 flex-col overflow-hidden rounded-3xl bg-surface text-ink-900',
                chatFirst ? 'mx-auto w-full max-w-2xl flex-1' : 'fixed inset-x-3 bottom-24 top-16 z-10 sm:static sm:inset-auto sm:w-96 sm:shrink-0')}
            >
              <div className="flex shrink-0 items-center gap-3 border-b border-sand-200 px-4 py-3">
                <Avatar name={t.name} hue={t.hue} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{chatFirst ? t.name : 'Session chat'}</p>
                  <p className="text-xs text-ink-500">{typing ? `${name} is typing\u2026` : chatFirst ? 'Chat session \u00B7 live' : `With ${name}`}</p>
                </div>
                {!chatFirst && <button onClick={() => setChatOpen(false)} aria-label="Close chat" className="rounded-full p-2 text-ink-500 hover:bg-sand-100"><X size={17} /></button>}
              </div>
              <ChatBody lines={lines} typing={typing} name={name} onSend={send} />
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {controls}

      <Dialog
        open={confirmEnd} onClose={() => setConfirmEnd(false)} size="sm" title="End the session?"
        description={left > 5 ? `There are still about ${left} minutes left. ${name} will be told you\u2019ve left.` : `${name} will see that you\u2019ve left.`}
        footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setConfirmEnd(false)}>Stay</Button><Button variant="danger" onClick={end}><PhoneOff size={16} /> End session</Button></div>}
      >
        <p className="text-sm text-ink-700">Next, you can rate the session privately and see any homework.</p>
      </Dialog>
    </Shell>
  )
}

function ChatBody({ lines, typing, name, onSend }: { lines: ChatLine[]; typing: boolean; name: string; onSend: (t: string) => void }) {
  const [draft, setDraft] = useState('')
  const scroller = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lines.length, typing])
  const items = useMemo(() => lines, [lines])
  const submit = () => {
    const v = draft.trim()
    if (!v) return
    onSend(v)
    setDraft('')
  }
  return (
    <>
      <div ref={scroller} className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-4" aria-live="polite">
        {items.map((l) => l.from === 'system' ? (
          <p key={l.id} className="mx-auto max-w-xs rounded-xl bg-sand-100 px-3 py-2 text-center text-xs text-ink-700">{l.text}</p>
        ) : (
          <motion.div key={l.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn('flex', l.from === 'me' ? 'justify-end' : 'justify-start')}>
            <div className="max-w-[85%]">
              <p className={cn('rounded-2xl px-3.5 py-2 text-[15px] leading-snug', l.from === 'me' ? 'rounded-br-md bg-sage-700 text-white' : 'rounded-bl-md bg-sand-100 text-ink-900')}>{l.text}</p>
              <p className={cn('mt-0.5 text-[11px] text-ink-500', l.from === 'me' && 'text-right')}>{fmtTime(new Date(l.at).toISOString())}</p>
            </div>
          </motion.div>
        ))}
        {typing && (
          <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-sand-100 px-3.5 py-3 w-fit" aria-label={`${name} is typing`}>
            {[0, 1, 2].map((i) => <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-ink-500" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }} />)}
          </div>
        )}
      </div>
      <form className="flex shrink-0 items-end gap-2 border-t border-sand-200 p-2.5" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <textarea
          value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} aria-label={`Message ${name}`} placeholder={`Message ${name}\u2026`}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() } }}
          className="max-h-28 min-h-10 flex-1 resize-none rounded-xl bg-sand-50 px-3 py-2 text-[15px] outline-none ring-1 ring-sand-200 placeholder:text-ink-500 focus:ring-2 focus:ring-sage-500"
        />
        <Button type="submit" size="sm" className="h-10 w-10 shrink-0 px-0" disabled={!draft.trim()} aria-label="Send"><SendHorizontal size={17} /></Button>
      </form>
    </>
  )
}

