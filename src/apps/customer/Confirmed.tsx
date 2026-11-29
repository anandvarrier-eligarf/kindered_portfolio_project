import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { CalendarPlus, Check, MessageSquare, Mic, Video } from 'lucide-react'
import { Avatar, Button, Card } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import { useStore } from './store'

export function Confirmed() {
  const { id } = useParams()
  const { bookings, profile } = useStore()
  const b = bookings.find((x) => x.id === id)
  if (!b) return <p>Booking not found.</p>
  const t = getTherapist(b.therapistId)!
  const ModeIcon = { video: Video, audio: Mic, chat: MessageSquare }[b.mode]

  return (
    <div className="mx-auto max-w-md pt-6 text-center">
      <div className="relative mx-auto h-28 w-28">
        {[0, 1].map((i) => (
          <motion.span
            key={i} className="absolute inset-0 rounded-full bg-sage-100"
            initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1.25 + i * 0.25, opacity: [0, 0.8, 0] }}
            transition={{ duration: 1.6, delay: 0.25 + i * 0.2, ease: 'easeOut' }}
          />
        ))}
        <motion.span
          className="absolute inset-3 grid place-items-center rounded-full bg-sage-500 text-white"
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}
        >
          <motion.span initial={{ pathLength: 0, opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
            <Check size={40} strokeWidth={2.5} />
          </motion.span>
        </motion.span>
      </div>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <h1 className="mt-8 font-serif text-3xl text-ink-900">You&rsquo;re booked{profile.name ? `, ${profile.name}` : ''}.</h1>
        <p className="mt-2 text-ink-500">Taking this step matters. We&rsquo;ll remind you an hour before.</p>

        <Card className="mt-8 p-5 text-left">
          <div className="flex items-center gap-3">
            <Avatar name={t.name} hue={t.hue} size={52} />
            <div className="flex-1">
              <p className="font-semibold">{t.name}</p>
              <p className="text-sm text-ink-500">{b.day}, {b.time}</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-sage-50 text-sage-700"><ModeIcon size={18} /></span>
          </div>
          <div className="mt-4 rounded-xl bg-sand-50 p-3 text-sm text-ink-700">
            <p className="font-semibold">Before your session</p>
            <ul className="mt-1 list-inside list-disc space-y-0.5 text-ink-500">
              <li>Find a private spot with headphones</li>
              <li>There&rsquo;s nothing to prepare. Just come as you are.</li>
              {profile.entry === 'family' && <li>The first 10 minutes are with you, then {profile.childName || 'your child'} talks alone</li>}
            </ul>
          </div>
        </Card>

        <div className="mt-6 space-y-2">
          <Button variant="secondary" block><CalendarPlus size={18} /> Add to calendar</Button>
          <Link to="/app" className="block"><Button block>Go to home</Button></Link>
        </div>
      </motion.div>
    </div>
  )
}
