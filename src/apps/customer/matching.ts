import { activeTherapists, nextAvailable, type Slot } from '../../backend/actions'
import { fmtDayTime } from '../../backend/time'
import type { DB } from '../../backend/types'
import { CONCERNS } from '../../data/concerns'
import { getTherapist } from '../../data/therapists'
import type { Therapist } from '../../data/types'
import type { Me } from './model'

export type Fit = 'Strong fit' | 'Good fit' | 'Possible fit'
export type SwitchReason = 'style' | 'language' | 'availability' | 'price' | 'understood' | 'other'

export interface FitMatch {
  therapist: Therapist
  score: number
  fit: Fit
  reasons: string[]
  /** Concerns of the user this therapist works with. */
  covered: number
  total: number
  next: Slot | null
  accepting: boolean
}

export interface MatchOptions {
  maxPrice?: number
  /** Re-rank after "not the right fit". */
  switchFrom?: string
  switchReason?: SwitchReason
}

/**
 * Transparent matching. Every point added produces a plain-language reason, and the fit label
 * comes from absolute criteria (topic coverage, language, specialism), not from a ratio to the
 * top result, so two different therapists don't get identical-looking numbers.
 */
export function matchFor(db: DB, me: Me, opts: MatchOptions = {}): FitMatch[] {
  const excluded = new Set([...(me.excludedTherapists ?? []), ...(opts.switchFrom ? [opts.switchFrom] : [])])
  const prefLangs = me.languages.filter((l) => l !== 'English')
  const prev = opts.switchFrom ? getTherapist(opts.switchFrom) : undefined
  const family = me.entry === 'family'
  const strictAffirming = me.entry === 'pride'

  const list: FitMatch[] = []
  for (const t of activeTherapists(db)) {
    if (excluded.has(t.id)) continue
    if (family && !(t.ageGroups.includes('children') || ((me.childAge ?? 0) >= 13 && t.ageGroups.includes('teens')))) continue
    if (strictAffirming && !t.badges.includes('affirming')) continue
    if (opts.maxPrice && t.price > opts.maxPrice) continue
    if (opts.switchReason === 'price' && prev && t.price >= prev.price) continue

    const reasons: string[] = []
    let score = 0
    const total = me.concerns.length
    const overlap = me.concerns.filter((c) => t.concerns.includes(c))
    if (total) {
      score += (overlap.length / total) * 45
      if (overlap.length && overlap[0] === me.concerns[0]) score += 8
      if (overlap.length) {
        const names = overlap.slice(0, 2).map((c) => CONCERNS[c].label.toLowerCase())
        reasons.push(`Works with ${names.join(' and ')}${overlap.length > 2 ? ` +${overlap.length - 2} more` : ''} (${overlap.length} of your ${total} topics)`)
      }
    } else score += 20

    const langs = prefLangs.filter((l) => t.languages.includes(l))
    if (langs.length) {
      score += opts.switchReason === 'language' ? 28 : 14
      reasons.push(`Speaks ${langs.join(' and ')}`)
    } else if (prefLangs.length && opts.switchReason === 'language') score -= 20

    if (family) { score += 18; reasons.push(`Specialises in children${me.childAge ? ` around ${me.childAge}` : ''} and works with parents`) }
    if (me.entry === 'pride' || me.wantsAffirming) {
      if (t.badges.includes('affirming')) { score += 18; reasons.push('Verified queer-affirmative practice') } else score -= 20
    }
    if (me.entry === 'campus' && t.badges.includes('campus')) { score += 12; reasons.push('Experienced with college students') }
    if (me.entry === 'work' && t.badges.includes('workplace')) { score += 12; reasons.push('Understands workplace stress') }
    if (me.entry === 'campus' && t.price <= 1200) { score += 5; reasons.push('Within student pricing') }

    const next = nextAvailable(db, t.id)
    const hrs = next ? (new Date(next.iso).getTime() - Date.now()) / 3600000 : Infinity
    if (hrs <= 24) score += opts.switchReason === 'availability' ? 18 : 6
    else if (hrs <= 72) score += opts.switchReason === 'availability' ? 9 : 3
    else if (opts.switchReason === 'availability') score -= 10

    if (prev && opts.switchReason === 'style') {
      const shared = t.approaches.filter((a) => prev.approaches.includes(a))
      score += shared.length ? -12 : 10
      const fresh = t.approaches.find((a) => !prev.approaches.includes(a))
      if (fresh) reasons.unshift(`Uses ${fresh}, a different style from ${prev.name.split(' ')[0] === 'Dr.' ? prev.name.split(' ')[1] : prev.name.split(' ')[0]}`)
    }
    if (prev && opts.switchReason === 'price') reasons.unshift(`\u20B9${(prev.price - t.price).toLocaleString('en-IN')} less per session than before`)
    if (prev && opts.switchReason === 'availability' && next) reasons.unshift(`Free ${fmtDayTime(next.iso)}`)
    if (opts.switchReason === 'understood' && overlap.length && t.concerns.indexOf(overlap[0]) <= 1) {
      score += 8
      reasons.unshift(`${CONCERNS[overlap[0]].label} is a core focus, not a side interest`)
    }

    const av = db.availability.find((a) => a.therapistId === t.id)
    const accepting = av?.acceptingNew ?? true
    if (!accepting) score -= 15
    score += (t.rating - 4.5) * 8

    const coverage = total ? overlap.length / total : 0.5
    const specialist = family || ((me.entry === 'pride' || me.wantsAffirming) && t.badges.includes('affirming'))
      || (me.entry === 'campus' && t.badges.includes('campus')) || (me.entry === 'work' && t.badges.includes('workplace'))
    const fit: Fit = coverage >= 0.66 && (langs.length > 0 || prefLangs.length === 0 || specialist) ? 'Strong fit'
      : coverage >= 0.34 ? 'Good fit' : 'Possible fit'

    list.push({ therapist: t, score: Math.round(score), fit, reasons: Array.from(new Set(reasons)).slice(0, 3), covered: overlap.length, total, next, accepting })
  }

  return list.sort((a, b) => b.score - a.score || (a.next?.iso ?? 'z').localeCompare(b.next?.iso ?? 'z'))
}

export const SWITCH_REASONS: { id: SwitchReason; label: string; changed: (prev: string) => string }[] = [
  { id: 'style', label: 'Their style', changed: (p) => `We\u2019ve put therapists who work differently from ${p} first, and explained each one\u2019s approach.` },
  { id: 'language', label: 'Language', changed: () => 'We\u2019ve weighted language much higher, so everyone here speaks a language you chose.' },
  { id: 'availability', label: 'Availability', changed: () => 'We\u2019ve ranked by who has the earliest free slots this week.' },
  { id: 'price', label: 'Price', changed: (p) => `We\u2019re only showing therapists who cost less per session than ${p}.` },
  { id: 'understood', label: 'Didn\u2019t feel understood', changed: () => 'We\u2019ve put therapists for whom your main topic is a core focus first.' },
  { id: 'other', label: 'Something else', changed: (p) => `We\u2019ve re-run your match without ${p}, using the same preferences.` },
]
