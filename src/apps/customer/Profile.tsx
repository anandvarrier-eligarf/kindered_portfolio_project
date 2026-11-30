import clsx from 'clsx'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Baby, Bell, Briefcase, ChevronRight, ClipboardCheck, ClipboardList, Download, EyeOff, Languages, LoaderCircle, LogOut, NotebookPen,
  ListChecks, Rainbow, RotateCcw, ShieldCheck, Trash2,
} from 'lucide-react'
import { delay, resetDb } from '../../backend/db'
import { Dialog } from '../../components/Dialog'
import { useToast } from '../../components/Toast'
import { Button, Card, Chip } from '../../components/ui'
import { CONCERNS, LANGUAGES } from '../../data/concerns'
import type { Concern, EntryPoint, Language } from '../../data/types'
import { BackLink } from './Layout'
import { downloadMyData, patchMe, upcomingBookings } from './model'
import { ENTRIES, Field, PRONOUNS } from './Onboarding'
import { Switch } from './parts'
import { useStore } from './store'
import { getTherapist } from '../../data/therapists'
import { LookSwitcherInline } from '../../theme/LookSwitcher'

const ENTRY_LABEL: Record<EntryPoint, string> = { direct: 'For me', family: 'For my child', campus: 'Student', work: 'Through my workplace', pride: 'Queer-affirming care' }

export function Profile() {
  const { me, db } = useStore()
  const { toast } = useToast()
  const nav = useNavigate()
  const [del, setDel] = useState(false)
  const [restart, setRestart] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const next = upcomingBookings(db)[0]
  const nt = next ? getTherapist(next.therapistId) : undefined
  const employer = db.employers.find((e) => e.id === me.employerId)

  const verify = async () => {
    setVerifying(true)
    await delay(1400)
    patchMe({ consent: 'verified' })
    setVerifying(false)
    toast({ title: 'Consent verified with DigiLocker', body: `${me.childName || 'Your child'} can now join sessions.` })
  }

  return (
    <div className="space-y-6">
      <LookSwitcherInline className="lg:hidden" />
      <h1 className="font-serif text-3xl text-ink-900">Profile</h1>

      <Card className="flex items-center gap-4 p-5">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-sage-100 font-serif text-2xl text-sage-700">{(me.name || '?').slice(0, 1)}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink-900">{me.name || 'Guest'} {me.pronouns && <span className="font-normal text-ink-500">({me.pronouns})</span>}</p>
          <p className="text-sm text-ink-500">{ENTRY_LABEL[me.entry]}{me.city ? ` \u00B7 ${me.city}` : ''}</p>
        </div>
        <Link to="/app/profile/edit"><Button size="sm" variant="secondary">Edit</Button></Link>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Privacy & safety">
          <ToggleRow
            icon={EyeOff} title="Discreet mode" on={me.discreet}
            onChange={(v) => { patchMe({ discreet: v }); toast({ title: v ? 'Discreet mode on' : 'Discreet mode off', body: v ? 'The app now shows as \u201CDaily Notes\u201D.' : undefined }) }}
            sub={'Shows the app as \u201CDaily Notes\u201D, in the browser tab too, and keeps notifications neutral.'}
          />
          <Row icon={Bell} title="How notifications read" sub={me.discreet ? '\u201CYou have a reminder\u201D' : `\u201CYour session with ${nt ? nt.name.split(' ')[nt.name.startsWith('Dr.') ? 1 : 0] : 'your therapist'} is in 1 hour\u201D`} />
          <Row icon={ShieldCheck} title="Who can see my data" sub={me.entry === 'work' ? 'Only the therapist you book. Your employer sees total usage, never names.' : 'Only the therapist you book. Never your college, employer or anyone else.'} />
        </Section>

        <Section title="Your space">
          <LinkRow to="/app/safety-plan" icon={ClipboardList} title="Safety plan" sub={me.safetyPlan ? 'Ready when you need it' : 'Not made yet \u00B7 about 5 minutes'} />
          <LinkRow to="/app/checkins" icon={ClipboardCheck} title="Check-ins" sub="Mood and anxiety questionnaires" />
          <LinkRow to="/app/journal" icon={NotebookPen} title="Mood & journal" sub="Private notes and your 14-day trend" />
        </Section>

        <Section title="Preferences">
          <Row icon={Languages} title="Languages" sub={me.languages.join(', ')} />
          <Row icon={ListChecks} title="Topics" sub={me.concerns.map((c) => CONCERNS[c].label).join(', ') || 'None yet'} />
          {me.entry === 'family' && (
            <div className="flex items-center gap-3 px-5 py-4">
              <Baby size={18} className="shrink-0 text-ink-300" />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink-900">{me.childName || 'Child'}{me.childAge ? `, ${me.childAge}` : ''}</p>
                <p className="text-sm text-ink-500">{me.consent === 'verified' ? 'Parental consent verified' : me.consent === 'pending' || me.consent === 'given' ? 'Consent given \u00B7 verification pending' : 'Consent needed'}</p>
              </div>
              {me.consent !== 'verified' && (
                <Button size="sm" variant="secondary" disabled={verifying} onClick={verify}>
                  {verifying ? <><LoaderCircle size={14} className="animate-spin" /> Verifying</> : 'Verify'}
                </Button>
              )}
            </div>
          )}
          {me.entry === 'work' && <Row icon={Briefcase} title={employer?.name ?? 'Employer plan'} sub={`${me.credits} session credit${me.credits === 1 ? '' : 's'} left`} />}
        </Section>

        <Section title="Your data (DPDP Act rights)">
          <button onClick={() => { downloadMyData(); toast({ title: 'Your data is downloading', body: 'A JSON file with everything we store about you.' }) }} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-sand-50">
            <Download size={18} className="shrink-0 text-ink-300" />
            <span className="flex-1"><span className="block font-medium text-ink-900">Download my data</span><span className="text-sm text-ink-500">Get a copy of everything we store about you</span></span>
          </button>
          <button onClick={() => setDel(true)} className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-danger-soft/40">
            <Trash2 size={18} className="shrink-0 text-danger" />
            <span className="flex-1"><span className="block font-medium text-danger">Delete my account</span><span className="text-sm text-ink-500">Erase your data. This can&rsquo;t be undone.</span></span>
          </button>
        </Section>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => setRestart(true)}><RotateCcw size={16} /> Restart demo</Button>
        <Button variant="ghost" onClick={() => nav('/')}><LogOut size={16} /> Back to portfolio hub</Button>
      </div>

      <DeleteDialog open={del} onClose={() => setDel(false)} />
      <Dialog
        open={restart} onClose={() => setRestart(false)} size="sm" title="Restart the demo?"
        description="This resets the shared demo data for all four apps (customer, therapist, admin and site) back to the starting state."
        footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setRestart(false)}>Cancel</Button><Button onClick={() => { setRestart(false); resetDb(); nav('/app/welcome', { replace: true }); toast({ title: 'Demo restarted' }) }}>Restart</Button></div>}
      />
    </div>
  )
}

function DeleteDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate()
  const { toast } = useToast()
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const ok = typed.trim().toUpperCase() === 'DELETE'
  const go = async () => {
    setBusy(true)
    await delay(900)
    resetDb()
    setBusy(false)
    onClose()
    nav('/app/welcome', { replace: true })
    toast({ title: 'Your account has been deleted', body: 'Backups are erased within 30 days, as required by the DPDP Act.' })
  }
  return (
    <Dialog
      open={open} onClose={() => { setTyped(''); onClose() }} size="sm" title="Delete your account?"
      description="Your sessions, messages, journal, check-ins and safety plan will be erased. Upcoming sessions are cancelled and refunded where the policy allows."
      footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Keep my account</Button><Button variant="danger" disabled={!ok || busy} onClick={go}>{busy ? 'Deleting\u2026' : 'Delete forever'}</Button></div>}
    >
      <label htmlFor="del-confirm" className="text-sm text-ink-700">Type <b className="font-mono">DELETE</b> to confirm</label>
      <input id="del-confirm" data-autofocus value={typed} onChange={(e) => setTyped(e.target.value)} className="input mt-2 font-mono" autoComplete="off" />
      <p className="mt-3 text-xs text-ink-500">Want a copy first? Use &ldquo;Download my data&rdquo; before deleting.</p>
    </Dialog>
  )
}

