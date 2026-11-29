import type { Concern, Language } from './types'

export const CONCERNS: Record<Concern, { label: string; keywords: string[] }> = {
  anxiety: { label: 'Anxiety', keywords: ['anxious', 'anxiety', 'panic', 'nervous', 'worry', 'worried', 'overthink', 'restless'] },
  stress: { label: 'Stress', keywords: ['stress', 'stressed', 'pressure', 'overwhelmed', 'too much'] },
  'low-mood': { label: 'Low mood', keywords: ['sad', 'low', 'depressed', 'empty', 'numb', 'crying', 'hopeless', 'no motivation'] },
  sleep: { label: 'Sleep', keywords: ['sleep', 'insomnia', 'awake', 'tired', 'exhausted', 'night'] },
  relationships: { label: 'Relationships', keywords: ['partner', 'boyfriend', 'girlfriend', 'breakup', 'relationship', 'marriage', 'husband', 'wife'] },
  family: { label: 'Family conflict', keywords: ['parents', 'family', 'mother', 'father', 'mom', 'dad', 'fight', 'in-laws'] },
  academics: { label: 'Studies & exams', keywords: ['exam', 'exams', 'jee', 'neet', 'college', 'marks', 'grades', 'study', 'placement', 'board'] },
  'work-burnout': { label: 'Work & burnout', keywords: ['work', 'job', 'manager', 'boss', 'burnout', 'office', 'deadline', 'layoff'] },
  identity: { label: 'Identity & coming out', keywords: ['gay', 'lesbian', 'bi', 'queer', 'trans', 'non-binary', 'coming out', 'sexuality', 'gender', 'lgbt'] },
  'self-esteem': { label: 'Self-esteem', keywords: ['confidence', 'worthless', 'not good enough', 'compare', 'body', 'self esteem'] },
  grief: { label: 'Grief & loss', keywords: ['grief', 'lost', 'passed away', 'death', 'died', 'miss'] },
  parenting: { label: 'Parenting support', keywords: ['parenting', 'my son', 'my daughter', 'my child', 'my kid'] },
  'child-behaviour': { label: 'Child behaviour', keywords: ['tantrum', 'screen time', 'not listening', 'aggressive', 'bullied', 'school refusal'] },
  adhd: { label: 'Focus & ADHD', keywords: ['focus', 'adhd', 'distracted', 'attention', 'procrastinate'] },
  trauma: { label: 'Trauma', keywords: ['trauma', 'abuse', 'flashback', 'assault', 'ptsd'] },
  loneliness: { label: 'Loneliness', keywords: ['lonely', 'alone', 'isolated', 'no friends', 'hostel', 'new city'] },
}

export const LANGUAGES: Language[] = [
  'English', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Marathi', 'Bengali', 'Gujarati', 'Punjabi',
]

/** Phrases that trigger the crisis sheet. Kept deliberately broad: false positives are safer. */
export const CRISIS_TERMS = [
  'suicide', 'suicidal', 'kill myself', 'end my life', 'end it all', 'want to die', 'self harm', 'self-harm',
  'cut myself', 'cutting', 'no reason to live', 'better off dead', 'hurt myself', 'overdose',
]
