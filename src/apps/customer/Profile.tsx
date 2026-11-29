import clsx from 'clsx'
import { useNavigate } from 'react-router-dom'
import { Baby, Bell, Download, EyeOff, Languages, LogOut, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react'
import { Button, Card } from '../../components/ui'
import { useStore } from './store'

const ENTRY_LABEL = { direct: 'For me', family: 'For my child', campus: 'Student', work: 'Through my workplace', pride: 'Queer-affirming care' }

export function Profile() {
  const { profile, updateProfile, reset } = useStore()
  const nav = useNavigate()

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl text-ink-900">Profile</h1>

      <Card className="flex items-center gap-4 p-5">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-sage-100 font-serif text-2xl text-sage-700">{(profile.name || '?').slice(0, 1)}</span>
        <div className="flex-1">
          <p className="font-semibold text-ink-900">{profile.name || 'Guest'} {profile.pronouns && <span className="font-normal text-ink-500">({profile.pronouns})</span>}</p>
          <p className="text-sm text-ink-500">{ENTRY_LABEL[profile.entry]}</p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => nav('/app/welcome')}>Edit</Button>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Privacy & safety</h2>
          <Card className="divide-y divide-sand-200">
            <Toggle
              icon={EyeOff} title="Discreet mode" on={profile.discreet} onChange={(v) => updateProfile({ discreet: v })}
              sub={'Shows the app as \u201CDaily Notes\u201D and keeps notifications neutral, e.g. \u201CReminder at 7 PM\u201D.'}
            />
            <Row icon={Bell} title="Notification text" sub={profile.discreet ? '\u201CYou have a reminder\u201D' : '\u201CYour session with Arjun is in 1 hour\u201D'} />
            <Row icon={ShieldCheck} title="Who can see my data" sub="Only the therapist you book. Never your employer, college or anyone else." />
          </Card>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Preferences</h2>
          <Card className="divide-y divide-sand-200">
            <Row icon={Languages} title="Languages" sub={profile.languages.join(', ')} />
            {profile.entry === 'family' && (
              <Row icon={Baby} title={`${profile.childName || 'Child'}, ${profile.childAge ?? ''}`}
                sub={profile.consentGiven ? 'Parental consent given \u00B7 Verification pending' : 'Consent needed'} />
            )}
          </Card>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Your data (DPDP Act rights)</h2>
        <Card className="divide-y divide-sand-200">
          <Row icon={Download} title="Download my data" sub="Get a copy of everything we store about you" />
          <Row icon={Trash2} title="Delete my account" sub="Permanently erase your data within 30 days" danger />
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => { reset(); nav('/app/welcome') }}><RotateCcw size={16} /> Restart demo</Button>
        <Button variant="ghost" onClick={() => nav('/')}><LogOut size={16} /> Back to portfolio hub</Button>
      </div>
    </div>
  )
}

function Row({ icon: Icon, title, sub, danger }: { icon: typeof Bell; title: string; sub: string; danger?: boolean }) {
  return (
    <div className="flex items-center gap-3 px-5 py-4">
      <Icon size={18} className={danger ? 'text-danger' : 'text-ink-300'} />
      <div className="flex-1"><p className={clsx('font-medium', danger ? 'text-danger' : 'text-ink-900')}>{title}</p><p className="text-sm text-ink-500">{sub}</p></div>
    </div>
  )
}

function Toggle({ icon: Icon, title, sub, on, onChange }: { icon: typeof Bell; title: string; sub: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 px-5 py-4">
      <Icon size={18} className="text-ink-300" />
      <div className="flex-1"><p className="font-medium text-ink-900">{title}</p><p className="text-sm text-ink-500">{sub}</p></div>
      <button
        role="switch" aria-checked={on} onClick={() => onChange(!on)}
        className={clsx('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-sage-500' : 'bg-sand-300')}
      >
        <span className={clsx('absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all', on ? 'left-6' : 'left-1')} />
      </button>
    </label>
  )
}