export function EditProfile() {
  const { me } = useStore()
  const nav = useNavigate()
  const { toast } = useToast()
  const [name, setName] = useState(me.name)
  const [pronouns, setPronouns] = useState(me.pronouns)
  const [city, setCity] = useState(me.city)
  const [entry, setEntry] = useState<EntryPoint>(me.entry)
  const [langs, setLangs] = useState<Language[]>(me.languages)
  const [concerns, setConcerns] = useState<Concern[]>(me.concerns)
  const [affirming, setAffirming] = useState(me.wantsAffirming)
  const [childName, setChildName] = useState(me.childName ?? '')
  const [childAge, setChildAge] = useState(me.childAge ?? 9)
  const [busy, setBusy] = useState(false)
  const family = entry === 'family'
  const valid = name.trim() && langs.length && concerns.length && (!family || childName.trim())

  const save = async () => {
    setBusy(true)
    await delay(500)
    patchMe({
      name: name.trim(), pronouns, city: city.trim(), entry, languages: langs, concerns, wantsAffirming: entry === 'pride' || affirming,
      childName: family ? childName.trim() : undefined, childAge: family ? childAge : undefined,
      consent: family ? (me.consent === 'not-needed' ? 'pending' : me.consent) : 'not-needed',
    })
    setBusy(false)
    toast({ title: 'Profile updated', body: 'Your matches now reflect these changes.' })
    nav('/app/profile')
  }
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  return (
    <div className="mx-auto max-w-2xl">
      <BackLink to="/app/profile" label="Profile" />
      <h1 className="font-serif text-3xl text-ink-900">Edit profile</h1>
      <div className="mt-6 space-y-6">
        <Card className="space-y-5 p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="ep-name"><input id="ep-name" value={name} onChange={(e) => setName(e.target.value)} className="input" /></Field>
            <Field label="City (optional)" htmlFor="ep-city"><input id="ep-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Pune" className="input" /></Field>
          </div>
          {!family && (
            <Field label="Pronouns">
              <div className="flex flex-wrap gap-2">{PRONOUNS.map((p) => <Chip key={p} selected={pronouns === p} onClick={() => setPronouns(pronouns === p ? '' : p)}>{p}</Chip>)}</div>
            </Field>
          )}
        </Card>

        <Card className="space-y-5 p-5 sm:p-6">
          <Field label="Who is this for?">
            <div className="flex flex-wrap gap-2">{ENTRIES.map((e) => <Chip key={e.id} selected={entry === e.id} onClick={() => setEntry(e.id)}>{e.title}</Chip>)}</div>
          </Field>
          {family && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={'Child\u2019s first name'} htmlFor="ep-child"><input id="ep-child" value={childName} onChange={(e) => setChildName(e.target.value)} className="input" /></Field>
              <Field label={`Age: ${childAge}`} htmlFor="ep-age"><input id="ep-age" type="range" min={5} max={17} value={childAge} onChange={(e) => setChildAge(+e.target.value)} className="mt-3 w-full accent-[var(--color-family)]" /></Field>
            </div>
          )}
          {entry !== 'pride' && !family && (
            <div className="flex items-center gap-3">
              <Rainbow size={18} className="shrink-0 text-pride" />
              <div className="flex-1"><p className="font-medium text-ink-900">Prefer queer-affirmative therapists</p><p className="text-sm text-ink-500">Verified affirming practice is ranked higher</p></div>
              <Switch on={affirming} onChange={setAffirming} label="Prefer queer-affirmative therapists" />
            </div>
          )}
        </Card>

        <Card className="space-y-5 p-5 sm:p-6">
          <Field label="Languages">
            <div className="flex flex-wrap gap-2">{LANGUAGES.map((l) => <Chip key={l} selected={langs.includes(l)} onClick={() => setLangs(toggle(langs, l))}>{l}</Chip>)}</div>
          </Field>
          <Field label="Topics">
            <div className="flex flex-wrap gap-2">
              {(Object.keys(CONCERNS) as Concern[]).filter((c) => family || !['parenting', 'child-behaviour'].includes(c)).map((c) => (
                <Chip key={c} selected={concerns.includes(c)} onClick={() => setConcerns(toggle(concerns, c))}>{CONCERNS[c].label}</Chip>
              ))}
            </div>
          </Field>
        </Card>
      </div>
      <div className="sticky bottom-[61px] z-10 -mx-4 mt-6 flex gap-3 border-t border-sand-200 bg-canvas/95 px-4 py-3 backdrop-blur lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0">
        <Button variant="secondary" onClick={() => nav('/app/profile')}>Cancel</Button>
        <Button className="flex-1 sm:flex-none" disabled={!valid || busy} onClick={save}>{busy ? 'Saving\u2026' : 'Save changes'}</Button>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">{title}</h2>
      <Card className="divide-y divide-sand-200 overflow-hidden">{children}</Card>
    </div>
  )
}

function Row({ icon: Icon, title, sub }: { icon: typeof Bell; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-3 px-5 py-4">
      <Icon size={18} className="shrink-0 text-ink-300" />
      <div className="min-w-0 flex-1"><p className="font-medium text-ink-900">{title}</p><p className="text-sm text-ink-500">{sub}</p></div>
    </div>
  )
}

function LinkRow({ to, icon: Icon, title, sub }: { to: string; icon: typeof Bell; title: string; sub: string }) {
  return (
    <Link to={to} className={clsx('flex items-center gap-3 px-5 py-4 hover:bg-sand-50')}>
      <Icon size={18} className="shrink-0 text-ink-300" />
      <div className="min-w-0 flex-1"><p className="font-medium text-ink-900">{title}</p><p className="text-sm text-ink-500">{sub}</p></div>
      <ChevronRight size={18} className="text-ink-300" />
    </Link>
  )
}

function ToggleRow({ icon: Icon, title, sub, on, onChange }: { icon: typeof Bell; title: string; sub: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-3 px-5 py-4">
      <Icon size={18} className="shrink-0 text-ink-300" />
      <div className="min-w-0 flex-1"><p className="font-medium text-ink-900">{title}</p><p className="text-sm text-ink-500">{sub}</p></div>
      <Switch on={on} onChange={onChange} label={title} />
    </div>
  )
}
