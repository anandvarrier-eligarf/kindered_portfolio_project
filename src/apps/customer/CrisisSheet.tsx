import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { Check, ClipboardList, LoaderCircle, Phone, PhoneCall } from 'lucide-react'
import { raiseCrisis } from '../../backend/actions'
import { useDb } from '../../backend/db'
import { fmtTime } from '../../backend/time'
import type { CrisisFlag } from '../../backend/types'
import { BRAND } from '../../brand'
import { Dialog } from '../../components/Dialog'
import { Button, cn } from '../../components/ui'
import { activeCallback, getMe } from './model'

const COUNSELLOR = 'Dr. Aparna Sen'

/** Customer crisis sheet: Tele-MANAS first, plus a real callback request with live status. */
export function CrisisSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const db = useDb()
  const me = getMe(db)
  const nav = useNavigate()
  const callback = activeCallback(db)
  const [busy, setBusy] = useState(false)

  const request = () => {
    setBusy(true)
    setTimeout(() => {
      raiseCrisis({ clientId: db.meId, source: 'callback', excerpt: 'Asked for a call from the on-duty counsellor (crisis sheet)' })
      setBusy(false)
    }, 700)
  }

  return (
    <Dialog open={open} onClose={onClose} size="sm">
      <div className="relative mb-4 grid h-12 w-12 place-items-center">
        <span className="animate-pulse-ring absolute inset-0 rounded-full bg-clay-100" />
        <span className="relative grid h-12 w-12 place-items-center rounded-full bg-clay-100 text-clay-700"><Phone size={20} /></span>
      </div>
      <h2 className="pr-8 font-serif text-2xl leading-tight text-ink-900">You don&rsquo;t have to wait for a booking.</h2>
      <p className="mt-2 text-ink-700">
        If you&rsquo;re thinking about hurting yourself, please talk to someone right now. It&rsquo;s free, confidential and open 24/7.
      </p>
      <a href={`tel:${BRAND.crisisLine.number}`} className="mt-5 flex items-center justify-between rounded-2xl bg-clay-500 px-5 py-4 text-white hover:brightness-95">
        <span>
          <span className="block text-sm opacity-90">{BRAND.crisisLine.name} helpline &middot; Govt. of India</span>
          <span className="text-2xl font-semibold">{BRAND.crisisLine.number}</span>
        </span>
        <Phone />
      </a>
      <p className="mt-2 text-center text-xs text-ink-500">or {BRAND.crisisLine.alt} &middot; 20 languages</p>

      <div className="mt-5">
        {callback ? (
          <CallbackStatus c={callback} />
        ) : (
          <Button variant="secondary" block onClick={request} disabled={busy}>
            {busy ? <><LoaderCircle size={17} className="animate-spin" /> Sending request&hellip;</> : <><PhoneCall size={17} /> Request a call from our on-duty counsellor</>}
          </Button>
        )}
      </div>

      <div className="mt-2 space-y-2">
        {me?.onboarded && (
          <Button variant="ghost" block onClick={() => { onClose(); nav('/app/safety-plan') }}>
            <ClipboardList size={17} /> {me.safetyPlan ? 'Open my safety plan' : 'Make a safety plan'}
          </Button>
        )}
        <Button variant="ghost" block onClick={onClose}>I&rsquo;m safe right now, continue</Button>
      </div>
      <p className="mt-4 text-xs text-ink-500">In an emergency, call 112 or go to the nearest hospital.</p>
    </Dialog>
  )
}

export function useElapsed(fromIso: string) {
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), 1000)
    return () => clearInterval(id)
  }, [])
  const s = Math.max(0, Math.floor((Date.now() - new Date(fromIso).getTime()) / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function CallbackStatus({ c, compact }: { c: CrisisFlag; compact?: boolean }) {
  const elapsed = useElapsed(c.at)
  const step = c.status === 'open' ? 1 : c.status === 'in-progress' ? 2 : 3
  const title = step === 1 ? 'Request received' : step === 2 ? `${COUNSELLOR} is calling you` : 'Call completed'
  const sub = step === 1
    ? `${COUNSELLOR}, our on-duty counsellor, has been alerted and will call you within 5 minutes. Keep your phone nearby.`
    : step === 2 ? 'Answer the call from +91 80 4718 2210. It shows as \u201CCare team\u201D.'
      : `If you need to talk again, request another call or ring ${BRAND.crisisLine.number}.`
  const steps = ['Request received', 'Counsellor assigned', 'Calling you']

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
      className={cn('rounded-2xl p-4 ring-1', step === 2 ? 'bg-sage-50 ring-sage-200' : 'bg-sand-50 ring-sand-200')}
      role="status" aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <span className={cn('relative grid h-10 w-10 shrink-0 place-items-center rounded-full', step === 2 ? 'bg-sage-500 text-white' : 'bg-surface text-sage-700 ring-1 ring-sand-200')}>
          {step === 2 && <span className="animate-pulse-ring absolute inset-0 rounded-full bg-sage-500/40" />}
          {step === 3 ? <Check size={18} /> : <PhoneCall size={18} className="relative" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-semibold text-ink-900">{title}</p>
            {step < 3 && <span className="font-mono text-sm tabular-nums text-ink-500">{elapsed}</span>}
          </div>
          {!compact && <p className="mt-0.5 text-sm text-ink-700">{sub}</p>}
        </div>
      </div>
      {!compact && (
        <ol className="mt-4 grid grid-cols-3 gap-2">
          {steps.map((s, i) => (
            <li key={s} className="text-[11px] font-medium text-ink-500">
              <span className={cn('mb-1.5 block h-1 rounded-full', i < (step === 1 ? (c.assignee ? 2 : 1) : 3) ? 'bg-sage-500' : 'bg-sand-200')} />
              {s}
            </li>
          ))}
        </ol>
      )}
      {!compact && <p className="mt-3 text-xs text-ink-500">Requested at {fmtTime(c.at)}</p>}
    </motion.div>
  )
}
