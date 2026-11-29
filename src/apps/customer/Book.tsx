import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Briefcase, Check, CircleX, CreditCard, Gift, LoaderCircle, Lock, Phone, ShieldCheck, Smartphone } from 'lucide-react'
import { createBooking, slotsFor } from '../../backend/actions'
import { delay, getDb } from '../../backend/db'
import { fmtDayTime } from '../../backend/time'
import type { Booking } from '../../backend/types'
import { useToast } from '../../components/Toast'
import { Avatar, Button, Card, cn, rupees } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import type { SessionMode } from '../../data/types'
import { MODE_ICON, SlotPicker } from './booking-ui'
import { BackLink } from './Layout'
import { MODE_LABEL, firstName, hasSessionWith, introBooking, patchMe } from './model'
import { EmptyState } from './parts'
import { useStore } from './store'

const MODES: { id: SessionMode; note: string }[] = [
  { id: 'video', note: 'Face to face' },
  { id: 'audio', note: 'Camera off' },
  { id: 'chat', note: 'Type in real time' },
]

const UPI_APPS = [
  { id: 'gpay', name: 'Google Pay', short: 'G', bg: '#e8f0fe', fg: '#1a5fd1' },
  { id: 'phonepe', name: 'PhonePe', short: 'Pe', bg: '#efe6fb', fg: '#5f259f' },
  { id: 'paytm', name: 'Paytm', short: 'P', bg: '#e1f5fc', fg: '#00639a' },
  { id: 'bhim', name: 'BHIM', short: 'B', bg: '#fff0e0', fg: '#a34d00' },
] as const
type UpiApp = (typeof UPI_APPS)[number]['id']

type Step = 'details' | 'pay'
type PayState = null | 'waiting' | 'success' | 'failed'

