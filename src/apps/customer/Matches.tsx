import clsx from 'clsx'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { Check, Clock, Languages, SlidersHorizontal, Sparkles, Star } from 'lucide-react'
import { Avatar, Card, Chip, TherapistBadge, VerifiedTick, rupees } from '../../components/ui'
import type { Language } from '../../data/types'
import { matchPercent, matchTherapists } from '../../lib/match'
import { useStore } from './store'

type Sort = 'match' | 'price' | 'soonest'

export function Matches() {
  const { profile } = useStore()
  const [params] = useSearchParams()
  const fresh = params.get('fresh') === '1'
  const [sort, setSort] = useState<Sort>('match')
  const [budget, setBudget] = useState<number | null>(profile.entry === 'campus' ? 1500 : null)
  const [langOnly, setLangOnly] = useState(false)

  const matches = useMemo(() => {
    let list = matchTherapists({
      entry: profile.entry, concerns: profile.concerns, languages: profile.languages,
      wantsAffirming: profile.wantsAffirming, maxPrice: budget ?? undefined,
    })
    if (budget) list = list.filter((m) => m.therapist.price <= budget)
    if (langOnly) {
      const pref: Language[] = profile.languages.filter((l) => l !== 'English')
      if (pref.length) list = list.filter((m) => m.therapist.languages.some((l) => pref.includes(l)))
    }
    if (sort === 'price') list = [...list].sort((a, b) => a.therapist.price - b.therapist.price)
    if (sort === 'soonest') list = [...list].sort((a, b) => Number(b.therapist.nextSlot.startsWith('Today')) - Number(a.therapist.nextSlot.startsWith('Today')))
    return list
  }, [profile, sort, budget, langOnly])

  const top = matches[0]?.score ?? 1
  const best = matches.slice(0, 3)
  const rest = matches.slice(3)

  return (
    <div>
      <div className="flex flex-col gap-1">
        {fresh && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="inline-flex items-center gap-1.5 text-sm font-semibold text-sage-600">
            <Sparkles size={15} /> Matched just now
          </motion.p>
        )}
        <h1 className="font-serif text-3xl text-ink-900">
          {profile.entry === 'family' ? `Therapists for ${profile.childName || 'your child'}` : 'Your matches'}
        </h1>
        <p className="text-ink-500">Ranked by fit. Every suggestion tells you why it was chosen.</p>
      </div>

      {/* Filters */}
      <div className="scrollbar-none -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <span className="flex items-center gap-1 pr-1 text-sm text-ink-500"><SlidersHorizontal size={16} /></span>
        {(['match', 'price', 'soonest'] as Sort[]).map((s) => (
          <Chip key={s} selected={sort === s} onClick={() => setSort(s)} className="shrink-0">
            {{ match: 'Best fit', price: 'Lowest price', soonest: 'Soonest' }[s]}
          </Chip>
        ))}
        <Chip selected={budget === 1500} onClick={() => setBudget(budget === 1500 ? null : 1500)} className="shrink-0">Under {rupees(1500)}</Chip>
        <Chip selected={langOnly} onClick={() => setLangOnly(!langOnly)} className="shrink-0"><Languages size={14} /> My language</Chip>
      </div>

      <h2 className="mb-3 mt-7 text-sm font-semibold uppercase tracking-wide text-ink-500">Top matches</h2>
      <div className="grid gap-4 lg:grid-cols-3">
        {best.map((m, i) => (
          <motion.div key={m.therapist.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
            <MatchCard m={m} pct={matchPercent(m.score, top)} featured={i === 0 && sort === 'match'} />
          </motion.div>
        ))}
      </div>

      {rest.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-sm font-semibold uppercase tracking-wide text-ink-500">More therapists</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {rest.map((m) => <CompactRow key={m.therapist.id} m={m} />)}
          </div>
        </>
      )}
      {matches.length === 0 && (
        <Card className="mt-6 p-6 text-center text-ink-500">No one matches these filters. Try removing one.</Card>
      )}
    </div>
  )
}

function MatchCard({ m, pct, featured }: { m: ReturnType<typeof matchTherapists>[number]; pct: number; featured?: boolean }) {
  const t = m.therapist
  return (
    <Link to={`/app/therapist/${t.id}`} className="block h-full">
      <Card className={clsx('flex h-full flex-col p-5 transition-shadow hover:shadow-lift', featured && 'ring-2 ring-sage-500')}>
        <div className="flex items-start gap-3">
          <Avatar name={t.name} hue={t.hue} size={56} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-ink-900">{t.name}</p>
            <p className="text-sm text-ink-500">{t.title}</p>
            <div className="mt-1 flex items-center gap-2"><VerifiedTick /><span className="text-xs text-ink-300">{t.pronouns}</span></div>
          </div>
          <div className="text-right">
            <p className="font-serif text-2xl text-sage-700">{pct}%</p>
            <p className="text-[11px] text-ink-300">fit</p>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-sage-50 p-3">
          <p className="mb-1.5 text-xs font-semibold text-sage-700">Why we suggested {t.name.split(' ')[t.name.startsWith('Dr.') ? 1 : 0]}</p>
          <ul className="space-y-1">
            {m.reasons.map((r) => (
              <li key={r} className="flex gap-1.5 text-sm text-ink-700"><Check size={15} className="mt-0.5 shrink-0 text-sage-500" />{r}</li>
            ))}
          </ul>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">{t.badges.map((b) => <TherapistBadge key={b} kind={b} />)}</div>

        <div className="mt-auto flex items-center justify-between pt-4 text-sm">
          <span className="flex items-center gap-1 text-ink-700"><Star size={14} className="fill-family text-family" /> {t.rating} <span className="text-ink-300">({t.reviews})</span></span>
          <span className="flex items-center gap-1 text-ink-500"><Clock size={14} /> {t.nextSlot}</span>
          <span className="font-semibold text-ink-900">{rupees(t.price)}</span>
        </div>
      </Card>
    </Link>
  )
}

function CompactRow({ m }: { m: ReturnType<typeof matchTherapists>[number] }) {
  const t = m.therapist
  return (
    <Link to={`/app/therapist/${t.id}`}>
      <Card className="flex items-center gap-3 p-4 transition-shadow hover:shadow-lift">
        <Avatar name={t.name} hue={t.hue} size={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink-900">{t.name}</p>
          <p className="truncate text-sm text-ink-500">{t.title} · {t.languages.join(', ')}</p>
        </div>
        <span className="text-sm font-semibold text-ink-900">{rupees(t.price)}</span>
      </Card>
    </Link>
  )
}
