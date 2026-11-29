/**
 * Co-pilot (demo). A deterministic simulation of an AI note assistant: no model is called.
 * Text is assembled from templates using the client's concerns, homework, scores and risk level,
 * so the demo is believable and repeatable. Real clinical use would need a reviewed model.
 */
import { CRISIS_TERMS, CONCERNS } from '../../data/concerns'
import type { Concern } from '../../data/types'
import type { Assessment, Booking, Client, Homework } from '../../backend/types'
import { fmtDay } from '../../backend/time'

export interface Line { who: 'therapist' | 'client'; text: string }

interface ConcernScript { client: string; therapist: string; reply: string; s: string; o: string; a: string; p: string; summary: string }

const SCRIPTS: Record<Concern, ConcernScript> = {
  anxiety: {
    client: 'The worrying has been loud this week. I keep running through everything that could go wrong before it happens.',
    therapist: 'When the worry gets loud, what do you notice in your body first?',
    reply: 'My chest gets tight and I start checking my phone again and again.',
    s: 'describes frequent anticipatory worry with chest tightness and reassurance-checking on the phone',
    o: 'mildly restless early in session, settled after grounding',
    a: 'anxiety maintained by checking behaviours and catastrophic predictions',
    p: 'practise delaying phone-checking by 10 minutes when worry spikes',
    summary: 'how worry shows up in your body and the urge to keep checking your phone',
  },
  stress: {
    client: 'There is just too much on my plate. I feel like I am always behind.',
    therapist: 'If we listed everything, which two things are actually yours to carry this week?',
    reply: 'Probably the project and my mum\u2019s appointment. The rest I could push.',
    s: 'reports feeling overwhelmed and behind; was able to identify two priorities when prompted',
    o: 'speech slightly pressured at start; calmer once tasks were prioritised',
    a: 'stress linked to over-commitment and difficulty saying no',
    p: 'try a two-priority list each morning and note one thing to drop',
    summary: 'everything on your plate and how to choose the two things that matter most',
  },
  'low-mood': {
    client: 'Most mornings I don\u2019t want to get out of bed. Things I used to like feel flat.',
    therapist: 'That sounds heavy. Was there any moment this week that felt even a little lighter?',
    reply: 'Sunday, when I went for a walk with my cousin. That was okay.',
    s: 'reports low mood most mornings and reduced enjoyment; identified one lighter moment (walk with cousin)',
    o: 'flat affect early, brighter when describing the walk',
    a: 'low mood with reduced activity; behavioural activation indicated',
    p: 'schedule two small pleasant activities, starting with a short walk',
    summary: 'how heavy mornings have felt, and that the Sunday walk helped a little',
  },
  sleep: {
    client: 'I\u2019m sleeping maybe four or five hours. My brain switches on the moment I lie down.',
    therapist: 'What does the hour before bed usually look like for you?',
    reply: 'Honestly, laptop till midnight, then scrolling in bed.',
    s: 'reports 4\u20135 hours of sleep with racing thoughts at bedtime; screens until late',
    o: 'appeared tired; engaged throughout',
    a: 'sleep difficulty maintained by late screen use and pre-sleep rumination',
    p: 'keep a sleep diary for 7 days and trial a 30-minute screen-free wind-down',
    summary: 'your sleep and the late-night screen habit that keeps your mind switched on',
  },
  relationships: {
    client: 'My partner and I keep having the same fight. It starts small and then it\u2019s about everything.',
    therapist: 'What usually happens just before it tips from small to everything?',
    reply: 'I think I stop feeling heard, and then I get louder.',
    s: 'describes a recurring conflict cycle with partner; identifies not feeling heard as the tipping point',
    o: 'reflective, able to name own part in the cycle',
    a: 'pursue\u2013withdraw pattern in relationship; good insight',
    p: 'try one \u201Cpause and name the feeling\u201D during the next disagreement',
    summary: 'the fight that keeps repeating and the moment you stop feeling heard',
  },
  family: {
    client: 'Things at home are really tense. Every conversation turns into an argument.',
    therapist: 'What would you want them to understand, if they could really listen for five minutes?',
    reply: 'That I\u2019m not doing this to hurt them. I just want to be myself.',
    s: 'reports ongoing tension and frequent arguments at home; wants family to understand their intentions',
    o: 'tearful when talking about family, regulated with support',
    a: 'family conflict is the main current stressor; client\u2019s values are clear',
    p: 'write the letter you won\u2019t send to clarify what they want family to understand',
    summary: 'the tension at home and what you most want your family to understand',
  },
  academics: {
    client: 'Exams start in two weeks and I can\u2019t focus. I open the book and just stare at it.',
    therapist: 'What happens in your head right when you open the book?',
    reply: 'I think, if I don\u2019t get this, everyone will see I\u2019m not good enough.',
    s: 'reports exam-related stress and difficulty concentrating; links studying to fear of being seen as not good enough',
    o: 'engaged, some self-critical statements',
    a: 'performance anxiety with all-or-nothing thinking about results',
    p: 'use 25-minute study blocks and a thought record for \u201Cnot good enough\u201D thoughts',
    summary: 'exam pressure and the \u201Cnot good enough\u201D thought that shows up when you study',
  },
  'work-burnout': {
    client: 'I\u2019m answering emails at 11 pm. Even on weekends I feel like I\u2019m on call.',
    therapist: 'If you had one boundary this week that you could actually keep, what would it be?',
    reply: 'Maybe no email after 9. I could tell my lead.',
    s: 'reports long hours and difficulty switching off; proposed a 9 pm email cut-off',
    o: 'fatigued, motivated by the boundary idea',
    a: 'burnout symptoms with blurred work\u2013rest boundaries',
    p: 'trial a 9 pm email cut-off and tell their lead',
    summary: 'how work follows you home and the 9 pm email boundary you want to try',
  },
  identity: {
    client: 'I\u2019ve been thinking a lot about how and when to tell people. Some days I feel ready, some days I don\u2019t.',
    therapist: 'Both of those are okay. Who feels safest to start with, if anyone?',
    reply: 'My sister, I think. She already kind of knows.',
    s: 'is exploring disclosure of identity at own pace; identifies sister as a likely safe first person',
    o: 'open and thoughtful; brighter when discussing sister',
    a: 'identity exploration is affirming and self-directed; family response is a source of stress',
    p: 'map supportive people and consider a low-stakes conversation with sister',
    summary: 'telling people at your own pace, and your sister as someone who may be safe to start with',
  },
  'self-esteem': {
    client: 'I keep comparing myself to everyone. Whatever I do, someone else has done it better.',
    therapist: 'What would you say to a friend who told you that about themselves?',
    reply: 'I\u2019d tell them they\u2019re being too hard on themselves.',
    s: 'reports frequent comparison and harsh self-judgement; able to show self-compassion when framed for a friend',
    o: 'self-critical language, softened through the session',
    a: 'low self-worth maintained by comparison; responsive to compassion-focused work',
    p: 'values card sort and noting one thing done well each day',
    summary: 'comparing yourself to others, and how differently you\u2019d speak to a friend',
  },
  grief: {
    client: 'It\u2019s been six months since my father passed. People think I should be over it.',
    therapist: 'There is no timeline for this. What do you miss most this week?',
    reply: 'His morning phone calls. It\u2019s so quiet at 8 am now.',
    s: 'is six months on from father\u2019s death; reports pressure from others to move on; misses his morning calls',
    o: 'tearful, warm when recalling father',
    a: 'grief within expected range; feels unsupported by others\u2019 expectations',
    p: 'write a short letter to father; plan a small ritual for 8 am',
    summary: 'missing your father, especially his morning calls, and that grief has no deadline',
  },
  parenting: {
    client: 'I feel like I\u2019m getting it wrong as a parent. I lose my temper and then feel terrible.',
    therapist: 'What tends to be happening for you right before you lose your temper?',
    reply: 'Usually I\u2019m exhausted and we\u2019re late for school.',
    s: 'reports guilt after losing temper; triggers are fatigue and morning rush',
    o: 'self-critical, receptive to practical strategies',
    a: 'parenting stress peaks during transitions; repair after ruptures is a strength to build on',
    p: 'prepare the night before to ease mornings; practise a repair conversation',
    summary: 'mornings that end in shouting, and how repair afterwards really matters',
  },
  'child-behaviour': {
    client: 'The tantrums happen mostly around screen time. When I say stop, it explodes.',
    therapist: 'What happens if there is a warning a few minutes before the screen goes off?',
    reply: 'We haven\u2019t tried that consistently. Maybe a timer would help.',
    s: 'reports tantrums around ending screen time; transition warnings not yet used consistently',
    o: 'parent engaged and motivated',
    a: 'behaviour linked to abrupt transitions; predictable routine likely to help',
    p: 'trial a visual timer with a 5-minute warning before screen time ends',
    summary: 'tantrums at the end of screen time and trying a 5-minute warning with a timer',
  },
  adhd: {
    client: 'I start five things and finish none. Then I panic the night before deadlines.',
    therapist: 'What helped on the rare days you did finish something?',
    reply: 'When my friend sat with me in the library. Body doubling, I guess.',
    s: 'reports difficulty starting and finishing tasks, last-minute panic; body doubling helps',
    o: 'fidgety, engaged, good humour',
    a: 'executive-function difficulties; external structure is effective',
    p: 'two body-doubling study sessions this week; break tasks into 15-minute starts',
    summary: 'starting lots of things and finishing few, and how studying with a friend helps',
  },
  trauma: {
    client: 'Certain sounds take me straight back. My heart races and I can\u2019t think.',
    therapist: 'Let\u2019s slow down. Can you feel your feet on the floor right now?',
    reply: 'Yes. Okay. That helps a bit.',
    s: 'reports sound-triggered intrusive memories with physiological arousal',
    o: 'briefly activated, responded well to grounding',
    a: 'trauma-related hyperarousal; stabilisation phase',
    p: 'practise 5-4-3-2-1 grounding daily; build a list of safe anchors',
    summary: 'how some sounds take you back, and grounding through your feet and senses',
  },
  loneliness: {
    client: 'I moved here for college and I don\u2019t really have anyone. Weekends are the worst.',
    therapist: 'What is one small place where you might see the same faces each week?',
    reply: 'There\u2019s a music club. I keep meaning to go.',
    s: 'reports loneliness since moving cities, worst at weekends; interested in a music club',
    o: 'quiet, warmed up over the session',
    a: 'situational loneliness with avoidance of new groups',
    p: 'attend the music club once this week; plan one weekend call home',
    summary: 'feeling alone since you moved, and the music club as a small first step',
  },
}

