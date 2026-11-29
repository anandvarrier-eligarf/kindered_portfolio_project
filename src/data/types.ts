export type EntryPoint = 'direct' | 'family' | 'campus' | 'pride' | 'work'

export type Concern =
  | 'anxiety'
  | 'stress'
  | 'low-mood'
  | 'sleep'
  | 'relationships'
  | 'family'
  | 'academics'
  | 'work-burnout'
  | 'identity'
  | 'self-esteem'
  | 'grief'
  | 'parenting'
  | 'child-behaviour'
  | 'adhd'
  | 'trauma'
  | 'loneliness'

export type Language =
  | 'English'
  | 'Hindi'
  | 'Tamil'
  | 'Telugu'
  | 'Kannada'
  | 'Malayalam'
  | 'Marathi'
  | 'Bengali'
  | 'Gujarati'
  | 'Punjabi'

export type SessionMode = 'video' | 'audio' | 'chat'

export interface Therapist {
  id: string
  name: string
  pronouns: string
  title: string
  qualification: string
  registration: string
  yearsExp: number
  city: string
  languages: Language[]
  concerns: Concern[]
  approaches: string[]
  ageGroups: ('children' | 'teens' | 'adults')[]
  badges: ('affirming' | 'child' | 'workplace' | 'campus')[]
  price: number
  rating: number
  reviews: number
  nextSlot: string
  bio: string
  inTheirWords: string
  hue: number
  caseload: number
}

export interface Review {
  therapistId: string
  author: string
  text: string
  rating: number
  when: string
}
