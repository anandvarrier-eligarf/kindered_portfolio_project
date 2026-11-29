import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { Lock, Mic, MicOff, PhoneOff, Video, VideoOff } from 'lucide-react'
import { Avatar } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import { useStore } from './store'

/** Simulated session room: waiting room countdown, then an in-call view. */
export function SessionRoom() {
  const { id } = useParams()
  const nav = useNavigate()
  const { bookings, profile } = useStore()
  const b = bookings.find((x) => x.id === id)
  const t = b ? getTherapist(b.therapistId) : null
  const [count, setCount] = useState(5)
  const [mic, setMic] = useState(true)
  const [cam, setCam] = useState(true)
  const [secs, setSecs] = useState(0)

  useEffect(() => {
    if (count <= 0) {
      const id = setInterval(() => setSecs((s) => s + 1), 1000)
      return () => clearInterval(id)
    }
    const id = setTimeout(() => setCount((c) => c - 1), 1000)
    return () => clearTimeout(id)
  }, [count])

  if (!b || !t) return <p>Session not found.</p>
  const inCall = count <= 0
  const mm = String(Math.floor(secs / 60)).padStart(2, '0')
  const ss = String(secs % 60).padStart(2, '0')

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-ink-900 text-white">
      <div className="flex items-center justify-between px-5 py-4 text-sm">
        <span className="flex items-center gap-1.5 text-white/70"><Lock size={14} /> Encrypted</span>
        <span className="font-semibold">{inCall ? `${mm}:${ss}` : 'Waiting room'}</span>
        <span className="w-20" />
      </div>

      <div className="relative flex flex-1 items-center justify-center p-4">
        {!inCall ? (
          <div className="text-center">
            <div className="relative mx-auto h-40 w-40">
              <span className="animate-breathe absolute inset-0 rounded-full bg-sage-500/30" />
              <span className="absolute inset-6 grid place-items-center">
                <Avatar name={t.name} hue={t.hue} size={112} />
              </span>
            </div>
            <p className="mt-6 font-serif text-2xl">{t.name} will join in {count}s</p>
            <p className="mt-2 text-white/60">Take a slow breath. There&rsquo;s no right way to start.</p>
          </div>
        ) : (
          <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="relative h-full w-full max-w-5xl overflow-hidden rounded-3xl"
            style={{ background: `radial-gradient(circle at 50% 40%, hsl(${t.hue} 30% 32%), hsl(${t.hue} 25% 14%))` }}>
            <div className="absolute inset-0 grid place-items-center">
              <Avatar name={t.name} hue={t.hue} size={160} />
            </div>
            <p className="absolute bottom-4 left-4 rounded-full bg-black/40 px-3 py-1 text-sm">{t.name}</p>
            <div className={clsx('absolute bottom-4 right-4 grid h-32 w-24 place-items-center rounded-2xl bg-ink-700 ring-2 ring-white/10 sm:h-40 sm:w-32', !cam && 'bg-ink-700/60')}>
              {cam ? <span className="font-serif text-2xl">{(profile.name || 'You').slice(0, 1)}</span> : <VideoOff className="text-white/50" />}
            </div>
          </motion.div>
        )}
      </div>

      <div className="flex justify-center gap-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2">
        <Ctrl on={mic} onClick={() => setMic(!mic)} label={mic ? 'Mute' : 'Unmute'}>{mic ? <Mic /> : <MicOff />}</Ctrl>
        <Ctrl on={cam} onClick={() => setCam(!cam)} label={cam ? 'Camera off' : 'Camera on'}>{cam ? <Video /> : <VideoOff />}</Ctrl>
        <button onClick={() => nav('/app/sessions')} aria-label="Leave session" className="grid h-14 w-14 place-items-center rounded-full bg-danger">
          <PhoneOff />
        </button>
      </div>
    </div>
  )
}

function Ctrl({ on, onClick, label, children }: { on: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} className={clsx('grid h-14 w-14 place-items-center rounded-full', on ? 'bg-white/10' : 'bg-white text-ink-900')}>
      {children}
    </button>
  )
}
