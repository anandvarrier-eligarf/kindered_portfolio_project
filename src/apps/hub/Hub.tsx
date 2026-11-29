import clsx from 'clsx'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowUpRight, PenTool as Figma, Globe, LayoutDashboard, RotateCcw, Smartphone, Stethoscope } from 'lucide-react'
import { BRAND } from '../../brand'
import { resetDb } from '../../backend/db'

const APPS = [
  { to: '/app/welcome', title: 'Customer app', desc: 'Match, book, pay, message, check in, join a session. Mobile and desktop.', icon: Smartphone, tone: 'bg-sage-50 text-sage-700', try: 'Try: /app/demo?entry=pride' },
  { to: '/therapist', title: 'Therapist app', desc: 'Schedule, availability, clients, AI note co-pilot, messages, earnings.', icon: Stethoscope, tone: 'bg-campus-soft text-campus', try: 'Signed in as Sana Qureshi' },
  { to: '/admin', title: 'Operations portal', desc: 'Crisis desk, bookings, verification, refunds, employers, analytics.', icon: LayoutDashboard, tone: 'bg-family-soft text-family', try: 'Press Ctrl+K' },
  { to: '/site', title: 'Marketing website', desc: 'Audience pages, live matching demo, employer ROI calculator.', icon: Globe, tone: 'bg-pride-soft text-pride', try: 'Try the matching demo' },
]

export function Hub() {
  return (
    <div className="min-h-dvh bg-canvas px-5 py-12 sm:py-20">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-sage-600">Product case study · Working prototype</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight text-ink-900 sm:text-6xl">{BRAND.name}</h1>
        <p className="mt-3 max-w-xl text-lg text-ink-500">
          An India-first therapy platform with separate entry points for families, students, LGBTQIA+ people and employees. Four connected products on one design system and one shared backend.
        </p>
        <div className="mt-5 rounded-2xl bg-sage-50 p-4 text-sm text-sage-900 ring-1 ring-sage-100">
          <b>Best demo:</b> open the customer app and the therapist app in two browser windows side by side. Book a session or send a message in one, and watch it appear in the other. Crisis flags show up on the admin crisis desk live.
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {APPS.map((a, i) => {
            const Icon = a.icon
            return (
              <motion.div key={a.to} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i }}>
                <Link
                  to={a.to}
                  className={clsx('group flex h-full flex-col rounded-3xl bg-surface p-6 shadow-soft ring-1 ring-sand-200 transition-all hover:-translate-y-0.5 hover:shadow-lift')}
                >
                  <div className="flex items-start justify-between">
                    <span className={clsx('grid h-12 w-12 place-items-center rounded-2xl', a.tone)}><Icon size={22} /></span>
                    <ArrowUpRight className="text-ink-300 transition-colors group-hover:text-ink-900" />
                  </div>
                  <p className="mt-5 text-lg font-semibold text-ink-900">{a.title}</p>
                  <p className="mt-1 text-ink-500">{a.desc}</p>
                  <p className="mt-4 text-xs font-semibold text-sage-600">{a.try}</p>
                </Link>
              </motion.div>
            )
          })}
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a
            href="https://www.figma.com/design/ahnS3soWilpWz7IiD2r6hf"
            target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink-700"
          >
            <Figma size={16} /> Figma: design system & customer app
          </a>
          <button
            onClick={() => { if (confirm('Reset all demo data for every app?')) { resetDb(); location.reload() } }}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-ink-500 ring-1 ring-sand-300 hover:bg-sand-100"
          >
            <RotateCcw size={15} /> Reset demo data
          </button>
        </div>
        <p className="mt-10 text-sm text-ink-500">All people, reviews and registration numbers in this prototype are fictional. Data lives in your browser only.</p>
      </div>
    </div>
  )
}
