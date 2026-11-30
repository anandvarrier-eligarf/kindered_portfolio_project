import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { CalendarPlus, Check, CircleX, MessageCircle } from 'lucide-react'
import { fmtDayTime } from '../../backend/time'
import { useToast } from '../../components/Toast'
import { Avatar, Button, Card, rupees } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import { MODE_ICON } from './booking-ui'
import { MODE_LABEL, downloadIcs, firstName } from './model'
import { useTheme } from '../../theme/context'
import { MotifConfetti, StampCheck } from '../../theme/touches'
import { EmptyState } from './parts'
import { useStore } from './store'

export function Confirmed() {
  const { id } = useParams()
  const { db, me } = useStore()
  const { toast } = useToast()
  const { theme } = useTheme()
  const b = db.bookings.find((x) => x.id === id && x.clientId === db.meId)
  if (!b) return <EmptyState icon={CircleX} title="Booking not found" body="It may have been cancelled." action={<Link to="/app/sessions"><Button>Go to sessions</Button></Link>} />
  const t = getTherapist(b.therapistId)!
  const ModeIcon = MODE_ICON[b.mode]
  const paid = b.paidWith === 'free' ? 'Free' : b.paidWith === 'credits' ? '1 employer credit' : `${rupees(b.price)} paid by ${b.paidWith === 'upi' ? 'UPI' : 'card'}`

  return (
    <div className="mx-auto max-w-md pt-4 text-center">
      {theme === 'block' ? (
        <div className="relative mx-auto grid h-28 w-28 place-items-center">
          <StampCheck size={112} />
          <MotifConfetti />
        </div>
      ) : (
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
          <Check size={40} strokeWidth={2.5} />
        </motion.span>
      </div>
      )}

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <h1 className="mt-8 font-serif text-3xl text-ink-900">
          {b.kind === 'intro' ? 'Intro call booked' : 'You\u2019re booked'}{me.name ? `, ${me.name.split(' ')[0]}` : ''}.
        </h1>
        <p className="mt-2 text-ink-500">Taking this step matters. We&rsquo;ll remind you an hour before.</p>

        <Card className="mt-8 p-5 text-left">
          <div className="flex items-center gap-3">
            <Avatar name={t.name} hue={t.hue} size={52} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{t.name}</p>
              <p className="text-sm text-ink-500">{fmtDayTime(b.start)} &middot; {b.durationMin} min</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-sage-50 text-sage-700" title={MODE_LABEL[b.mode]}><ModeIcon size={18} /></span>
          </div>
          <p className="mt-3 text-sm text-ink-500">{paid} &middot; Booking ID {b.id.slice(-6).toUpperCase()}</p>
          <div className="mt-4 rounded-xl bg-sand-50 p-4 text-sm text-ink-700">
            <p className="font-semibold">What happens next</p>
            <ol className="mt-2 space-y-1.5 text-ink-700">
              <li className="flex gap-2"><span className="font-semibold text-sage-700">1.</span> {firstName(t.name)} gets your topics{me.intakeText ? ' and what you wrote' : ''}, nothing else.</li>
              <li className="flex gap-2"><span className="font-semibold text-sage-700">2.</span> The room opens 10 minutes before. Find a private spot{b.mode !== 'chat' ? ' with headphones' : ''}.</li>
              {me.entry === 'family'
                ? <li className="flex gap-2"><span className="font-semibold text-sage-700">3.</span> The first 10 minutes are with you, then {me.childName || 'your child'} talks alone.</li>
                : <li className="flex gap-2"><span className="font-semibold text-sage-700">3.</span> There&rsquo;s nothing to prepare. Come as you are.</li>}
            </ol>
          </div>
        </Card>

        <div className="mt-6 space-y-2">
          <Button variant="secondary" block onClick={() => { downloadIcs(b, me.discreet); toast({ title: 'Calendar file downloaded', body: 'Open it to add the session to your calendar.' }) }}>
            <CalendarPlus size={18} /> Add to calendar
          </Button>
          <Link to={`/app/messages/${t.id}`} className="block"><Button variant="ghost" block><MessageCircle size={18} /> Send {firstName(t.name)} a note</Button></Link>
          <Link to="/app" className="block"><Button block>Go to home</Button></Link>
        </div>
      </motion.div>
    </div>
  )
}
