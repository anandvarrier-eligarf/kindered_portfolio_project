import { AnimatePresence, motion } from 'motion/react'
import { LogOut, Phone, X } from 'lucide-react'
import { BRAND } from '../brand'
import { Button } from './ui'

/** Leaves instantly to a neutral page and replaces history so Back doesn't return here. */
export function QuickExit({ compact }: { compact?: boolean }) {
  return (
    <button
      onClick={() => window.location.replace('https://www.google.com/search?q=weather+today')}
      className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3 py-1.5 text-xs font-semibold text-white shadow-soft hover:bg-ink-700"
      aria-label="Quick exit: leave this app now"
      title="Leave instantly (Esc twice)"
    >
      <LogOut size={14} /> {compact ? 'Exit' : 'Quick exit'}
    </button>
  )
}

export function CrisisSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/40 sm:items-center"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog" aria-modal aria-labelledby="crisis-title"
            className="w-full max-w-md rounded-t-3xl bg-surface p-6 sm:rounded-3xl"
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 260 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between">
              <div className="relative grid h-12 w-12 place-items-center">
                <span className="animate-pulse-ring absolute inset-0 rounded-full bg-clay-100" />
                <span className="relative grid h-12 w-12 place-items-center rounded-full bg-clay-100 text-clay-700">
                  <Phone size={20} />
                </span>
              </div>
              <button onClick={onClose} aria-label="Close" className="rounded-full p-2 text-ink-500 hover:bg-sand-100">
                <X size={18} />
              </button>
            </div>
            <h2 id="crisis-title" className="font-serif text-2xl text-ink-900">You don&rsquo;t have to wait for a booking.</h2>
            <p className="mt-2 text-ink-700">
              If you&rsquo;re thinking about hurting yourself, please talk to someone right now. It&rsquo;s free, confidential and open 24/7.
            </p>
            <a
              href={`tel:${BRAND.crisisLine.number}`}
              className="mt-5 flex items-center justify-between rounded-2xl bg-clay-500 px-5 py-4 text-white"
            >
              <span>
                <span className="block text-sm opacity-90">{BRAND.crisisLine.name} helpline</span>
                <span className="text-2xl font-semibold">{BRAND.crisisLine.number}</span>
              </span>
              <Phone />
            </a>
            <p className="mt-2 text-center text-xs text-ink-500">or {BRAND.crisisLine.alt} · 20 languages</p>
            <div className="mt-5 space-y-2">
              <Button variant="secondary" block>Request a call from our on-duty counsellor</Button>
              <Button variant="ghost" block onClick={onClose}>I&rsquo;m safe right now, continue</Button>
            </div>
            <p className="mt-4 text-xs text-ink-500">
              In an emergency, call 112 or go to the nearest hospital.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