const RISK_LINES: Line[] = [
  { who: 'client', text: 'Honestly, some nights it feels like there\u2019s no point to any of this. I wouldn\u2019t do anything, but the thought comes.' },
  { who: 'therapist', text: 'Thank you for telling me that. When the thought comes, how strong is it, and what keeps you safe?' },
  { who: 'client', text: 'My friend Tara, mostly. And I know I can call the helpline if it gets bad.' },
]

/** Phrases highlighted for the therapist. Broader than the crisis list on purpose. */
export const RISK_TERMS = [...CRISIS_TERMS, 'no point', 'hopeless', 'can\u2019t go on', "can't go on", 'disappear', 'not wake up']

export function findRisk(text: string) {
  const t = text.toLowerCase()
  return RISK_TERMS.filter((k) => t.includes(k))
}

/** Splits text into plain / risk segments for highlighting. */
export function riskSegments(text: string): { text: string; risk: boolean }[] {
  const lower = text.toLowerCase()
  const hits: [number, number][] = []
  RISK_TERMS.forEach((k) => {
    let i = lower.indexOf(k)
    while (i >= 0) { hits.push([i, i + k.length]); i = lower.indexOf(k, i + 1) }
  })
  if (!hits.length) return [{ text, risk: false }]
  hits.sort((a, b) => a[0] - b[0])
  const out: { text: string; risk: boolean }[] = []
  let pos = 0
  hits.forEach(([s, e]) => {
    if (s < pos) return
    if (s > pos) out.push({ text: text.slice(pos, s), risk: false })
    out.push({ text: text.slice(s, e), risk: true })
    pos = e
  })
  if (pos < text.length) out.push({ text: text.slice(pos), risk: false })
  return out
}

