import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { BadgeCheck, Briefcase, Clock, GraduationCap, Languages, MapPin, MessageCircle, Phone, Play, Quote, Shuffle, Star, UserRound } from 'lucide-react'
import { nextAvailable, slotsFor } from '../../backend/actions'
import { addDays, fmtDayTime, fmtTime, fmtDay } from '../../backend/time'
import { Avatar, Button, Card, TherapistBadge, rupees } from '../../components/ui'
import { CONCERNS } from '../../data/concerns'
import { REVIEWS, getTherapist } from '../../data/therapists'
import { tint } from '../../theme/tone'
import { IntroVideoDialog } from './booking-ui'
import { BackLink } from './Layout'
import { matchFor } from './matching'
import { FitLabel } from './Matches'
import { firstName, hasSessionWith, introBooking } from './model'
import { EmptyState } from './parts'
import { useStore } from './store'

export function TherapistProfile() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const { db, me } = useStore()
  const [video, setVideo] = useState(false)
  const t = getTherapist(id)
  const status = db.therapistStatus[id] ?? 'active'
  const next = t ? nextAvailable(db, t.id) : null
  const quick = useMemo(() => {
    if (!t) return []
    const out = []
    for (let i = 0; i < 14 && out.length < 4; i++) out.push(...slotsFor(db, t.id, addDays(new Date(), i)).filter((s) => s.available))
    return out.slice(0, 4)
  }, [db, t])
  const fit = useMemo(() => (t ? matchFor(db, me).find((m) => m.therapist.id === t.id) : undefined), [db, me, t])

  if (!t) {
    return <EmptyState icon={UserRound} title="Therapist not found" body="This profile may have moved." action={<Link to="/app/matches"><Button>Back to matches</Button></Link>} />
  }
  const reviews = REVIEWS.filter((r) => r.therapistId === t.id)
  const intro = introBooking(db, t.id)
  const existing = hasSessionWith(db, t.id)
  const accepting = db.availability.find((a) => a.therapistId === t.id)?.acceptingNew ?? true
  const bookable = status === 'active' && !!next && (accepting || existing)
  const introLabel = intro ? `Intro ${intro.status === 'completed' ? 'done' : `booked \u00B7 ${fmtDay(intro.start)}`}` : 'Book free intro call'

  return (
    <div className="pb-32 lg:pb-0">
      <BackLink />

      {status !== 'active' && (
        <div className="mb-5 rounded-2xl bg-clay-50 p-4 text-sm text-ink-700 ring-1 ring-clay-100">
          <b className="text-ink-900">{firstName(t.name)} isn&rsquo;t taking bookings right now.</b> Your existing messages are safe. <Link to="/app/matches" className="font-semibold text-sage-700 underline">See other therapists</Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <Card className="overflow-hidden">
            <div className="h-24 sm:h-32" style={{ background: `linear-gradient(120deg, ${tint(t.hue, 40, 88)}, ${tint(t.hue + 40, 35, 80)})` }} />
            <div className="px-5 pb-5 sm:px-6">
              <div className="-mt-10 flex items-end justify-between">
                <Avatar name={t.name} hue={t.hue} size={84} className="ring-4 ring-surface" />
                <button onClick={() => setVideo(true)} className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-ink-700">
                  <Play size={13} className="fill-white" /> 60s intro
                </button>
              </div>
              <h1 className="mt-3 font-serif text-3xl text-ink-900">{t.name}</h1>
              <p className="text-ink-500">{t.title} &middot; {t.pronouns}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {fit && <FitLabel fit={fit.fit} />}
                {t.badges.map((b) => <TherapistBadge key={b} kind={b} />)}
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <Stat label="Experience" value={`${t.yearsExp} yrs`} />
                <Stat label={`${t.reviews} reviews`} value={<span className="inline-flex items-center gap-1"><Star size={14} className="fill-family text-family" />{t.rating}</span>} />
                <Stat label="Sessions" value={`${(t.reviews * 6).toLocaleString('en-IN')}+`} />
              </div>
            </div>
          </Card>

          {fit && fit.reasons.length > 0 && (
            <Card className="p-5 sm:p-6">
              <p className="text-sm font-semibold text-sage-700">Why {firstName(t.name)} could suit you</p>
              <ul className="mt-2 space-y-1.5">{fit.reasons.map((r) => <li key={r} className="flex gap-2 text-ink-700"><BadgeCheck size={17} className="mt-0.5 shrink-0 text-sage-500" />{r}</li>)}</ul>
            </Card>
          )}

          <Card className="p-5 sm:p-6">
            <Quote className="text-sage-200" aria-hidden />
            <p className="mt-1 font-serif text-xl leading-snug text-ink-900">{t.inTheirWords}</p>
            <p className="mt-4 leading-relaxed text-ink-700">{t.bio}</p>
          </Card>

          <Card className="space-y-4 p-5 sm:p-6">
            <Row icon={Briefcase} label="Works with">{t.concerns.map((c) => CONCERNS[c].label).join(', ')}</Row>
            <Row icon={Languages} label="Languages">{t.languages.join(', ')}</Row>
            <Row icon={GraduationCap} label="Approach">{t.approaches.join(', ')}</Row>
            <Row icon={MapPin} label="Based in">{t.city} &middot; sessions online</Row>
          </Card>

          <Card className="p-5 sm:p-6">
            <p className="mb-3 flex items-center gap-2 font-semibold text-ink-900"><BadgeCheck size={18} className="text-sage-500" /> Credentials checked by our clinical team</p>
            <ul className="space-y-2 text-sm text-ink-700">
              <li>{t.qualification}</li>
              <li>{t.registration}</li>
              <li>Background check and supervised trial sessions completed</li>
            </ul>
          </Card>

          {reviews.length > 0 && (
            <div>
              <h2 className="mb-3 text-lg font-semibold">What clients say</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {reviews.map((r) => (
                  <Card key={r.text} className="p-4">
                    <div className="flex gap-0.5" aria-label={`${r.rating} stars`}>{Array.from({ length: r.rating }).map((_, i) => <Star key={i} size={13} className="fill-family text-family" />)}</div>
                    <p className="mt-2 text-sm text-ink-700">&ldquo;{r.text}&rdquo;</p>
                    <p className="mt-2 text-xs text-ink-500">{r.author} &middot; {r.when}</p>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {existing && (
            <button onClick={() => nav(`/app/switch/${t.id}`)} className="flex w-full items-center gap-3 rounded-2xl p-4 text-left ring-1 ring-sand-200 hover:bg-sand-50">
              <Shuffle size={18} className="text-ink-500" />
              <span className="flex-1"><span className="block font-semibold text-ink-900">Not the right fit?</span><span className="text-sm text-ink-500">Switching is normal. We&rsquo;ll rematch you and your next first session is free.</span></span>
            </button>
          )}
        </div>

        {/* Booking panel: sticky sidebar on desktop */}
        <div className="hidden lg:block">
          <Card className="sticky top-24 p-6">
            <p className="text-sm text-ink-500">50-minute session</p>
            <p className="font-serif text-3xl text-ink-900">{rupees(t.price)}</p>
            <p className="mt-5 flex items-center gap-1.5 text-sm text-ink-500"><Clock size={14} /> Next available</p>
            {quick.length ? (
              <div className="mt-2 grid grid-cols-2 gap-2">
                {quick.map((s) => (
                  <button key={s.iso} disabled={!bookable} onClick={() => nav(`/app/book/${t.id}?slot=${encodeURIComponent(s.iso)}`)} className="rounded-xl bg-sand-50 px-2 py-2 text-left text-sm ring-1 ring-sand-200 hover:ring-sage-500 disabled:opacity-50">
                    <span className="block text-xs text-ink-500">{fmtDay(s.iso)}</span>
                    <span className="font-semibold text-ink-900">{fmtTime(s.iso)}</span>
                  </button>
                ))}
              </div>
            ) : <p className="mt-1 font-semibold text-ink-900">Fully booked for 2 weeks</p>}
            <Button block size="lg" className="mt-5" disabled={!bookable} onClick={() => nav(`/app/book/${t.id}`)}>Book a session</Button>
            <Button block variant="secondary" className="mt-2" disabled={!!intro || !bookable} onClick={() => nav(`/app/book/${t.id}?kind=intro`)}>
              <Phone size={16} /> {introLabel}
            </Button>
            {existing && (
              <Link to={`/app/messages/${t.id}`} className="mt-2 block"><Button block variant="ghost"><MessageCircle size={16} /> Message {firstName(t.name)}</Button></Link>
            )}
            <p className="mt-3 text-center text-xs text-ink-500">{!accepting && !existing ? 'Not taking new clients right now' : 'Free rescheduling up to 12 hours before'}</p>
          </Card>
        </div>
      </div>

      <motion.div
        initial={{ y: 80 }} animate={{ y: 0 }} transition={{ delay: 0.2, type: 'spring', damping: 24 }}
        className="fixed inset-x-0 bottom-[61px] z-20 border-t border-sand-200 bg-surface/95 px-4 py-3 backdrop-blur lg:hidden"
      >
        <div className="mx-auto max-w-md">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink-900">{rupees(t.price)} <span className="text-sm font-normal text-ink-500">/ 50 min</span></p>
              <p className="truncate text-xs text-ink-500">{next ? `Next: ${fmtDayTime(next.iso)}` : 'Fully booked for 2 weeks'}</p>
            </div>
            <Button size="sm" variant="secondary" className="h-10" disabled={!!intro || !bookable} onClick={() => nav(`/app/book/${t.id}?kind=intro`)}>
              <Phone size={14} /> {intro ? 'Intro used' : 'Free intro'}
            </Button>
            <Button size="sm" className="h-10" disabled={!bookable} onClick={() => nav(`/app/book/${t.id}`)}>Book</Button>
          </div>
        </div>
      </motion.div>

      <IntroVideoDialog t={t} open={video} onClose={() => setVideo(false)} onBookIntro={!intro && bookable ? () => { setVideo(false); nav(`/app/book/${t.id}?kind=intro`) } : undefined} />
    </div>
  )
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-sand-50 py-2.5">
      <p className="font-semibold text-ink-900">{value}</p>
      <p className="text-[11px] text-ink-500">{label}</p>
    </div>
  )
}

function Row({ icon: Icon, label, children }: { icon: typeof Briefcase; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon size={18} className="mt-0.5 shrink-0 text-ink-300" aria-hidden />
      <div><p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{label}</p><p className="text-ink-900">{children}</p></div>
    </div>
  )
}
