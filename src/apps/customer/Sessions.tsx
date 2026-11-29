import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, Clock3 } from 'lucide-react'
import { Button } from '../../components/ui'
import { SessionCard } from './booking-ui'
import { pastBookings, upcomingBookings } from './model'
import { EmptyState, PageTitle } from './parts'
import { useStore } from './store'

export function Sessions() {
  const { db, pendingCancels } = useStore()
  const [showCancelled, setShowCancelled] = useState(false)
  const upcoming = upcomingBookings(db).filter((b) => !pendingCancels.includes(b.id))
  const pastAll = pastBookings(db)
  const past = pastAll.filter((b) => showCancelled || b.status !== 'cancelled')
  const cancelledCount = pastAll.length - pastAll.filter((b) => b.status !== 'cancelled').length

  return (
    <div className="space-y-8">
      <PageTitle title="Sessions" action={<Link to="/app/matches"><Button size="sm" variant="secondary">Book another</Button></Link>} />
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Upcoming</h2>
        {upcoming.length === 0 ? (
          <EmptyState
            icon={CalendarDays} title="Nothing booked"
            body="When you book a session or a free intro call, it shows up here with a reminder."
            action={<Link to="/app/matches"><Button>Find a therapist</Button></Link>}
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">{upcoming.map((b) => <SessionCard key={b.id} b={b} />)}</div>
        )}
      </section>
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-ink-500">Past</h2>
          {cancelledCount > 0 && (
            <button onClick={() => setShowCancelled((s) => !s)} className="text-sm font-semibold text-sage-700 hover:underline">
              {showCancelled ? 'Hide cancelled' : `Show cancelled (${cancelledCount})`}
            </button>
          )}
        </div>
        {past.length === 0 ? (
          <EmptyState icon={Clock3} tone="sand" title="No past sessions yet" body="After your first session you'll find summaries and homework here." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">{past.map((b) => <SessionCard key={b.id} b={b} />)}</div>
        )}
      </section>
    </div>
  )
}