export interface Ctx {
  client: Client
  booking: Booking
  homework: Homework[]
  assessments: Assessment[]
  nextBooking?: Booking
}

const first = (c: Client) => (c.entry === 'family' && c.childName ? c.name.split(' ')[0] : c.name.split(' ')[0]) || 'the client'

/** Whether this session's simulated transcript includes risk language. */
export const hasRiskScript = (c: Client) => c.risk === 'elevated' || c.risk === 'high'

export function buildTranscript(x: Ctx): Line[] {
  const c = x.client
  const [c1, c2] = [c.concerns[0], c.concerns[1] ?? c.concerns[0]]
  const s1 = SCRIPTS[c1] ?? SCRIPTS.anxiety
  const s2 = SCRIPTS[c2] ?? SCRIPTS.stress
  const open = x.homework.find((h) => !h.doneAt)
  const done = x.homework.filter((h) => h.doneAt).sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''))[0]
  const lines: Line[] = [
    { who: 'therapist', text: `Good to see you, ${first(c)}. How has the week been since we last spoke?` },
    { who: 'client', text: s1.client },
    { who: 'therapist', text: s1.therapist },
    { who: 'client', text: s1.reply },
  ]
  if (open) {
    lines.push({ who: 'therapist', text: `Did you get a chance to try \u201C${open.title}\u201D?` })
    lines.push({ who: 'client', text: 'I started it. I got halfway and then stopped because it brought up a lot.' })
  } else if (done) {
    lines.push({ who: 'therapist', text: `You finished \u201C${done.title}\u201D. What did you notice?` })
    lines.push({ who: 'client', text: done.reflection ?? 'That the thoughts are worse at night than during the day.' })
  }
  if (c2 !== c1) {
    lines.push({ who: 'client', text: s2.client })
    lines.push({ who: 'therapist', text: s2.therapist })
    lines.push({ who: 'client', text: s2.reply })
  }
  if (hasRiskScript(c)) lines.push(...RISK_LINES)
  lines.push(
    { who: 'therapist', text: 'Let\u2019s try something together before we finish. Name five things you can see right now.' },
    { who: 'client', text: 'The lamp, my water bottle, the window, a plant, my notebook.' },
    { who: 'therapist', text: `For this week, how would it feel to ${s1.p.replace(/^(\w)/, (m) => m.toLowerCase())}?` },
    { who: 'client', text: 'That feels doable. I\u2019ll try.' },
  )
  return lines
}

