import { Link } from 'react-router-dom'
import { MessageSquare, Mic, Video } from 'lucide-react'
import { Avatar, Button, Card, rupees } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import { useStore, type Booking } from './store'

export function Sessions() {
  const { bookings } = useStore()
  const upcoming = bookings.filter((b) => b.status === 'upcoming')
  const past = bookings.filter((b) => b.status === 'completed')

  return (
    <div className="space-y-8">
      <h1 className="font-serif text-3xl text-ink-900">Sessions</h1>
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Upcoming</h2>
        {upcoming.length === 0 ? (
          <Card className="p-6 text-ink-500">Nothing booked. <Link to="/app/matches" className="font-semibold text-sage-600 underline">Find a therapist</Link></Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">{upcoming.map((b) => <SessionCard key={b.id} b={b} />)}</div>
        )}
      </section>
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Past</h2>
        <div className="grid gap-3 md:grid-cols-2">{past.map((b) => <SessionCard key={b.id} b={b} />)}</div>
      </section>
    </div>
  )
}

function SessionCard({ b }: { b: Booking }) {
  const t = getTherapist(b.therapistId)!
  const Icon = { video: Video, audio: Mic, chat: MessageSquare }[b.mode]
  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <Avatar name={t.name} hue={t.hue} size={48} />
        <div className="flex-1">
          <p className="font-semibold">{t.name}</p>
          <p className="flex items-center gap-1.5 text-sm text-ink-500"><Icon size={14} /> {b.day}, {b.time}</p>
        </div>
        <span className="text-sm text-ink-500">{b.paidWith === 'credits' ? 'Credit' : rupees(b.price)}</span>
      </div>
      <div className="mt-4 flex gap-2">
        {b.status === 'upcoming' ? (
          <>
            <Link to={`/app/session/${b.id}`} className="flex-1"><Button block size="sm">Join</Button></Link>
            <Button size="sm" variant="secondary">Reschedule</Button>
          </>
        ) : (
          <>
            <Link to={`/app/book/${t.id}`} className="flex-1"><Button block size="sm" variant="secondary">Book again</Button></Link>
            <Button size="sm" variant="ghost">Session notes</Button>
          </>
        )}
      </div>
    </Card>
  )
}