export function Book() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const { db, me } = useStore()
  const { toast } = useToast()
  const t = getTherapist(id)
  const kind: Booking['kind'] = params.get('kind') === 'intro' ? 'intro' : 'session'
  const [slot, setSlot] = useState<string | null>(params.get('slot'))
  const [mode, setMode] = useState<SessionMode>('video')
  const [step, setStep] = useState<Step>('details')
  const firstWithThem = !hasSessionWith(db, id)
  const switchFree = kind === 'session' && !!me.switchCredit && firstWithThem
  const free = kind === 'intro' || switchFree
  const canCredits = me.entry === 'work' && me.credits > 0
  const [method, setMethod] = useState<'credits' | 'upi' | 'card'>(canCredits ? 'credits' : 'upi')
  const [upiApp, setUpiApp] = useState<UpiApp>('gpay')
  const [pay, setPay] = useState<PayState>(null)
  const [busy, setBusy] = useState(false)
  const [failNext, setFailNext] = useState(false)

  useEffect(() => { window.scrollTo({ top: 0 }) }, [step])

  if (!t) return <EmptyState icon={CircleX} title="Therapist not found" action={<Link to="/app/matches"><Button>Back to matches</Button></Link>} />
  const status = db.therapistStatus[t.id] ?? 'active'
  const existingIntro = introBooking(db, t.id)
  if (status !== 'active') {
    return <EmptyState icon={CircleX} tone="clay" title={`${firstName(t.name)} isn\u2019t taking bookings right now`} body="Your matches have other verified therapists with open times." action={<Link to="/app/matches"><Button>See matches</Button></Link>} />
  }
  if (kind === 'intro' && existingIntro) {
    return <EmptyState icon={Phone} title={`You\u2019ve already had an intro with ${firstName(t.name)}`} body="Free intro calls are limited to one per therapist. You can book a full session any time." action={<Link to={`/app/book/${t.id}`}><Button>Book a session</Button></Link>} />
  }

  const paidWith: Booking['paidWith'] = free ? 'free' : method
  const price = free || method === 'credits' ? 0 : t.price
  const total = free ? 'Free' : method === 'credits' ? '1 credit' : rupees(t.price)
  const needsPayment = !free && method !== 'credits'
  const duration = kind === 'intro' ? 15 : 50

  const stillFree = () => {
    if (!slot) return false
    const day = slotsFor(getDb(), t.id, slot)
    return day.some((s) => s.iso === slot && s.available)
  }

  const finish = () => {
    if (!stillFree()) {
      toast({ tone: 'error', title: 'That time was just taken', body: 'Someone booked it a moment ago. Please pick another time.' })
      setSlot(null)
      setStep('details')
      setPay(null)
      setBusy(false)
      return
    }
    const b = createBooking({ clientId: db.meId, therapistId: t.id, start: slot!, mode, kind, price, paidWith, durationMin: duration })
    if (switchFree) patchMe({ switchCredit: undefined })
    nav(`/app/confirmed/${b.id}`, { replace: true })
  }

  const confirmNoPayment = async () => {
    setBusy(true)
    await delay(900)
    finish()
  }

  const startPayment = async () => {
    setPay('waiting')
    await delay(2000)
    if (failNext) {
      setFailNext(false)
      setPay('failed')
      return
    }
    setPay('success')
    await delay(700)
    finish()
  }

  const primary = step === 'details'
    ? needsPayment
      ? { label: slot ? `Continue to payment` : 'Choose a time', onClick: () => setStep('pay'), disabled: !slot }
      : { label: busy ? 'Confirming\u2026' : slot ? `Confirm ${kind === 'intro' ? 'free call' : 'booking'}` : 'Choose a time', onClick: confirmNoPayment, disabled: !slot || busy }
    : { label: `Pay ${rupees(t.price)}`, onClick: startPayment, disabled: pay !== null }

  return (
    <div className="pb-28 lg:pb-0">
      {step === 'details' ? <BackLink /> : (
        <button onClick={() => setStep('details')} className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-ink-500 hover:text-ink-900"><ArrowLeft size={16} /> Change time</button>
      )}
      <div className="flex items-center gap-3">
        <h1 className="font-serif text-3xl text-ink-900">{step === 'pay' ? 'Payment' : kind === 'intro' ? 'Free intro call' : 'Book a session'}</h1>
      </div>
      {needsPayment && (
        <ol className="mt-3 flex items-center gap-2 text-xs font-semibold text-ink-500" aria-label="Steps">
          <li className={clsx('flex items-center gap-1.5', step === 'details' && 'text-sage-700')}><span className={clsx('grid h-5 w-5 place-items-center rounded-full text-[11px]', step === 'details' ? 'bg-sage-700 text-white' : 'bg-sage-100 text-sage-700')}>{step === 'details' ? '1' : <Check size={12} />}</span> Time &amp; mode</li>
          <li aria-hidden className="h-px w-6 bg-sand-300" />
          <li className={clsx('flex items-center gap-1.5', step === 'pay' && 'text-sage-700')}><span className={clsx('grid h-5 w-5 place-items-center rounded-full text-[11px]', step === 'pay' ? 'bg-sage-700 text-white' : 'bg-sand-200 text-ink-700')}>2</span> Pay</li>
        </ol>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-7">
          {step === 'details' ? (
            <>
              {kind === 'intro' && (
                <p className="rounded-2xl bg-sage-50 p-4 text-sm text-ink-700">
                  A relaxed 15 minutes to ask questions and see how {firstName(t.name)} works. No payment, no commitment. One free intro per therapist.
                </p>
              )}
              {switchFree && (
                <p className="flex items-center gap-2 rounded-2xl bg-sage-50 p-4 text-sm text-ink-700"><Gift size={18} className="shrink-0 text-sage-700" /> Your first session with {firstName(t.name)} is on us, because you switched therapist.</p>
              )}
              <section>
                <h2 className="mb-3 font-semibold">Pick a time <span className="text-sm font-normal text-ink-500">(IST)</span></h2>
                <SlotPicker therapistId={t.id} value={slot} onChange={setSlot} />
              </section>

              <section>
                <h2 className="mb-3 font-semibold">How would you like to talk?</h2>
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Session mode">
                  {MODES.filter((m) => kind === 'session' || m.id !== 'chat').map(({ id: m, note }) => {
                    const Icon = MODE_ICON[m]
                    return (
                      <button
                        key={m} role="radio" aria-checked={mode === m} onClick={() => setMode(m)}
                        className={clsx('flex flex-col items-center gap-1 rounded-2xl p-4 ring-1 transition-colors',
                          mode === m ? 'bg-sage-50 ring-2 ring-sage-500' : 'bg-surface ring-sand-200 hover:ring-sand-300')}
                      >
                        <Icon size={22} className={mode === m ? 'text-sage-700' : 'text-ink-500'} />
                        <span className="font-semibold text-ink-900">{MODE_LABEL[m]}</span>
                        <span className="text-center text-[11px] text-ink-500">{note}</span>
                      </button>
                    )
                  })}
                </div>
              </section>

              {!free && (
                <section>
                  <h2 className="mb-3 font-semibold">Pay with</h2>
                  <div className="space-y-2">
                    {me.entry === 'work' && (
                      <PayOption sel={method === 'credits'} onClick={() => setMethod('credits')} icon={Briefcase} disabled={me.credits === 0}
                        title={`Employer credits \u00B7 ${me.credits} left`} sub="Your employer sees only total usage, never your name or therapist." />
                    )}
                    <PayOption sel={method === 'upi'} onClick={() => setMethod('upi')} icon={Smartphone} title="UPI" sub="Google Pay, PhonePe, Paytm, BHIM" />
                    <PayOption sel={method === 'card'} onClick={() => setMethod('card')} icon={CreditCard} title="Card" sub={'Saved HDFC Visa \u2022\u2022\u2022\u2022 4821'} />
                  </div>
                </section>
              )}
            </>
          ) : (
            <section>
              {method === 'upi' ? (
                <>
                  <h2 className="mb-3 font-semibold">Choose your UPI app</h2>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="UPI app">
                    {UPI_APPS.map((a) => (
                      <button
                        key={a.id} role="radio" aria-checked={upiApp === a.id} onClick={() => setUpiApp(a.id)}
                        className={clsx('flex flex-col items-center gap-2 rounded-2xl p-4 ring-1 transition-colors', upiApp === a.id ? 'bg-sage-50 ring-2 ring-sage-500' : 'bg-surface ring-sand-200 hover:ring-sand-300')}
                      >
                        <span className="grid h-11 w-11 place-items-center rounded-full text-sm font-bold" style={{ background: a.bg, color: a.fg }}>{a.short}</span>
                        <span className="text-sm font-semibold text-ink-900">{a.name}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-sm text-ink-500">You&rsquo;ll get a request for {rupees(t.price)} from <b className="text-ink-700">kindred.care@hdfcbank</b>. Approve it in the app.</p>
                </>
              ) : (
                <>
                  <h2 className="mb-3 font-semibold">Card</h2>
                  <div className="rounded-2xl bg-gradient-to-br from-ink-900 to-ink-700 p-5 text-white shadow-lift sm:max-w-sm">
                    <p className="text-xs uppercase tracking-widest text-white/70">HDFC Bank &middot; Visa</p>
                    <p className="mt-6 font-mono text-lg tracking-widest">&bull;&bull;&bull;&bull; &bull;&bull;&bull;&bull; &bull;&bull;&bull;&bull; 4821</p>
                    <p className="mt-3 text-xs text-white/70">Expires 09/28</p>
                  </div>
                  <p className="mt-3 text-sm text-ink-500">You&rsquo;ll confirm with a one-time password from your bank.</p>
                </>
              )}
              <p className="mt-6 flex items-center gap-1.5 text-xs text-ink-500"><Lock size={13} /> Payments are processed by a PCI-DSS certified partner. We never see your PIN.</p>
              <button
                onClick={() => setFailNext((f) => !f)} aria-pressed={failNext}
                className={clsx('mt-4 rounded-full border border-dashed px-3 py-1 text-xs font-semibold', failNext ? 'border-clay-500 bg-clay-50 text-clay-700' : 'border-sand-300 text-ink-500 hover:text-ink-900')}
              >
                Demo only: {failNext ? 'next payment will fail (tap to undo)' : 'simulate a failed payment'}
              </button>
            </section>
          )}
        </div>

        <div>
          <Card className="p-5 lg:sticky lg:top-24">
            <div className="flex items-center gap-3">
              <Avatar name={t.name} hue={t.hue} size={48} />
              <div className="min-w-0"><p className="truncate font-semibold">{t.name}</p><p className="truncate text-sm text-ink-500">{t.title}</p></div>
            </div>
            <dl className="mt-5 space-y-2 text-sm">
              <SummaryRow k="When" v={slot ? fmtDayTime(slot) : 'Choose a time'} muted={!slot} />
              <SummaryRow k="Mode" v={MODE_LABEL[mode]} />
              <SummaryRow k="Duration" v={`${duration} minutes`} />
              {me.entry === 'family' && <SummaryRow k="For" v={me.childName || 'Your child'} />}
              {step === 'pay' && <SummaryRow k="Method" v={method === 'upi' ? UPI_APPS.find((a) => a.id === upiApp)!.name : 'Card \u2022\u2022\u2022\u2022 4821'} />}
              <div className="border-t border-sand-200 pt-3">
                <SummaryRow k="Total" v={total} strong />
                {switchFree && <p className="mt-1 text-right text-xs text-sage-700">{rupees(t.price)} waived</p>}
              </div>
            </dl>
            <Button block size="lg" className="mt-5 hidden lg:flex" disabled={primary.disabled} onClick={primary.onClick}>
              {busy && <LoaderCircle size={18} className="animate-spin" />} {primary.label}
            </Button>
            <p className="mt-3 flex items-center justify-center gap-1 text-xs text-ink-500"><ShieldCheck size={13} /> Free changes up to 12 hours before</p>
          </Card>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-[61px] z-20 border-t border-sand-200 bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ink-900">{total}</p>
            <p className="truncate text-xs text-ink-500">{slot ? fmtDayTime(slot) : 'No time picked yet'}</p>
          </div>
          <Button disabled={primary.disabled} onClick={primary.onClick}>
            {busy && <LoaderCircle size={16} className="animate-spin" />} {primary.label}
          </Button>
        </div>
      </div>

      <PaymentOverlay
        state={pay} amount={t.price} app={method === 'upi' ? UPI_APPS.find((a) => a.id === upiApp)!.name : 'your bank'}
        onRetry={startPayment} onChange={() => setPay(null)}
      />
    </div>
  )
}

function PaymentOverlay({ state, amount, app, onRetry, onChange }: { state: PayState; amount: number; app: string; onRetry: () => void; onChange: () => void }) {
  return (
    <AnimatePresence>
      {state && (
        <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-ink-900/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div
            role="alertdialog" aria-modal="true" aria-live="assertive"
            initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
            className="w-full max-w-sm rounded-3xl bg-surface p-7 text-center shadow-lift"
          >
            {state === 'waiting' && (
              <>
                <div className="relative mx-auto h-16 w-16">
                  <span className="animate-pulse-ring absolute inset-0 rounded-full bg-sage-100" />
                  <span className="relative grid h-16 w-16 place-items-center rounded-full bg-sage-50 text-sage-700"><LoaderCircle size={28} className="animate-spin" /></span>
                </div>
                <p className="mt-5 font-serif text-2xl text-ink-900">Waiting for payment&hellip;</p>
                <p className="mt-2 text-sm text-ink-500">Approve {rupees(amount)} in {app}. Don&rsquo;t close this screen.</p>
                <motion.div className="mx-auto mt-5 h-1 w-40 overflow-hidden rounded-full bg-sand-200">
                  <motion.span className="block h-full bg-sage-500" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 2, ease: 'linear' }} />
                </motion.div>
              </>
            )}
            {state === 'success' && (
              <>
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-sage-500 text-white">
                  <Check size={30} strokeWidth={2.5} />
                </motion.span>
                <p className="mt-5 font-serif text-2xl text-ink-900">Payment received</p>
                <p className="mt-2 text-sm text-ink-500">{rupees(amount)} paid. Confirming your booking&hellip;</p>
              </>
            )}
            {state === 'failed' && (
              <>
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-danger-soft text-danger"><CircleX size={30} /></span>
                <p className="mt-5 font-serif text-2xl text-ink-900">Payment failed</p>
                <p className="mt-2 text-sm text-ink-500">{app} declined the request. No money was taken. Your time is held for 10 more minutes.</p>
                <div className="mt-6 space-y-2">
                  <Button block onClick={onRetry} data-autofocus>Try again</Button>
                  <Button block variant="ghost" onClick={onChange}>Use another method</Button>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function PayOption({ sel, onClick, icon: Icon, title, sub, disabled }: {
  sel: boolean; onClick: () => void; icon: typeof Smartphone; title: string; sub: string; disabled?: boolean
}) {
  return (
    <button
      role="radio" aria-checked={sel} disabled={disabled} onClick={onClick}
      className={cn('flex w-full items-center gap-3 rounded-2xl p-4 text-left ring-1 transition-colors disabled:opacity-40',
        sel ? 'bg-sage-50 ring-2 ring-sage-500' : 'bg-surface ring-sand-200 hover:ring-sand-300')}
    >
      <Icon size={20} className="shrink-0 text-ink-500" />
      <span className="min-w-0 flex-1"><span className="block font-semibold text-ink-900">{title}</span><span className="text-xs text-ink-500">{sub}</span></span>
      <span className={cn('h-5 w-5 shrink-0 rounded-full ring-2', sel ? 'bg-sage-500 shadow-[inset_0_0_0_3px_white] ring-sage-500' : 'ring-sand-300')} />
    </button>
  )
}

function SummaryRow({ k, v, strong, muted }: { k: string; v: string; strong?: boolean; muted?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-500">{k}</dt>
      <dd className={clsx('text-right', strong ? 'text-lg font-semibold text-ink-900' : muted ? 'text-ink-500' : 'text-ink-900')}>{v}</dd>
    </div>
  )
}