const band = (kind: Assessment['kind'], s: number) => {
  if (kind === 'PHQ-9') return s >= 20 ? 'severe' : s >= 15 ? 'moderately severe' : s >= 10 ? 'moderate' : s >= 5 ? 'mild' : 'minimal'
  return s >= 15 ? 'severe' : s >= 10 ? 'moderate' : s >= 5 ? 'mild' : 'minimal'
}
export const severityBand = band

function scoreLine(x: Ctx) {
  const out: string[] = []
  ;(['PHQ-9', 'GAD-7'] as const).forEach((k) => {
    const a = x.assessments.filter((z) => z.kind === k).sort((p, q) => p.at.localeCompare(q.at))
    if (!a.length) return
    const last = a[a.length - 1]
    const prev = a.length > 1 ? a[a.length - 2] : undefined
    out.push(`${k} ${last.score} (${band(k, last.score)})${prev ? `, ${last.score < prev.score ? 'down' : last.score > prev.score ? 'up' : 'unchanged'} from ${prev.score}` : ''}`)
  })
  return out.length ? `Latest scores: ${out.join('; ')}.` : 'No standardised measures on file yet.'
}

export type Section = 'subjective' | 'objective' | 'assessment' | 'plan'
export const SECTIONS: { key: Section; label: string; short: string }[] = [
  { key: 'subjective', label: 'Subjective', short: 'S' },
  { key: 'objective', label: 'Objective', short: 'O' },
  { key: 'assessment', label: 'Assessment', short: 'A' },
  { key: 'plan', label: 'Plan', short: 'P' },
]

/** Draft text for one SOAP section. `variant` changes phrasing for "Regenerate section". */
export function draftSection(section: Section, x: Ctx, variant = 0): string {
  const c = x.client
  const name = first(c)
  const [c1, c2] = [c.concerns[0], c.concerns[1] ?? c.concerns[0]]
  const s1 = SCRIPTS[c1] ?? SCRIPTS.anxiety
  const s2 = SCRIPTS[c2] ?? SCRIPTS.stress
  const risk = hasRiskScript(c)
  const open = x.homework.find((h) => !h.doneAt)
  const v = variant % 3
  const who = c.entry === 'family' && c.childName ? `${name} (parent of ${c.childName}, ${c.childAge})` : `${name} (${c.pronouns})`

  if (section === 'subjective') {
    const label = CONCERNS[c1].label.toLowerCase()
    const lead = [`${who} ${s1.s}.`, `Session focus: ${label}. ${who} ${s1.s}.`, `${who} opened with ${label} and ${s1.s}.`][v]
    const second = c2 !== c1 ? ` Also ${s2.s}.` : ''
    const hw = open ? ` Partially completed \u201C${open.title}\u201D; stopped midway as it brought up difficult feelings.` : ''
    const r = risk ? ' Disclosed passive thoughts that there is \u201Cno point\u201D on some nights; denies intent or plan. Names a friend and the helpline as supports.' : ''
    return lead + second + hw + r
  }
  if (section === 'objective') {
    const mode = x.booking.mode === 'chat' ? 'chat' : x.booking.mode === 'audio' ? 'audio' : 'video'
    const lead = [
      `Attended ${mode} session on time (${x.booking.durationMin} min). ${s1.o[0].toUpperCase()}${s1.o.slice(1)}.`,
      `${x.booking.durationMin}-minute ${mode} session. Presentation: ${s1.o}. Speech normal in rate and volume.`,
      `On time for ${mode} session. ${s1.o[0].toUpperCase()}${s1.o.slice(1)}; thought process goal-directed.`,
    ][v]
    return `${lead} Participated in a 5-4-3-2-1 grounding exercise. ${scoreLine(x)}`
  }
  if (section === 'assessment') {
    const lead = [
      `Presentation consistent with ${s1.a}${c2 !== c1 ? `, alongside ${s2.a}` : ''}.`,
      `${s1.a[0].toUpperCase()}${s1.a.slice(1)}.${c2 !== c1 ? ` Secondary: ${s2.a}.` : ''}`,
      `Working formulation: ${s1.a}.${c2 !== c1 ? ` Contributing: ${s2.a}.` : ''}`,
    ][v]
    const r = risk
      ? ' Risk: elevated. Passive ideation without intent, plan or means; protective factors present (friend, help-seeking). Not imminent; continue to monitor.'
      : ' Risk: low. No indicators of harm to self or others observed or reported.'
    return lead + r
  }
  const items = [
    `Continue weekly sessions${x.nextBooking ? ` (next: ${fmtDay(x.nextBooking.start)})` : ''}.`,
    `Between sessions: ${s1.p}.`,
  ]
  if (c2 !== c1) items.push(`Explore ${CONCERNS[c2].label.toLowerCase()} further: ${s2.p}.`)
  if (risk) items.push('Safety plan reviewed and shared; Tele-MANAS 14416 provided. Check in on ideation at start of next session.')
  if (v === 1) items.reverse()
  if (v === 2) items.push('Review progress against goals in 4 weeks.')
  return items.map((t, i) => `${i + 1}. ${t}`).join('\n')
}

