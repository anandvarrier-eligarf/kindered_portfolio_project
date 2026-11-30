import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExternalLink, LogOut, Pause, Play, Quote, Star } from 'lucide-react'
import { delay, useDb } from '../../backend/db'
import { CONCERNS } from '../../data/concerns'
import { Avatar, Button, cn, rupees, TherapistBadge, VerifiedTick } from '../../components/ui'
import { Confirm, PageHeader, Panel, Spinner, Toggle, useAuth, useLocalState, useToast } from './kit'
import { myTherapist, setPracticeStatus } from './actions'
import { tint } from '../../theme/tone'

const PREFS = [
  { key: 'bookings', label: 'New bookings and reschedules', sub: 'When a client books, moves or cancels.' },
  { key: 'messages', label: 'Client messages', sub: 'Batched every 15 minutes during working hours.' },
  { key: 'notes', label: 'Unsigned note reminders', sub: '24 h and 44 h after a session.' },
  { key: 'digest', label: 'Daily summary at 8 AM', sub: 'Your day, notes due and new clients.' },
  { key: 'payouts', label: 'Payouts', sub: 'When a payout is sent to your bank.' },
] as const

const CHANNELS = ['Email', 'SMS', 'WhatsApp', 'Push'] as const

export function SettingsPage() {
  const db = useDb()
  const t = myTherapist(db)
  const toast = useToast()
  const nav = useNavigate()
  const { setSignedIn } = useAuth()
  const status = db.therapistStatus[t.id] ?? 'active'
  const [confirm, setConfirm] = useState(false)
  const [prefs, setPrefs] = useLocalState<Record<string, boolean>>(`kindred.therapist.prefs.${t.id}`, { bookings: true, messages: true, notes: true, digest: false, payouts: true })
  const [channels, setChannels] = useLocalState<string[]>(`kindred.therapist.channels.${t.id}`, ['Email', 'Push'])
  const [signingOut, setSigningOut] = useState(false)
  const av = db.availability.find((a) => a.therapistId === t.id)

  return (
    <div>
      <PageHeader title="Settings" sub="Your public profile, practice status and notifications." />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-5">
          <Panel title="Practice status">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                  <span className={cn('h-2.5 w-2.5 rounded-full', status === 'paused' ? 'bg-warning' : status === 'suspended' ? 'bg-danger' : 'bg-success')} />
                  {status === 'paused' ? 'Paused' : status === 'suspended' ? 'Suspended by admin' : 'Active'}
                </p>
                <p className="mt-1 max-w-md text-sm text-ink-500">
                  {status === 'paused' ? 'You\u2019re hidden from matching and clients can\u2019t book new sessions. Existing bookings stay as they are.' : 'Clients can find and book you. Pause if you need a break; existing sessions are kept.'}
                </p>
              </div>
              <Button size="sm" variant={status === 'paused' ? 'primary' : 'secondary'} disabled={status === 'suspended'} onClick={() => setConfirm(true)}>
                {status === 'paused' ? <><Play size={14} /> Resume practice</> : <><Pause size={14} /> Pause practice</>}
              </Button>
            </div>
          </Panel>

          <Panel title="Notifications">
            <ul className="divide-y divide-sand-100">
              {PREFS.map((p) => (
                <li key={p.key} className="flex items-center justify-between gap-4 py-2.5 first:pt-0">
                  <div className="min-w-0"><p className="text-sm font-medium text-ink-900">{p.label}</p><p className="text-xs text-ink-500">{p.sub}</p></div>
                  <Toggle label={p.label} on={!!prefs[p.key]} onChange={(v) => { setPrefs({ ...prefs, [p.key]: v }); toast(`${p.label}: ${v ? 'on' : 'off'}`) }} />
                </li>
              ))}
              <li className="flex items-center justify-between gap-4 py-2.5">
                <div className="min-w-0"><p className="text-sm font-medium text-ink-900">Safety flags on your clients</p><p className="text-xs text-ink-500">Always on. Sent on every channel.</p></div>
                <Toggle label="Safety flags" on onChange={() => toast('Safety alerts can\u2019t be turned off', { tone: 'info' })} />
              </li>
            </ul>
            <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-ink-500">Channels</p>
            <div className="flex flex-wrap gap-1.5">
              {CHANNELS.map((ch) => {
                const on = channels.includes(ch)
                return (
                  <button key={ch} aria-pressed={on} onClick={() => {
                    const next = on ? channels.filter((x) => x !== ch) : [...channels, ch]
                    if (!next.length) { toast('Keep at least one channel on', { tone: 'error' }); return }
                    setChannels(next); toast(`${ch} ${on ? 'off' : 'on'}`)
                  }}
                    className={cn('rounded-full px-3 py-1.5 text-sm font-medium ring-1 transition-colors', on ? 'bg-sage-700 text-white ring-sage-700' : 'bg-surface text-ink-700 ring-sand-300 hover:bg-sand-50')}>{ch}</button>
                )
              })}
            </div>
            <p className="mt-3 text-xs text-ink-500">Notification text never includes client names or details, in line with DPDP data-minimisation.</p>
          </Panel>

          <Panel title="Account">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {[['Registration', t.registration], ['Qualification', t.qualification], ['Session price', `${rupees(t.price)} · you keep ${rupees(Math.round(t.price * 0.75))}`], ['Base city', `${t.city} · IST`]].map(([k, v]) => (
                <div key={k}><dt className="text-xs text-ink-500">{k}</dt><dd className="font-medium text-ink-900">{v}</dd></div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-ink-500">To change your registration, qualification or price band, contact clinical operations. Changes need re-verification.</p>
            <div className="mt-4 border-t border-sand-200 pt-4">
              <Button size="sm" variant="secondary" disabled={signingOut} onClick={async () => {
                setSigningOut(true); await delay(500); setSignedIn(false); nav('/therapist/login'); toast('Signed out', { tone: 'info' })
              }}>{signingOut ? <Spinner /> : <LogOut size={14} />} Sign out</Button>
            </div>
          </Panel>
        </div>

        <div className="min-w-0">
          <div className="lg:sticky lg:top-2">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[13px] font-semibold uppercase tracking-wide text-ink-500">How clients see you</p>
              <a href={`/app/therapist/${t.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-sage-700 hover:underline">Open in client app <ExternalLink size={12} /></a>
            </div>
            <article className="overflow-hidden rounded-2xl bg-surface shadow-soft ring-1 ring-sand-200">
              <div className="h-16" style={{ background: `linear-gradient(120deg, ${tint(t.hue, 40, 90)}, ${tint(t.hue + 40, 35, 84)})` }} />
              <div className="-mt-8 px-5 pb-5">
                <Avatar name={t.name} hue={t.hue} size={64} className="ring-4 ring-surface" />
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <h2 className="font-serif text-xl text-ink-900">{t.name}</h2>
                  <VerifiedTick />
                </div>
                <p className="text-sm text-ink-500">{t.title} · {t.pronouns} · {t.yearsExp} yrs</p>
                <p className="mt-1 flex items-center gap-1 text-sm text-ink-700"><Star size={14} className="fill-family text-family" /> {t.rating} <span className="text-ink-500">({t.reviews} reviews)</span></p>
                {t.badges.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{t.badges.map((b) => <TherapistBadge key={b} kind={b} />)}</div>}
                <p className="mt-3 text-sm leading-relaxed text-ink-700">{t.bio}</p>
                <p className="mt-3 flex gap-2 rounded-xl bg-sand-50 px-3 py-2.5 font-serif text-[15px] italic text-ink-700"><Quote size={16} className="mt-0.5 shrink-0 text-ink-300" />{t.inTheirWords}</p>
                <dl className="mt-4 space-y-2 text-sm">
                  <div><dt className="text-xs text-ink-500">Works with</dt><dd className="text-ink-900">{t.concerns.map((k) => CONCERNS[k].label).join(', ')}</dd></div>
                  <div><dt className="text-xs text-ink-500">Approaches</dt><dd className="text-ink-900">{t.approaches.join(', ')}</dd></div>
                  <div><dt className="text-xs text-ink-500">Languages</dt><dd className="text-ink-900">{t.languages.join(', ')}</dd></div>
                </dl>
                <div className="mt-4 flex items-center justify-between border-t border-sand-200 pt-3">
                  <span className="text-lg font-semibold text-ink-900">{rupees(t.price)}<span className="text-sm font-normal text-ink-500"> / 50 min</span></span>
                  <span className={cn('rounded-full px-2.5 py-1 text-xs font-semibold', status !== 'active' ? 'bg-family-soft text-[#7a4f10]' : av?.acceptingNew ? 'bg-sage-50 text-sage-700' : 'bg-sand-100 text-ink-700')}>
                    {status !== 'active' ? 'Not taking bookings' : av?.acceptingNew ? 'Accepting new clients' : 'Existing clients only'}
                  </span>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>

      <Confirm open={confirm} onClose={() => setConfirm(false)} danger={status !== 'paused'}
        title={status === 'paused' ? 'Resume your practice?' : 'Pause your practice?'}
        body={status === 'paused' ? 'You\u2019ll appear in matches again and clients can book your open hours.' : 'New clients won\u2019t see you and no new sessions can be booked. Your existing sessions stay booked; cancel them from Schedule if needed.'}
        confirmLabel={status === 'paused' ? 'Resume' : 'Pause practice'}
        onConfirm={async () => {
          await delay(700)
          const next = status === 'paused' ? 'active' : 'paused'
          setPracticeStatus(t.id, next)
          setConfirm(false)
          toast(next === 'paused' ? 'Practice paused' : 'Welcome back. Your practice is live.')
        }} />
    </div>
  )
}
