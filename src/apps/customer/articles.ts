export interface Article {
  slug: string
  title: string
  dek: string
  mins: number
  kind: 'read' | 'practice'
  author: string
  hue: number
  body: { h?: string; p: string }[]
}

export const ARTICLES: Article[] = [
  {
    slug: 'first-session',
    title: 'What to expect in your first session',
    dek: 'No tests, no lectures. Mostly, a conversation.',
    mins: 3, kind: 'read', author: 'Dr. Meera Iyer, Clinical Psychologist', hue: 150,
    body: [
      { p: 'Many people spend the days before a first session rehearsing what to say. You don\u2019t need to. A first session is mostly about getting to know each other, and your therapist will guide it.' },
      { h: 'The first ten minutes', p: 'Your therapist will explain how confidentiality works, including the rare situations where they would need to involve someone else to keep you safe. Ask anything here, even if it feels basic. \u201CWill my parents find out?\u201D and \u201CDoes my company see this?\u201D are common, sensible questions.' },
      { h: 'The middle', p: 'You\u2019ll be asked what brought you here and what you\u2019d like to be different. Some people talk a lot; some say very little and need prompts. Both are fine. If you\u2019d rather speak in Hindi, Tamil or another language you share with your therapist, switch whenever you like.' },
      { h: 'The end', p: 'Together you\u2019ll agree on a rough plan: how often to meet, and one small thing to try before next time. You don\u2019t need to commit to months of sessions on day one.' },
      { h: 'Afterwards', p: 'It\u2019s normal to feel tired, lighter, or a little raw. Drink some water, take a short walk, and go easy on yourself for the evening. If something your therapist said didn\u2019t sit right, note it down and bring it up next time. Good therapists welcome that.' },
      { p: 'And if it doesn\u2019t feel like the right fit after two or three sessions, that isn\u2019t a failure. Switching is common, and it\u2019s free to try someone new.' },
    ],
  },
  {
    slug: 'body-scan-exam-nights',
    title: 'A 5-minute body scan for exam nights',
    dek: 'For when your mind is racing and the syllabus isn\u2019t finished.',
    mins: 5, kind: 'practice', author: 'Arjun Malhotra, Counselling Psychologist', hue: 210,
    body: [
      { p: 'It\u2019s 1 AM, the chapter isn\u2019t done, and your heart is going faster than the ceiling fan. A body scan won\u2019t finish the syllabus, but it can bring your nervous system down enough to either study better or actually sleep.' },
      { h: 'Get settled (30 seconds)', p: 'Sit or lie down. Put your phone face down. Let your eyes close or rest on one spot. Take three breaths where the out-breath is a little longer than the in-breath.' },
      { h: 'Feet to hips (1 minute)', p: 'Notice your feet. Warm, cold, tingling, nothing at all? You\u2019re not trying to change anything, only noticing. Move slowly up through your calves, knees and thighs. If you find tension, imagine breathing into that spot.' },
      { h: 'Belly, chest, back (1.5 minutes)', p: 'Exam stress often sits here as a tight stomach or a heavy chest. Rest a hand on your belly and feel it rise and fall. Notice where your back meets the bed or chair.' },
      { h: 'Hands, shoulders, jaw (1.5 minutes)', p: 'Unclench your hands. Let your shoulders drop away from your ears. Then check your jaw: most of us clench it while studying. Let your teeth part slightly and your tongue rest.' },
      { h: 'Come back (30 seconds)', p: 'Notice your whole body at once, then the sounds in the room. Open your eyes. Decide one thing: study for 25 more minutes, or sleep. Either choice is allowed.' },
      { p: 'If the panic is so strong that you can\u2019t think, or you\u2019re having thoughts of hurting yourself, please call Tele-MANAS on 14416. It\u2019s free, 24/7 and in your language.' },
    ],
  },
  {
    slug: 'tell-your-therapist',
    title: 'How to tell your therapist it isn\u2019t working',
    dek: 'It\u2019s one of the most useful things you can say in therapy.',
    mins: 4, kind: 'read', author: 'Sana Qureshi, Counselling Psychologist', hue: 280,
    body: [
      { p: 'Many of us were raised not to question doctors, teachers or elders. So telling a therapist \u201CThis isn\u2019t helping\u201D can feel rude. It isn\u2019t. Therapy works best when it\u2019s a two-way relationship, and feedback is how it gets better.' },
      { h: 'Notice what\u2019s off', p: 'Is it the pace (too slow, too fast), the style (too much homework, not enough structure), or something about feeling understood? Maybe you keep explaining your family set-up, your identity or your workplace from scratch. Naming the specific thing makes it easier to fix.' },
      { h: 'Say it early in the session', p: 'Try: \u201CBefore we start, can I share something about how these sessions are going for me?\u201D Raising it in the first five minutes gives you both time to talk it through, rather than rushing it at the end.' },
      { h: 'Use \u201CI\u201D language', p: '\u201CI leave sessions feeling more confused\u201D lands better than \u201CYou\u2019re not helping\u201D, and it gives your therapist something concrete to respond to. A good therapist will thank you and adjust.' },
      { h: 'If it still doesn\u2019t fit', p: 'Sometimes the match just isn\u2019t right, and that\u2019s nobody\u2019s fault. You can switch therapist any time from your session card or their profile. We\u2019ll ask why, rematch you with that in mind, and your first session with the new person is free.' },
      { p: 'Your therapist won\u2019t see your reason for switching unless you choose to tell them. You don\u2019t owe anyone an explanation for looking after yourself.' },
    ],
  },
]

export const getArticle = (slug: string) => ARTICLES.find((a) => a.slug === slug)
