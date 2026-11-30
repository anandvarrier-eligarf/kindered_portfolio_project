import clsx from 'clsx'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Clock, Gift, Info, Languages, Phone, NotebookPen, SlidersHorizontal, Sparkles, Star, X } from 'lucide-react'
import { fmtDayTime } from '../../backend/time'
import { Skeleton } from '../../components/Skeleton'
import { Avatar, Button, Card, Chip, TherapistBadge, VerifiedTick, rupees } from '../../components/ui'
import { CONCERNS } from '../../data/concerns'
import type { Language } from '../../data/types'
import { matchFor, type FitMatch } from './matching'
import { introBooking } from './model'
import { Glow, MarginNote } from '../../theme/touches'
import { EmptyState } from './parts'
import { useStore } from './store'

type Sort = 'match' | 'price' | 'soonest'

export function Matches() {
  const { me, db } = useStore()
  const [params, setParams] = useSearchParams()
  const fresh = params.get('fresh') === '1'
  const [loading, setLoading] = useState(fresh)
  const [sort, setSort] = useState<Sort>('match')
  const [budget, setBudget] = useState<number | null>(me.entry === 'campus' ? 1500 : null)
  const [langOnly, setLangOnly] = useState(false)

  useEffect(() => {
    if (!fresh) return
    const t = setTimeout(() => setLoading(false), 800)
    return () => clearTimeout(t)
  }, [fresh])

  const matches = useMemo(() => {
    let list = matchFor(db, me, { maxPrice: budget ?? undefined })
    if (langOnly) {
      const pref: Language[] = me.languages.filter((l) => l !== 'English')
      if (pref.length) list = list.filter((m) => m.therapist.languages.some((l) => pref.includes(l)))
    }
    if (sort === 'price') list = [...list].sort((a, b) => a.therapist.price - b.therapist.price)
    if (sort === 'soonest') list = [...list].sort((a, b) => (a.next?.iso ?? 'z').localeCompare(b.next?.iso ?? 'z'))
    return list
  }, [db, me, sort, budget, langOnly])

  const best = matches.slice(0, 3)
  const rest = matches.slice(3)
  const hasLang = me.languages.some((l) => l !== 'English')

  if (me.concerns.length === 0) {
    return (
      <EmptyState
        icon={NotebookPen} title="Tell us a little first"
        body="Pick a few topics or write a line about what's going on, and we'll suggest therapists who fit."
        action={<Link to="/app/intake"><Button>Start</Button></Link>}
      />
    )
  }

  return (
    <div>
      <div className="flex flex-col gap-1">
        {fresh && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="inline-flex items-center gap-1.5 text-sm font-semibold text-sage-600">
            <Sparkles size={15} /> {loading ? 'Matching you now\u2026' : 'Matched just now'}
          </motion.p>
        )}
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h1 className="font-serif text-3xl text-ink-900">
            {me.entry === 'family' ? `Therapists for ${me.childName || 'your child'}` : 'Your matches'}
          </h1>
          <HowMatching />
        </div>
        <p className="text-ink-500">
          Based on {me.concerns.slice(0, 3).map((c) => CONCERNS[c].label.toLowerCase()).join(', ')}{hasLang ? ` and ${me.languages.filter((l) => l !== 'English').join(', ')}` : ''}.{' '}
          <Link to="/app/profile/edit" className="font-semibold text-sage-700 underline decoration-sage-200 underline-offset-2">Change</Link>
        </p>
      </div>

      {me.switchCredit && (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-sage-50 p-4 ring-1 ring-sage-100">
          <Gift size={20} className="shrink-0 text-sage-700" />
          <p className="text-sm text-ink-700"><b className="text-ink-900">Your next first session is free.</b> We&rsquo;ve left out the therapist you switched from.</p>
        </div>
      )}

      <div className="scrollbar-none -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <span className="flex shrink-0 items-center gap-1 pr-1 text-sm text-ink-500"><SlidersHorizontal size={16} aria-hidden /> <span className="sr-only">Sort and filter</span></span>
        {(['match', 'soonest', 'price'] as Sort[]).map((s) => (
          <Chip key={s} selected={sort === s} onClick={() => setSort(s)} className="shrink-0">
            {{ match: 'Best fit', price: 'Lowest price', soonest: 'Soonest' }[s]}
          </Chip>
        ))}
        <Chip selected={budget === 1500} onClick={() => setBudget(budget === 1500 ? null : 1500)} className="shrink-0">Under {rupees(1500)}</Chip>
        {hasLang && <Chip selected={langOnly} onClick={() => setLangOnly(!langOnly)} className="shrink-0"><Languages size={14} /> Speaks my language</Chip>}
      </div>

      {loading ? (
        <div className="mt-7 grid gap-4 lg:grid-cols-3" aria-busy="true" aria-label="Loading matches">
          {[0, 1, 2].map((i) => (
            <Card key={i} className="p-5">
              <div className="flex gap-3"><Skeleton className="h-14 w-14 rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/2" /></div></div>
              <Skeleton className="mt-5 h-24 w-full" />
              <Skeleton className="mt-4 h-3 w-2/3" />
              <Skeleton className="mt-5 h-10 w-full rounded-full" />
            </Card>
          ))}
        </div>
      ) : (
        <>
          <h2 className="mb-3 mt-7 text-sm font-semibold uppercase tracking-wide text-ink-500">{sort === 'match' ? 'Top matches' : 'Top results'}</h2>
          {matches.length === 0 ? (
            <EmptyState
              icon={SlidersHorizontal} tone="sand" title="No one matches these filters"
              body="Try removing a filter. Everyone on the platform is verified, so widening the search is safe."
              action={<Button variant="secondary" onClick={() => { setBudget(null); setLangOnly(false); setParams({}) }}>Clear filters</Button>}
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-3">
              {best.map((m, i) => (
                <motion.div key={m.therapist.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
                  {i === 0 && sort === 'match'
                    ? <Glow className="h-full"><MatchCard m={m} featured /></Glow>
                    : <MatchCard m={m} featured={false} />}
                </motion.div>
              ))}
            </div>
          )}

          {rest.length > 0 && (
            <>
              <h2 className="mb-3 mt-10 text-sm font-semibold uppercase tracking-wide text-ink-500">More therapists</h2>
              <div className="grid gap-3 md:grid-cols-2">
                {rest.map((m) => <CompactRow key={m.therapist.id} m={m} />)}
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}

const FIT_STYLE = {
  'Strong fit': { dots: 3, cls: 'bg-sage-700 text-white' },
  'Good fit': { dots: 2, cls: 'bg-sage-50 text-sage-700 ring-1 ring-sage-200' },
  'Possible fit': { dots: 1, cls: 'bg-sand-100 text-ink-700' },
} as const

export function FitLabel({ fit }: { fit: FitMatch['fit'] }) {
  const s = FIT_STYLE[fit]
  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', s.cls)}>
      <span className="flex gap-0.5" aria-hidden>{[1, 2, 3].map((i) => <span key={i} className={clsx('h-1.5 w-1.5 rounded-full', i <= s.dots ? 'bg-current' : 'bg-current opacity-25')} />)}</span>
      {fit}
    </span>
  )
}

export function MatchCard({ m, featured, note }: { m: FitMatch; featured?: boolean; note?: ReactNode }) {
  const { db } = useStore()
  const nav = useNavigate()
  const t = m.therapist
  const intro = introBooking(db, t.id)
  const first = t.name.split(' ')[t.name.startsWith('Dr.') ? 1 : 0]
  return (
    <Card className={clsx('flex h-full flex-col p-5 transition-shadow hover:shadow-lift', featured && 'ring-2 ring-sage-500')}>
      <Link to={`/app/therapist/${t.id}`} className="flex items-start gap-3 rounded-xl">
        <Avatar name={t.name} hue={t.hue} size={56} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink-900">{t.name}</p>
          <p className="truncate text-sm text-ink-500">{t.title}</p>
          <div className="mt-1 flex items-center gap-2"><VerifiedTick /><span className="text-xs text-ink-500">{t.pronouns}</span></div>
        </div>
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <FitLabel fit={m.fit} />
        {t.badges.slice(0, 1).map((b) => <TherapistBadge key={b} kind={b} />)}
      </div>
      {note}

      {featured && <MarginNote className="-mb-1 mt-3 pl-1" arrow="down-left">why {first}, in plain words</MarginNote>}
      <div className="k-why mt-3 rounded-xl bg-sage-50 p-3">
        <p className="mb-1.5 text-xs font-semibold text-sage-700">Why we suggested {first}</p>
        <ul className="space-y-1">
          {m.reasons.map((r) => (
            <li key={r} className="flex gap-1.5 text-sm text-ink-700"><Check size={15} className="mt-0.5 shrink-0 text-sage-500" />{r}</li>
          ))}
        </ul>
      </div>

      <div className="mt-auto pt-4">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="flex items-center gap-1 text-ink-700"><Star size={14} className="fill-family text-family" /> {t.rating} <span className="text-ink-500">({t.reviews})</span></span>
          <span className="font-semibold text-ink-900">{rupees(t.price)}<span className="font-normal text-ink-500"> / session</span></span>
        </div>
        <p className="mt-1.5 flex items-center gap-1 text-sm text-ink-500">
          <Clock size={14} /> {m.next ? <>Next free: <b className="font-semibold text-ink-900">{fmtDayTime(m.next.iso)}</b></> : 'No open times in the next 2 weeks'}
        </p>
        {!m.accepting && <p className="mt-1 text-xs font-semibold text-clay-700">Waitlist only for new clients</p>}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button size="sm" variant="secondary" className="h-10" disabled={!!intro || !m.next} onClick={() => nav(`/app/book/${t.id}?kind=intro`)}>
            <Phone size={14} /> {intro ? (intro.status === 'completed' ? 'Intro done' : 'Intro booked') : 'Free intro'}
          </Button>
          <Button size="sm" className="h-10" disabled={!m.next} onClick={() => nav(`/app/book/${t.id}`)}>Book</Button>
        </div>
      </div>
    </Card>
  )
}

function CompactRow({ m }: { m: FitMatch }) {
  const t = m.therapist
  return (
    <Link to={`/app/therapist/${t.id}`}>
      <Card className="flex items-center gap-3 p-4 transition-shadow hover:shadow-lift">
        <Avatar name={t.name} hue={t.hue} size={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink-900">{t.name}</p>
          <p className="truncate text-sm text-ink-500">{m.fit} &middot; {m.next ? `Next ${fmtDayTime(m.next.iso)}` : 'Fully booked'}</p>
        </div>
        <span className="text-sm font-semibold text-ink-900">{rupees(t.price)}</span>
      </Card>
    </Link>
  )
}

/** Small popover explaining the matching logic in plain language. */
function HowMatching() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown) }
  }, [open])
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-sage-700 hover:bg-sage-50">
        <Info size={15} /> How matching works
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog" aria-label="How matching works"
            initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.16 }}
            className="absolute right-0 top-10 z-30 w-[min(22rem,calc(100vw-2rem))] rounded-2xl bg-surface p-5 text-sm text-ink-700 shadow-lift ring-1 ring-sand-200"
          >
            <div className="flex items-start justify-between">
              <p className="font-semibold text-ink-900">How matching works</p>
              <button onClick={() => setOpen(false)} aria-label="Close" className="-mr-2 -mt-1 rounded-full p-1.5 text-ink-500 hover:bg-sand-100"><X size={15} /></button>
            </div>
            <ol className="mt-3 space-y-2.5">
              <li><b className="text-ink-900">Topics.</b> How many of your topics the therapist works with, and whether your main one is among them.</li>
              <li><b className="text-ink-900">Language.</b> Whether they speak a language you picked besides English.</li>
              <li><b className="text-ink-900">Specialism.</b> Child, student, workplace or verified queer-affirmative experience, where relevant.</li>
              <li><b className="text-ink-900">Availability.</b> Real open slots in the next two weeks.</li>
            </ol>
            <p className="mt-3 rounded-xl bg-sand-50 p-3 text-xs text-ink-500">
              <b className="text-ink-700">Strong fit</b> covers most of your topics plus language or specialism. <b className="text-ink-700">Good fit</b> covers at least a third. Nobody pays to rank higher, and you can change your topics any time.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
