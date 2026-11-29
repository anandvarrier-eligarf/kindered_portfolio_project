import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Archive, ArrowLeft, CircleCheck, ClipboardList, Inbox, Lock, NotebookPen, Search, Send, Sparkles } from 'lucide-react'
import { delay, useDb } from '../../backend/db'
import { fmtAgo, fmtDay, fmtTime } from '../../backend/time'
import type { Booking, Client, Note } from '../../backend/types'
import { Button, cn } from '../../components/ui'
import { ClientAvatar, Confirm, Empty, inputCls, PageHeader, Pill, Segmented, Spinner, textareaCls, useNow, useToast } from './kit'
import { bookingEnd, clientLabel, myTherapist, NOTE_SLA_HOURS, saveNote, shareSummary, shortName, signNote } from './actions'
import { draftSummary } from './copilot'
import { HomeworkDialog, SoapFields, type Soap } from './shared'

function slaChip(hoursLeft: number) {
  if (hoursLeft < 0) return <Pill tone="danger">Overdue {Math.abs(hoursLeft)} h</Pill>
  if (hoursLeft < 12) return <Pill tone="warning">Sign within {hoursLeft} h</Pill>
  return <Pill>Sign within {hoursLeft} h</Pill>
}

export function NotesPage() {
  const db = useDb()
  const nav = useNavigate()
  const t = myTherapist(db)
  const nowMs = useNow(60_000)
  const [tab, setTab] = useState<'inbox' | 'signed'>('inbox')
  const [q, setQ] = useState('')

  const { inbox, signed } = useMemo(() => {
    const byId = new Map(db.bookings.map((b) => [b.id, b]))
    const mine = db.notes.filter((n) => n.therapistId === t.id).map((n) => ({ n, b: byId.get(n.bookingId), c: db.clients.find((c) => c.id === n.clientId) }))
      .filter((x) => x.b && x.c) as { n: Note; b: Booking; c: Client }[]
    return {
      inbox: mine.filter((x) => !x.n.signedAt).sort((a, b) => a.b.start.localeCompare(b.b.start)),
      signed: mine.filter((x) => x.n.signedAt).sort((a, b) => (b.n.signedAt ?? '').localeCompare(a.n.signedAt ?? '')),
    }
  }, [db, t.id])

  const s = q.trim().toLowerCase()
  const list = (tab === 'inbox' ? inbox : signed).filter((x) => !s || `${clientLabel(x.c)} ${x.n.subjective} ${x.n.plan}`.toLowerCase().includes(s))

  return (
    <div>
      <PageHeader title="Notes" sub={inbox.length ? `${inbox.length} to sign · sign within ${NOTE_SLA_HOURS} hours of a session` : 'Everything is signed'}
        actions={<Segmented value={tab} onChange={setTab} options={[{ value: 'inbox', label: <span className="inline-flex items-center gap-1.5"><Inbox size={14} /> To sign <span className="rounded-full bg-clay-100 px-1.5 text-[11px] text-clay-700">{inbox.length}</span></span> }, { value: 'signed', label: <span className="inline-flex items-center gap-1.5"><Archive size={14} /> Signed</span> }]} />} />
      {tab === 'signed' && (
        <div className="relative mb-3 sm:w-72">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search signed notes" aria-label="Search signed notes" className={cn(inputCls, 'pl-9')} />
        </div>
      )}
      <div className="overflow-hidden rounded-xl bg-surface ring-1 ring-sand-200">
        {list.length === 0 ? (
          tab === 'inbox'
            ? <Empty icon={<CircleCheck size={18} />} title="Inbox zero" body="Notes from completed sessions land here until you sign them." />
            : <Empty icon={<Archive size={18} />} title={s ? 'No signed notes match' : 'No signed notes yet'} />
        ) : (
          <ul className="divide-y divide-sand-100">
            {list.slice(0, tab === 'signed' ? 60 : undefined).map(({ n, b, c }) => {
              const hoursLeft = Math.round((bookingEnd(b) + NOTE_SLA_HOURS * 3600000 - nowMs) / 3600000)
              const empty = !(n.subjective || n.objective || n.assessment || n.plan)
              return (
                <li key={n.id}>
                  <button onClick={() => nav(`/therapist/notes/${n.id}`)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-sand-50">
                    <ClientAvatar c={c} size={34} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="truncate font-semibold text-ink-900">{shortName(c)}</span>
                        <span className="text-xs text-ink-500">{fmtDay(b.start)}, {fmtTime(b.start)}</span>
                        {n.aiDrafted && <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-pride"><Sparkles size={11} /> AI draft</span>}
                      </div>
                      <p className="truncate text-sm text-ink-500">{empty ? 'Not started' : n.subjective}</p>
                    </div>
                    {tab === 'inbox' ? slaChip(hoursLeft) : <span className="hidden shrink-0 items-center gap-1 text-xs text-ink-500 sm:inline-flex"><Lock size={12} /> Signed {fmtAgo(n.signedAt!)}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

export function NoteEditorPage() {
  const { noteId } = useParams()
  const db = useDb()
  const nav = useNavigate()
  const toast = useToast()
  const n = db.notes.find((x) => x.id === noteId)
  const b = n ? db.bookings.find((x) => x.id === n.bookingId) : undefined
  const c = n ? db.clients.find((x) => x.id === n.clientId) : undefined
  const [soap, setSoap] = useState<Soap>({ subjective: '', objective: '', assessment: '', plan: '' })
  const [summary, setSummary] = useState('')
  const [saved, setSaved] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [confirm, setConfirm] = useState(false)
  const [hw, setHw] = useState(false)
  const [sharing, setSharing] = useState(false)

  useEffect(() => {
    if (!n) return
    setSoap({ subjective: n.subjective, objective: n.objective, assessment: n.assessment, plan: n.plan })
    setSummary(n.sharedSummary ?? '')
    setSaved('idle')
  }, [noteId]) // eslint-disable-line react-hooks/exhaustive-deps

  const locked = !!n?.signedAt
  useEffect(() => {
    if (!n || !b || locked) return
    if (soap.subjective === n.subjective && soap.objective === n.objective && soap.assessment === n.assessment && soap.plan === n.plan) return
    setSaved('saving')
    const id = setTimeout(() => { saveNote(b.id, soap); setSaved('saved') }, 700)
    return () => clearTimeout(id)
  }, [soap]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!n || !b || !c) return <Empty icon={<NotebookPen size={18} />} title="Note not found" action={<Button size="sm" variant="secondary" onClick={() => nav('/therapist/notes')}>Back to notes</Button>} />

  const hoursLeft = Math.round((bookingEnd(b) + NOTE_SLA_HOURS * 3600000 - Date.now()) / 3600000)
  const empty = !Object.values(soap).some((v) => v.trim())
  const ctx = {
    client: c, booking: b,
    homework: db.homework.filter((h) => h.clientId === c.id && h.therapistId === n.therapistId),
    assessments: db.assessments.filter((a) => a.clientId === c.id && a.shared),
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/therapist/notes" className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-ink-500 hover:text-ink-900"><ArrowLeft size={15} /> Notes</Link>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <ClientAvatar c={c} size={44} />
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-xl text-ink-900 sm:text-2xl"><Link to={`/therapist/clients/${c.id}`} className="hover:text-sage-700">{clientLabel(c)}</Link></h1>
          <p className="text-sm text-ink-500">Session {fmtDay(b.start)}, {fmtTime(b.start)} · {b.mode} · {b.durationMin} min</p>
        </div>
        {locked ? <Pill tone="sage"><Lock size={11} /> Signed {fmtDay(n.signedAt!)}, {fmtTime(n.signedAt!)}</Pill> : slaChip(hoursLeft)}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-ink-500">
        {n.aiDrafted && <span className="inline-flex items-center gap-1 rounded-full bg-pride-soft px-2 py-0.5 font-semibold text-pride"><Sparkles size={11} /> Drafted with co-pilot · client consent {n.aiConsent ? 'recorded' : 'not recorded'}</span>}
        {!locked && <span>{saved === 'saving' ? 'Saving…' : saved === 'saved' ? 'All changes saved' : `Last edited ${fmtAgo(n.updatedAt)}`}</span>}
      </div>

      <SoapFields value={soap} onChange={(k, v) => setSoap((x) => ({ ...x, [k]: v }))} readOnly={locked} ai={n.aiDrafted && !locked} />

      {!locked && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" disabled={empty} onClick={() => setConfirm(true)}><Lock size={14} /> Sign &amp; lock</Button>
          <Button size="sm" variant="secondary" onClick={() => setHw(true)}><ClipboardList size={14} /> Assign homework</Button>
        </div>
      )}

      <section className="mt-6 rounded-xl bg-surface p-4 ring-1 ring-sand-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-ink-900">Client-facing summary</p>
          <button onClick={() => setSummary(draftSummary(ctx))} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-pride hover:bg-pride-soft"><Sparkles size={12} /> Suggest plain-language version</button>
        </div>
        <p className="mt-0.5 text-xs text-ink-500">Visible to the client{c.entry === 'family' ? ` (and the parent only if ${c.childName} agrees)` : ''}. Keep it warm and free of clinical terms.</p>
        <textarea aria-label="Client-facing summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} className={cn(textareaCls, 'mt-2')} placeholder="What you covered and what to try next." />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-xs">{n.sharedSummary && n.sharedSummary === summary && <span className="inline-flex items-center gap-1 text-success"><CircleCheck size={12} /> Shared with client</span>}</span>
          <Button size="sm" variant="secondary" disabled={!summary.trim() || summary === n.sharedSummary || sharing} onClick={async () => {
            setSharing(true); await delay(600); shareSummary(n.id, summary.trim()); setSharing(false); toast('Summary shared with the client')
          }}>{sharing ? <Spinner /> : <Send size={14} />} Share</Button>
        </div>
      </section>

      <Confirm open={confirm} onClose={() => setConfirm(false)} title="Sign and lock this note?" confirmLabel="Sign & lock"
        body="Signed notes become part of the clinical record and can't be edited."
        onConfirm={async () => {
          await delay(600)
          saveNote(b.id, soap)
          signNote(n.id)
          setConfirm(false)
          toast('Note signed and locked')
          const next = db.notes.filter((x) => x.therapistId === n.therapistId && !x.signedAt && x.id !== n.id)
            .map((x) => ({ x, b: db.bookings.find((y) => y.id === x.bookingId) })).filter((y) => y.b).sort((p, q) => p.b!.start.localeCompare(q.b!.start))[0]
          if (next) nav(`/therapist/notes/${next.x.id}`)
          else nav('/therapist/notes')
        }}>
        {n.aiDrafted && <p className="rounded-lg bg-pride-soft/60 px-3 py-2 text-sm text-ink-700">This note was drafted with the co-pilot. Signing confirms you reviewed every section.</p>}
      </Confirm>
      <HomeworkDialog open={hw} onClose={() => setHw(false)} clientId={c.id} therapistId={n.therapistId} />
    </div>
  )
}
