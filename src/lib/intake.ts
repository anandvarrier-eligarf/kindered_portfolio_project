import { CONCERNS, CRISIS_TERMS, LANGUAGES } from '../data/concerns'
import type { Concern, Language } from '../data/types'

export interface IntakeResult {
  concerns: Concern[]
  languages: Language[]
  wantsAffirming: boolean
  crisis: boolean
  summary: string
}

/**
 * Prototype stand-in for an LLM intake assistant.
 * Rule-based so it is predictable in demos; the UI treats it as AI output (editable, explained).
 */
export function analyseIntake(text: string): IntakeResult {
  const t = ` ${text.toLowerCase()} `
  const crisis = CRISIS_TERMS.some((k) => t.includes(k))

  const concerns = (Object.keys(CONCERNS) as Concern[])
    .map((c) => ({ c, hits: CONCERNS[c].keywords.filter((k) => t.includes(k)).length }))
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 4)
    .map((x) => x.c)

  const languages = LANGUAGES.filter((l) => t.includes(l.toLowerCase()))
  const wantsAffirming = concerns.includes('identity') || /queer|lgbt|affirm/.test(t)

  const summary = concerns.length
    ? `It sounds like you\u2019re dealing with ${listify(concerns.map((c) => CONCERNS[c].label.toLowerCase()))}.`
    : 'Thanks for sharing. Pick a few topics below so we can find the right person.'

  return { concerns, languages, wantsAffirming, crisis, summary }
}

function listify(items: string[]) {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}