export function draftSummary(x: Ctx): string {
  const c = x.client
  const [c1, c2] = [c.concerns[0], c.concerns[1] ?? c.concerns[0]]
  const s1 = SCRIPTS[c1] ?? SCRIPTS.anxiety
  const s2 = SCRIPTS[c2] ?? SCRIPTS.stress
  const parts = [`Today we talked about ${s1.summary}${c2 !== c1 ? `, and ${s2.summary}` : ''}.`]
  parts.push(`Before we meet again, try to ${s1.p}. It\u2019s okay if it feels hard; bring whatever you notice.`)
  if (hasRiskScript(c)) parts.push('If things feel too heavy, you can call Tele-MANAS on 14416, any time, for free.')
  return parts.join(' ')
}

/** A plausible intake text for seeded clients that didn't type one. */
export function intakeFallback(c: Client) {
  const labels = c.concerns.map((k) => CONCERNS[k].label.toLowerCase())
  if (c.entry === 'family') return `I\u2019m looking for help for my child ${c.childName ?? ''}, who is ${c.childAge ?? ''}. Mostly ${labels.join(' and ')}. We have tried a few things at home but I\u2019d like guidance from someone who works with children.`
  const opener: Record<string, string> = {
    campus: 'I\u2019m a student and things have been piling up.',
    work: 'Work has been taking over my life lately.',
    pride: 'I want a therapist who I don\u2019t have to explain my identity to.',
    direct: 'I\u2019ve been meaning to try therapy for a while.',
  }
  return `${opener[c.entry] ?? opener.direct} The main things are ${labels.slice(0, -1).join(', ')}${labels.length > 1 ? ' and ' : ''}${labels[labels.length - 1]}. I\u2019d prefer to talk in ${c.languages.join(' or ')}.`
}

export const HOMEWORK_TEMPLATES = [
  { key: 'thought', title: 'Thought record', detail: 'When you notice a strong feeling, write down the situation, the thought, the feeling (0\u2013100) and one more balanced thought. Try it on two different days.' },
  { key: 'grounding', title: 'Grounding 5-4-3-2-1', detail: 'When things feel too much, name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell and 1 you can taste. Note how you feel before and after.' },
  { key: 'sleep', title: 'Sleep diary (7 days)', detail: 'Each morning, note when you went to bed, roughly when you fell asleep, times you woke, when you got up and how rested you feel (1\u20135).' },
  { key: 'letter', title: 'Letter you won\u2019t send', detail: 'Write a letter to someone about what you wish they understood. You won\u2019t send it. Bring anything you want to talk about.' },
  { key: 'values', title: 'Values card sort', detail: 'Sort the value cards into \u201Cvery important\u201D, \u201Cimportant\u201D and \u201Cnot right now\u201D. Pick your top 3 and one small action for each.' },
] as const
