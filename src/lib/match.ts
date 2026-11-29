import { CONCERNS } from '../data/concerns'
import { THERAPISTS } from '../data/therapists'
import type { Concern, EntryPoint, Language, Therapist } from '../data/types'

export interface MatchInput {
  entry: EntryPoint
  concerns: Concern[]
  languages: Language[]
  wantsAffirming: boolean
  maxPrice?: number
}

export interface Match {
  therapist: Therapist
  score: number
  reasons: string[]
}

/** Transparent scoring: every point added produces a human-readable reason. */
export function matchTherapists(input: MatchInput): Match[] {
  return THERAPISTS.map((t) => {
    let score = 0
    const reasons: string[] = []

    const overlap = input.concerns.filter((c) => t.concerns.includes(c))
    if (overlap.length) {
      score += overlap.length * 20
      reasons.push(`Works with ${overlap.map((c) => CONCERNS[c].label.toLowerCase()).join(', ')}`)
    }

    const langs = input.languages.filter((l) => l !== 'English' && t.languages.includes(l))
    if (langs.length) {
      score += 15
      reasons.push(`Speaks ${langs.join(', ')}`)
    }

    if (input.entry === 'family') {
      if (t.ageGroups.includes('children')) {
        score += 35
        reasons.push('Specialises in children and works with parents')
      } else score -= 40
    }
    if (input.entry === 'campus' && t.badges.includes('campus')) {
      score += 20
      reasons.push('Experienced with college students')
    }
    if (input.entry === 'work' && t.badges.includes('workplace')) {
      score += 20
      reasons.push('Understands workplace stress')
    }
    if (input.wantsAffirming || input.entry === 'pride') {
      if (t.badges.includes('affirming')) {
        score += 30
        reasons.push('Verified queer-affirmative practice')
      } else score -= 25
    }
    if (input.maxPrice && t.price > input.maxPrice) score -= 30
    if (input.entry === 'campus' && t.price <= 1200) {
      score += 10
      reasons.push('Within student pricing')
    }
    if (t.nextSlot.startsWith('Today')) {
      score += 6
      reasons.push('Available today')
    }
    score += t.rating * 2

    return { therapist: t, score, reasons: reasons.slice(0, 3) }
  }).sort((a, b) => b.score - a.score)
}

export function matchPercent(score: number, top: number) {
  if (top <= 0) return 70
  return Math.max(55, Math.min(98, Math.round((score / top) * 96)))
}
