import clsx from 'clsx'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, Briefcase, CreditCard, MessageSquare, Mic, ShieldCheck, Smartphone, Video } from 'lucide-react'
import { Avatar, Button, Card, rupees } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import type { SessionMode } from '../../data/types'
import { useStore, type Booking } from './store'

const MODES: { id: SessionMode; label: string; icon: typeof Video; note: string }[] = [
  { id: 'video', label: 'Video', icon: Video, note: 'Face to face' },
  { id: 'audio', label: 'Audio', icon: Mic, note: 'Camera off' },
  { id: 'chat', label: 'Chat', icon: MessageSquare, note: 'Type in real time' },
]

function nextDays() {
  const out: { key: string; dow: string; date: number; label: string }[] = []
  const d = new Date()
  for (let i = 0; i < 10; i++) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i)
    out.push({
      key: x.toISOString().slice(0, 10),
      dow: i === 0 ? 'Today' : i === 1 ? 'Tmrw' : x.toLocaleDateString('en-IN', { weekday: 'short' }),
      date: x.getDate(),
      label: i === 0 ? 'Today' : x.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
    })
  }
  return out
}

const SLOTS = ['8:00 AM', '10:30 AM', '1:00 PM', '4:00 PM', '6:00 PM', '7:00 PM', '8:30 PM', '9:30 PM']

