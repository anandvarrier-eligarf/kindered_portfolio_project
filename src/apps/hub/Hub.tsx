import clsx from 'clsx'
import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowUpRight, Globe, LayoutDashboard, Smartphone, Stethoscope } from 'lucide-react'
import { BRAND } from '../../brand'

const APPS = [
  { to: '/app', title: 'Customer app', desc: 'Browse, match and book a therapist. Mobile and desktop.', icon: Smartphone, tone: 'bg-sage-50 text-sage-700', ready: true },
  { to: '/therapist', title: 'Therapist app', desc: 'Calendar, clients, AI note co-pilot, earnings.', icon: Stethoscope, tone: 'bg-campus-soft text-campus', ready: false },
  { to: '/admin', title: 'Admin portal', desc: 'Verification, bookings, crisis log, analytics.', icon: LayoutDashboard, tone: 'bg-family-soft text-family', ready: false },
  { to: '/site', title: 'Marketing website', desc: 'Landing pages for families, students, Pride and employers.', icon: Globe, tone: 'bg-pride-soft text-pride', ready: false },
]

export function Hub() {
  return (
    <div className="min-h-dvh bg-canvas px-5 py-12 sm:py-20">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-sage-600">Product case study · Prototype</p>
        <h1 className="mt-3 font-serif text-4xl leading-tight text-ink-900 sm:text-6xl">{BRAND.name}</h1>
        <p className="mt-3 max-w-xl text-lg text-ink-500">
          A therapy platform for India with separate entry points for families, students, LGBTQIA+ people and employees. Four connected products, one design system.
        </p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {APPS.map((a, i) => {
            const Icon = a.icon
            return (
              <motion.div key={a.to} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 * i }}>
                <Link
                  to={a.ready ? a.to : '#'}
                  aria-disabled={!a.ready}
                  className={clsx('group flex h-full flex-col rounded-3xl bg-surface p-6 shadow-soft ring-1 ring-sand-200 transition-all',
                    a.ready ? 'hover:-translate-y-0.5 hover:shadow-lift' : 'pointer-events-none opacity-60')}
                >
                  <div className="flex items-start justify-between">
                    <span className={clsx('grid h-12 w-12 place-items-center rounded-2xl', a.tone)}><Icon size={22} /></span>
                    {a.ready ? (
                      <ArrowUpRight className="text-ink-300 transition-colors group-hover:text-ink-900" />
                    ) : (
                      <span className="rounded-full bg-sand-100 px-2.5 py-1 text-xs font-semibold text-ink-500">In progress</span>
                    )}
                  </div>
                  <p className="mt-5 text-lg font-semibold text-ink-900">{a.title}</p>
                  <p className="mt-1 text-ink-500">{a.desc}</p>
                </Link>
              </motion.div>
            )
          })}
        </div>
        <p className="mt-10 text-sm text-ink-300">All people, reviews and registration numbers in this prototype are fictional.</p>
      </div>
    </div>
  )
}
