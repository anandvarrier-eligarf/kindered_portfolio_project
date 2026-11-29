import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, BadgeCheck, Briefcase, GraduationCap, Languages, MapPin, Play, Quote, Star } from 'lucide-react'
import { Avatar, Button, Card, TherapistBadge, rupees } from '../../components/ui'
import { CONCERNS } from '../../data/concerns'
import { REVIEWS, getTherapist } from '../../data/therapists'

export function TherapistProfile() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const t = getTherapist(id)
  if (!t) return <p>Therapist not found. <Link to="/app/matches" className="underline">Back to matches</Link></p>
  const reviews = REVIEWS.filter((r) => r.therapistId === t.id)

  return (
    <div className="pb-20 lg:pb-0">
      <button onClick={() => nav(-1)} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900">
        <ArrowLeft size={16} /> Back
      </button>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <Card className="overflow-hidden">
            <div className="h-24 sm:h-32" style={{ background: `linear-gradient(120deg, hsl(${t.hue} 40% 88%), hsl(${t.hue + 40} 35% 80%))` }} />
            <div className="px-5 pb-5 sm:px-6">
              <div className="-mt-10 flex items-end justify-between">
                <Avatar name={t.name} hue={t.hue} size={84} className="ring-4 ring-surface" />
                <button className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3.5 py-2 text-xs font-semibold text-white">
                  <Play size={13} className="fill-white" /> 60s intro
                </button>
              </div>
              <h1 className="mt-3 font-serif text-3xl text-ink-900">{t.name}</h1>
              <p className="text-ink-500">{t.title} · {t.pronouns}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">{t.badges.map((b) => <TherapistBadge key={b} kind={b} />)}</div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <Stat label="Experience" value={`${t.yearsExp} yrs`} />
                <Stat label="Rating" value={<span className="inline-flex items-center gap-1"><Star size={14} className="fill-family text-family" />{t.rating}</span>} />
                <Stat label="Sessions" value={`${t.reviews * 6}+`} />
              </div>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <Quote className="text-sage-200" />
            <p className="mt-1 font-serif text-xl leading-snug text-ink-900">{t.inTheirWords}</p>
            <p className="mt-4 leading-relaxed text-ink-700">{t.bio}</p>
          </Card>

          <Card className="space-y-4 p-5 sm:p-6">
            <Row icon={Briefcase} label="Works with">{t.concerns.map((c) => CONCERNS[c].label).join(', ')}</Row>
            <Row icon={Languages} label="Languages">{t.languages.join(', ')}</Row>
            <Row icon={GraduationCap} label="Approach">{t.approaches.join(', ')}</Row>
            <Row icon={MapPin} label="Based in">{t.city} · sessions online</Row>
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
                    <div className="flex gap-0.5">{Array.from({ length: r.rating }).map((_, i) => <Star key={i} size={13} className="fill-family text-family" />)}</div>
                    <p className="mt-2 text-sm text-ink-700">&ldquo;{r.text}&rdquo;</p>
                    <p className="mt-2 text-xs text-ink-300">{r.author} · {r.when}</p>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Booking panel: sticky sidebar on desktop, sticky bar on mobile */}
        <div className="hidden lg:block">
          <Card className="sticky top-10 p-6">
            <p className="text-sm text-ink-500">50-minute session</p>
            <p className="font-serif text-3xl text-ink-900">{rupees(t.price)}</p>
            <p className="mt-4 text-sm text-ink-500">Next available</p>
            <p className="font-semibold text-ink-900">{t.nextSlot}</p>
            <Button block size="lg" className="mt-6" onClick={() => nav(`/app/book/${t.id}`)}>Book a session</Button>
            <p className="mt-3 text-center text-xs text-ink-500">Free rescheduling up to 12 hours before</p>
          </Card>
        </div>
      </div>

      <motion.div
        initial={{ y: 80 }} animate={{ y: 0 }} transition={{ delay: 0.2, type: 'spring', damping: 24 }}
        className="fixed inset-x-0 bottom-[60px] z-20 border-t border-sand-200 bg-surface/95 px-4 py-3 backdrop-blur lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center gap-4">
          <div className="flex-1">
            <p className="font-semibold text-ink-900">{rupees(t.price)} <span className="text-sm font-normal text-ink-500">/ 50 min</span></p>
            <p className="text-xs text-ink-500">Next: {t.nextSlot}</p>
          </div>
          <Button onClick={() => nav(`/app/book/${t.id}`)}>Book</Button>
        </div>
      </motion.div>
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
      <Icon size={18} className="mt-0.5 shrink-0 text-ink-300" />
      <div><p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{label}</p><p className="text-ink-900">{children}</p></div>
    </div>
  )
}