export function Book() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const t = getTherapist(id)!
  const { profile, credits, addBooking } = useStore()
  const days = useMemo(nextDays, [])
  const [day, setDay] = useState(days[0].key)
  const [time, setTime] = useState<string | null>(null)
  const [mode, setMode] = useState<SessionMode>('video')
  const usesCredits = profile.entry === 'work' && credits > 0
  const [pay, setPay] = useState<Booking['paidWith']>(usesCredits ? 'credits' : 'upi')
  const [busy, setBusy] = useState(false)

  // Deterministic "taken" slots so the grid looks real.
  const taken = (d: string, s: string) => (d.charCodeAt(9) + s.charCodeAt(0) + t.id.charCodeAt(1)) % 3 === 0

  const confirm = () => {
    setBusy(true)
    const b: Booking = {
      id: `b${Date.now()}`, therapistId: t.id, day: days.find((d) => d.key === day)!.label, time: time!,
      mode, price: pay === 'credits' ? 0 : t.price, paidWith: pay, status: 'upcoming',
    }
    setTimeout(() => {
      addBooking(b)
      nav(`/app/confirmed/${b.id}`, { replace: true })
    }, 1100)
  }

  return (
    <div className="pb-24 lg:pb-0">
      <button onClick={() => nav(-1)} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900">
        <ArrowLeft size={16} /> Back
      </button>
      <h1 className="font-serif text-3xl text-ink-900">Book a session</h1>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-7">
          <section>
            <h2 className="mb-3 font-semibold">Pick a day</h2>
            <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              {days.map((d) => (
                <button
                  key={d.key} onClick={() => { setDay(d.key); setTime(null) }}
                  className={clsx('flex w-16 shrink-0 flex-col items-center rounded-2xl py-3 ring-1 transition-colors',
                    day === d.key ? 'bg-sage-700 text-white ring-sage-700' : 'bg-surface text-ink-700 ring-sand-200 hover:ring-sand-300')}
                >
                  <span className="text-xs opacity-80">{d.dow}</span>
                  <span className="text-xl font-semibold">{d.date}</span>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-3 font-semibold">Pick a time <span className="text-sm font-normal text-ink-500">(IST)</span></h2>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {SLOTS.map((s) => {
                const off = taken(day, s)
                return (
                  <button
                    key={s} disabled={off} onClick={() => setTime(s)}
                    className={clsx('rounded-xl py-3 text-sm font-semibold ring-1 transition-colors',
                      off ? 'cursor-not-allowed bg-sand-100 text-ink-300 line-through ring-transparent'
                        : time === s ? 'bg-sage-700 text-white ring-sage-700' : 'bg-surface text-ink-700 ring-sand-200 hover:ring-sage-500')}
                  >
                    {s}
                  </button>
                )
              })}
            </div>
          </section>

          <section>
            <h2 className="mb-3 font-semibold">How would you like to talk?</h2>
            <div className="grid grid-cols-3 gap-2">
              {MODES.map(({ id: m, label, icon: Icon, note }) => (
                <button
                  key={m} onClick={() => setMode(m)}
                  className={clsx('flex flex-col items-center gap-1 rounded-2xl p-4 ring-1 transition-colors',
                    mode === m ? 'bg-sage-50 ring-2 ring-sage-500' : 'bg-surface ring-sand-200 hover:ring-sand-300')}
                >
                  <Icon size={22} className={mode === m ? 'text-sage-700' : 'text-ink-500'} />
                  <span className="font-semibold text-ink-900">{label}</span>
                  <span className="text-[11px] text-ink-500">{note}</span>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-3 font-semibold">Payment</h2>
            <div className="space-y-2">
              {profile.entry === 'work' && (
                <PayOption id="credits" sel={pay} set={setPay} icon={Briefcase} disabled={credits === 0}
                  title={`Employer credits \u00B7 ${credits} left`} sub="Your employer sees only total usage, never your name or therapist." />
              )}
              <PayOption id="upi" sel={pay} set={setPay} icon={Smartphone} title="UPI" sub="GPay, PhonePe, Paytm, BHIM" />
              <PayOption id="card" sel={pay} set={setPay} icon={CreditCard} title="Card" sub="Debit or credit card" />
            </div>
          </section>
        </div>

        <div>
          <Card className="p-5 lg:sticky lg:top-10">
            <div className="flex items-center gap-3">
              <Avatar name={t.name} hue={t.hue} size={48} />
              <div><p className="font-semibold">{t.name}</p><p className="text-sm text-ink-500">{t.title}</p></div>
            </div>
            <dl className="mt-5 space-y-2 text-sm">
              <SummaryRow k="When" v={time ? `${days.find((d) => d.key === day)!.label}, ${time}` : 'Choose a time'} />
              <SummaryRow k="Mode" v={MODES.find((m) => m.id === mode)!.label} />
              <SummaryRow k="Duration" v="50 minutes" />
              {profile.entry === 'family' && <SummaryRow k="For" v={profile.childName || 'Your child'} />}
              <div className="border-t border-sand-200 pt-3">
                <SummaryRow k="Total" v={pay === 'credits' ? '1 credit' : rupees(t.price)} strong />
              </div>
            </dl>
            <Button block size="lg" className="mt-5 hidden lg:flex" disabled={!time || busy} onClick={confirm}>
              {busy ? 'Confirming\u2026' : 'Confirm booking'}
            </Button>
            <p className="mt-3 flex items-center justify-center gap-1 text-xs text-ink-500"><ShieldCheck size={13} /> End-to-end encrypted sessions</p>
          </Card>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-[60px] z-20 border-t border-sand-200 bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto max-w-md">
          <Button block size="lg" disabled={!time || busy} onClick={confirm}>
            {busy ? (
              <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.2 }}>Confirming&hellip;</motion.span>
            ) : time ? `Confirm \u00B7 ${pay === 'credits' ? '1 credit' : rupees(t.price)}` : 'Choose a time'}
          </Button>
        </div>
      </div>
    </div>
  )
}

function PayOption({ id, sel, set, icon: Icon, title, sub, disabled }: {
  id: Booking['paidWith']; sel: Booking['paidWith']; set: (p: Booking['paidWith']) => void
  icon: typeof Video; title: string; sub: string; disabled?: boolean
}) {
  return (
    <button
      disabled={disabled} onClick={() => set(id)}
      className={clsx('flex w-full items-center gap-3 rounded-2xl p-4 text-left ring-1 transition-colors disabled:opacity-40',
        sel === id ? 'bg-sage-50 ring-2 ring-sage-500' : 'bg-surface ring-sand-200 hover:ring-sand-300')}
    >
      <Icon size={20} className="text-ink-500" />
      <span className="flex-1"><span className="block font-semibold text-ink-900">{title}</span><span className="text-xs text-ink-500">{sub}</span></span>
      <span className={clsx('h-5 w-5 rounded-full ring-2', sel === id ? 'bg-sage-500 ring-sage-500 shadow-[inset_0_0_0_3px_white]' : 'ring-sand-300')} />
    </button>
  )
}

function SummaryRow({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-500">{k}</dt>
      <dd className={clsx('text-right', strong ? 'text-lg font-semibold text-ink-900' : 'text-ink-900')}>{v}</dd>
    </div>
  )
}
