import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft, Captions, CircleCheck, ClipboardList, Lock, Mic, MicOff, Pause, PhoneOff, Play, Send, ShieldAlert, ShieldCheck, Sparkles,
  TriangleAlert, Video, VideoOff, WandSparkles,
} from 'lucide-react'
import { delay, useDb } from '../../backend/db'
import { fmtDay, fmtTime } from '../../backend/time'
import { CONCERNS } from '../../data/concerns'
import { Button, cn } from '../../components/ui'
import { ClientAvatar, Confirm, Empty, Pill, RISK_META, Spinner, textareaCls, Toggle, useToast } from './kit'
import {
  clientLabel, flagFromSession, myTherapist, nextSessionFor, noteForBooking, openCrisisFor, saveNote, setBookingStatus, shareSummary, signNote,
} from './actions'
import {
  buildTranscript, draftSection, draftSummary, findRisk, riskSegments, SECTIONS, severityBand, type Ctx, type Section,
} from './copilot'
import { HomeworkDialog, SoapFields, type Soap } from './shared'

type Phase = 'consent' | 'live' | 'review' | 'manual'
const EMPTY: Soap = { subjective: '', objective: '', assessment: '', plan: '' }

export function TherapistSessionRoom() {
  const { bookingId } = useParams()
  const [params] = useSearchParams()
  const demo = params.get('demo') === '1'
  const db = useDb()
  const nav = useNavigate()
  const toast = useToast()
  const t = myTherapist(db)
  const b = db.bookings.find((x) => x.id === bookingId)
  const c = b ? db.clients.find((x) => x.id === b.clientId) : undefined
  const note = b ? db.notes.find((n) => n.bookingId === b.id) : undefined
  const hasContent = !!note && !!(note.subjective || note.objective || note.assessment || note.plan)

  const ctx: Ctx | null = useMemo(() => (b && c ? {
    client: c, booking: b,
    homework: db.homework.filter((h) => h.clientId === c.id && h.therapistId === b.therapistId),
    assessments: db.assessments.filter((a) => a.clientId === c.id && a.shared),
    nextBooking: db.bookings.filter((x) => x.clientId === c.id && x.therapistId === b.therapistId && x.status === 'confirmed' && x.start > b.start).sort((p, q) => p.start.localeCompare(q.start))[0],
  } : null), [db, b, c])
  const transcript = useMemo(() => (ctx ? buildTranscript(ctx) : []), [ctx?.client.id, ctx?.booking.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- call state
  const [secs, setSecs] = useState(0)
  const [mic, setMic] = useState(true)
  const [cam, setCam] = useState(true)
  const [tab, setTab] = useState<'copilot' | 'context'>('copilot')
  useEffect(() => { const id = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(id) }, [])

  // ---- co-pilot state
  const [phase, setPhase] = useState<Phase>(() => (hasContent ? (note!.aiDrafted ? 'review' : 'manual') : 'consent'))
  const [consent, setConsent] = useState<{ on: boolean; at?: string }>(() => (note?.aiConsent ? { on: true, at: note.updatedAt } : { on: false }))
  const [shown, setShown] = useState(0)
  const [listening, setListening] = useState(true)
  const [soap, setSoap] = useState<Soap>(() => (note ? { subjective: note.subjective, objective: note.objective, assessment: note.assessment, plan: note.plan } : EMPTY))
  const [summary, setSummary] = useState(note?.sharedSummary ?? '')
  const [queue, setQueue] = useState<{ key: Section | 'summary'; text: string }[]>([])
  const [streaming, setStreaming] = useState<Section | 'summary' | null>(null)
  const [variants, setVariants] = useState<Record<Section, number>>({ subjective: 0, objective: 0, assessment: 0, plan: 0 })
  const [saved, setSaved] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [hwOpen, setHwOpen] = useState(false)
  const [confirm, setConfirm] = useState<null | 'sign' | 'end' | 'flag'>(null)
  const [flagExcerpt, setFlagExcerpt] = useState('')
  const [sharing, setSharing] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)

  // Demo mode for screenshots: consent given, fast transcript, auto-draft.
  useEffect(() => {
    if (demo && phase === 'consent') { setConsent({ on: true, at: new Date().toISOString() }); setPhase('live') }
  }, [demo]) // eslint-disable-line react-hooks/exhaustive-deps

  // Stream transcript lines.
  useEffect(() => {
    if (phase !== 'live' || !listening || shown >= transcript.length) return
    const id = setTimeout(() => setShown((n) => n + 1), demo ? 260 : 1900 + (shown % 3) * 500)
    return () => clearTimeout(id)
  }, [phase, listening, shown, transcript.length, demo])

  // Keep the newest transcript line, or the section being drafted, in view.
  useEffect(() => {
    if (phase === 'live') scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' })
  }, [shown, phase])
  useEffect(() => {
    const box = scroller.current
    const el = streaming ? document.getElementById(streaming === 'summary' ? 'session-summary' : `soap-${streaming}`) : null
    if (!box || !el || box.scrollHeight <= box.clientHeight) return // only scroll the side panel, never the page
    const top = el.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom
    if (top > -16) box.scrollTop += top + 24
  }, [streaming, soap, summary])

  useEffect(() => {
    if (demo && phase === 'live' && shown >= transcript.length && transcript.length) startDraft()
  }, [demo, shown, phase, transcript.length]) // eslint-disable-line react-hooks/exhaustive-deps

  // Typing effect for drafted text.
  useEffect(() => {
    if (!queue.length) { setStreaming(null); return }
    const { key, text } = queue[0]
    setStreaming(key)
    let i = 0
    const put = (s: string) => (key === 'summary' ? setSummary(s) : setSoap((x) => ({ ...x, [key]: s })))
    put('')
    const id = setInterval(() => {
      i = Math.min(text.length, i + 3)
      put(text.slice(0, i))
      if (i >= text.length) { clearInterval(id); setQueue((q) => q.slice(1)) }
    }, 18)
    return () => clearInterval(id)
  }, [queue])

  // Autosave (debounced) once there is a note to save.
  const locked = !!note?.signedAt
  useEffect(() => {
    if (!b || locked || streaming || (phase !== 'review' && phase !== 'manual')) return
    if (note && soap.subjective === note.subjective && soap.objective === note.objective && soap.assessment === note.assessment && soap.plan === note.plan) return
    setSaved('saving')
    const id = setTimeout(() => {
      saveNote(b.id, { ...soap, aiDrafted: phase === 'review', aiConsent: consent.on })
      setSaved('saved')
    }, 700)
    return () => clearTimeout(id)
  }, [soap, streaming, phase]) // eslint-disable-line react-hooks/exhaustive-deps

  if (bookingId === 'next') {
    // Shortcut: /therapist/session/next opens the next upcoming session.
    const nx = db.bookings.filter((x) => x.therapistId === t.id && x.status === 'confirmed' && new Date(x.start).getTime() + x.durationMin * 60000 > Date.now())
      .sort((p, q) => p.start.localeCompare(q.start))[0]
    if (nx) return <Navigate to={`/therapist/session/${nx.id}${params.toString() ? `?${params}` : ''}`} replace />
  }

  if (!b || !c || !ctx) {
    return <div className="grid min-h-dvh place-items-center bg-canvas p-6"><Empty icon={<Video size={18} />} title="Session not found" action={<Button size="sm" variant="secondary" onClick={() => nav('/therapist/schedule')}>Back to schedule</Button>} /></div>
  }

  function startDraft() {
    if (!ctx) return
    setPhase('review')
    setListening(false)
    setQueue(SECTIONS.map((s) => ({ key: s.key, text: draftSection(s.key, ctx, variants[s.key]) })))
  }
  const regenerate = (s: Section) => {
    const v = variants[s] + 1
    setVariants((x) => ({ ...x, [s]: v }))
    setQueue([{ key: s, text: draftSection(s, ctx, v) }])
  }

  const transcriptRisk = transcript.slice(0, shown).filter((l) => l.who === 'client' && findRisk(l.text).length)
  const crisisOpen = openCrisisFor(db, c.id)
  const mm = String(Math.floor(secs / 60)).padStart(2, '0')
  const ss = String(secs % 60).padStart(2, '0')
  const hasDraft = Object.values(soap).some((v) => v.trim())

  const endSession = async () => {
    await delay(700)
    let noteId = note?.id
    if (phase === 'review' || phase === 'manual') saveNote(b.id, { ...soap, aiDrafted: phase === 'review', aiConsent: consent.on })
    if (!noteId) noteId = noteForBooking(b.id)
    if (b.status === 'confirmed') setBookingStatus(b.id, 'completed')
    toast(locked ? 'Session ended' : 'Session ended. The note is waiting in your inbox to sign within 48 h.')
    nav(locked ? '/therapist' : `/therapist/notes/${noteId}`)
  }

  return (
    <div className="flex min-h-dvh flex-col bg-ink-900 lg:h-dvh">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-white/10 px-3 text-white sm:px-4">
        <Link to="/therapist" className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white" aria-label="Back to Today"><ArrowLeft size={18} /></Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{clientLabel(c)}</p>
          <p className="truncate text-xs text-white/60">{fmtDay(b.start)}, {fmtTime(b.start)} · {b.mode} · {b.durationMin} min</p>
        </div>
        <span className="hidden items-center gap-1.5 text-xs text-white/60 sm:inline-flex"><Lock size={13} /> Encrypted</span>
        <span className="rounded-md bg-white/10 px-2 py-1 font-mono text-sm tabular-nums">{mm}:{ss}</span>
        <button onClick={() => setConfirm('end')} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-danger px-4 text-sm font-semibold text-white hover:brightness-95">
          <PhoneOff size={15} /> <span className="hidden sm:inline">End session</span>
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Video */}
        <div className="relative flex min-h-[260px] flex-1 flex-col p-3 sm:p-4">
          <div className="relative flex-1 overflow-hidden rounded-2xl" style={{ background: 'radial-gradient(circle at 50% 38%, hsl(160 18% 30%), hsl(190 22% 12%))' }}>
            <div className="absolute inset-0 grid place-items-center">
              <div className="relative">
                <span className={cn('absolute -inset-3 rounded-full ring-4 ring-sage-200/30 transition-opacity', phase === 'live' && listening && shown < transcript.length && transcript[shown]?.who === 'client' ? 'opacity-100' : 'opacity-0')} />
                <ClientAvatar c={c} size={132} />
              </div>
            </div>
            <p className="absolute bottom-3 left-3 rounded-full bg-black/40 px-3 py-1 text-sm text-white">{c.entry === 'family' && c.childName ? c.childName : c.name.split(' ')[0]}</p>
            {phase === 'live' && listening && <p className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-xs font-semibold text-white"><Captions size={13} /> Co-pilot listening</p>}
            <div className={cn('absolute bottom-3 right-3 grid h-28 w-20 place-items-center overflow-hidden rounded-xl ring-2 ring-white/10 sm:h-36 sm:w-28', cam ? 'bg-ink-700' : 'bg-ink-700/60')}>
              {cam ? <span className="font-serif text-2xl text-white">{t.name.replace('Dr. ', '')[0]}</span> : <VideoOff className="text-white/50" />}
              {!mic && <span className="absolute right-1.5 top-1.5 rounded-full bg-danger p-1 text-white"><MicOff size={11} /></span>}
            </div>
          </div>
          <div className="flex justify-center gap-3 pt-3">
            <CallBtn on={mic} onClick={() => setMic(!mic)} label={mic ? 'Mute' : 'Unmute'}>{mic ? <Mic size={20} /> : <MicOff size={20} />}</CallBtn>
            <CallBtn on={cam} onClick={() => setCam(!cam)} label={cam ? 'Camera off' : 'Camera on'}>{cam ? <Video size={20} /> : <VideoOff size={20} />}</CallBtn>
          </div>
        </div>

        {/* Side panel */}
        <aside className="flex min-h-[60dvh] w-full flex-col bg-canvas lg:min-h-0 lg:w-[460px] lg:rounded-tl-2xl xl:w-[520px]">
          <div className="flex shrink-0 items-center gap-1 border-b border-sand-200 px-3 pt-2">
            {([['copilot', 'Co-pilot (demo)'], ['context', 'Client context']] as const).map(([k, label]) => (
              <button key={k} onClick={() => setTab(k)} aria-selected={tab === k} role="tab"
                className={cn('relative px-3 py-2.5 text-sm font-semibold', tab === k ? 'text-ink-900' : 'text-ink-500 hover:text-ink-900')}>
                <span className="inline-flex items-center gap-1.5">{k === 'copilot' && <Sparkles size={14} className="text-pride" />}{label}</span>
                {tab === k && <motion.span layoutId="tab-line" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-ink-900" />}
              </button>
            ))}
            {tab === 'copilot' && (phase === 'review' || phase === 'manual') && !locked && (
              <span className="ml-auto pr-1 text-xs text-ink-500">{saved === 'saving' || streaming ? 'Saving…' : saved === 'saved' ? 'Draft saved' : ''}</span>
            )}
          </div>

          <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            {tab === 'context' ? <ContextTab ctx={ctx} /> : (
              <div className="space-y-4">
                {/* Consent */}
                {phase === 'consent' ? (
                  <div className="rounded-xl bg-surface p-4 ring-1 ring-sand-200">
                    <div className="flex items-start gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-pride-soft text-pride"><ShieldCheck size={18} /></span>
                      <div>
                        <p className="font-semibold text-ink-900">Ask before you start the co-pilot</p>
                        <p className="mt-1 text-sm text-ink-500">Consent is needed for every session. The co-pilot drafts notes only; you review, edit and sign. Audio isn&rsquo;t stored after the draft.</p>
                      </div>
                    </div>
                    <p className="mt-3 rounded-lg bg-sand-50 px-3 py-2 text-sm italic text-ink-700">&ldquo;I use a note-taking assistant that listens and drafts my notes. Nothing is shared without my review. Is that okay with you today?&rdquo;</p>
                    <div className="mt-3 flex items-center justify-between gap-3 rounded-lg px-1 py-1">
                      <div>
                        <p className="text-sm font-medium text-ink-900">Client consented verbally at start</p>
                        <p className="text-xs text-ink-500">{consent.on && consent.at ? `Recorded at ${fmtTime(consent.at)} IST` : 'Not recorded'}</p>
                      </div>
                      <Toggle label="Client consented verbally at start" on={consent.on} onChange={(v) => setConsent(v ? { on: true, at: new Date().toISOString() } : { on: false })} />
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button size="sm" disabled={!consent.on} onClick={() => { setPhase('live'); toast('Co-pilot is listening (simulated)', { tone: 'info' }) }}><Captions size={15} /> Start co-pilot</Button>
                      <Button size="sm" variant="ghost" onClick={() => { setConsent({ on: false }); setPhase('manual') }}>Write notes without AI</Button>
                    </div>
                  </div>
                ) : (
                  <div className={cn('flex items-center gap-2 rounded-lg px-3 py-2 text-xs', consent.on ? 'bg-sage-50 text-sage-900' : 'bg-sand-100 text-ink-700')}>
                    {consent.on ? <ShieldCheck size={14} /> : <Lock size={14} />}
                    {consent.on ? `AI consent recorded${consent.at ? ` at ${fmtTime(consent.at)}` : ''} · co-pilot is a demo simulation, not a live model` : 'Manual note · no AI used in this session'}
                  </div>
                )}

                {/* Transcript */}
                {(phase === 'live' || (phase === 'review' && shown > 0)) && (
                  <section className="rounded-xl bg-surface ring-1 ring-sand-200">
                    <div className="flex items-center justify-between gap-2 border-b border-sand-200 px-3 py-2">
                      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-900">
                        {phase === 'live' && listening && shown < transcript.length && <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-60" /><span className="relative h-2 w-2 rounded-full bg-danger" /></span>}
                        Live transcript <span className="font-normal text-ink-500">(simulated)</span>
                      </p>
                      {phase === 'live' && shown < transcript.length && (
                        <button onClick={() => setListening(!listening)} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-ink-500 hover:bg-sand-100 hover:text-ink-900">
                          {listening ? <><Pause size={12} /> Pause</> : <><Play size={12} /> Resume</>}
                        </button>
                      )}
                    </div>
                    {transcriptRisk.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 border-b border-danger/15 bg-danger-soft/70 px-3 py-2 text-xs text-danger">
                        <TriangleAlert size={14} /> <span className="font-semibold">Possible risk language.</span> <span className="text-ink-700">Check in with the client.</span>
                        {crisisOpen ? <span className="ml-auto font-semibold">Flag raised</span> : (
                          <button onClick={() => { setFlagExcerpt(transcriptRisk[0].text); setConfirm('flag') }} className="ml-auto rounded-md bg-surface px-2 py-1 font-semibold ring-1 ring-danger/30 hover:bg-danger-soft">Raise crisis flag</button>
                        )}
                      </div>
                    )}
                    <ol className={cn('space-y-2.5 px-3 py-3', phase === 'review' && 'max-h-56 overflow-y-auto')}>
                      {transcript.slice(0, shown).map((l, i) => (
                        <motion.li key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2 text-sm">
                          <span className={cn('w-16 shrink-0 text-xs font-semibold leading-5', l.who === 'therapist' ? 'text-sage-700' : 'text-campus')}>{l.who === 'therapist' ? 'You' : c.name.split(' ')[0]}</span>
                          <span className="min-w-0 leading-5 text-ink-700">
                            {riskSegments(l.text).map((s, j) => s.risk ? <mark key={j} className="rounded bg-danger-soft px-0.5 font-semibold text-danger">{s.text}</mark> : <span key={j}>{s.text}</span>)}
                          </span>
                        </motion.li>
                      ))}
                      {phase === 'live' && shown < transcript.length && listening && (
                        <li className="flex gap-1 pl-[72px]">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-pulse rounded-full bg-ink-300" style={{ animationDelay: `${i * 150}ms` }} />)}</li>
                      )}
                    </ol>
                    {phase === 'live' && (
                      <div className="flex items-center justify-between gap-2 border-t border-sand-200 px-3 py-2.5">
                        <p className="text-xs text-ink-500">{shown}/{transcript.length} lines{shown < 4 ? ' · draft unlocks after a few exchanges' : ''}</p>
                        <Button size="sm" disabled={shown < 4} onClick={startDraft}><WandSparkles size={15} /> Draft SOAP note</Button>
                      </div>
                    )}
                  </section>
                )}

                {/* Draft / manual note */}
                {(phase === 'review' || phase === 'manual') && (
                  <section>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink-900">{phase === 'review' ? 'Draft SOAP note' : 'SOAP note'}</p>
                      {locked ? <Pill tone="sage"><Lock size={11} /> Signed {fmtTime(note!.signedAt!)}</Pill>
                        : streaming && streaming !== 'summary' ? <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-pride"><Spinner size={12} /> Drafting {SECTIONS.find((s) => s.key === streaming)?.label}…</span>
                          : phase === 'review' ? <span className="text-xs text-ink-500">Generated from the transcript and client record</span> : null}
                    </div>
                    <SoapFields value={soap} onChange={(k, v) => setSoap((x) => ({ ...x, [k]: v }))} readOnly={locked} ai={phase === 'review'}
                      streaming={streaming && streaming !== 'summary' ? streaming : null}
                      onRegenerate={phase === 'review' ? regenerate : undefined}
                      onRaiseFlag={crisisOpen ? undefined : (ex) => { setFlagExcerpt(ex); setConfirm('flag') }} />

                    {!locked && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Button size="sm" disabled={!!streaming || !hasDraft} onClick={() => setConfirm('sign')}><Lock size={14} /> Sign &amp; lock</Button>
                        <Button size="sm" variant="secondary" onClick={() => setHwOpen(true)}><ClipboardList size={14} /> Assign homework</Button>
                      </div>
                    )}

                    {/* Shared summary */}
                    <div className="mt-5 rounded-xl bg-surface p-3.5 ring-1 ring-sand-200">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-ink-900">Summary for {c.entry === 'family' && c.childName ? `${c.childName} (and parent, if they agree)` : c.name.split(' ')[0]}</p>
                        <button disabled={!!streaming} onClick={() => setQueue([{ key: 'summary', text: draftSummary(ctx) }])}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-pride hover:bg-pride-soft disabled:opacity-40">
                          <Sparkles size={12} /> {summary ? 'Re-suggest' : 'Suggest plain-language version'}
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-500">Client-facing. No clinical terms or risk details.</p>
                      <textarea id="session-summary" aria-label="Client summary" value={summary} onChange={(e) => setSummary(e.target.value)} readOnly={streaming === 'summary'} rows={4}
                        placeholder="A few warm sentences about what you covered and what to try next." className={cn(textareaCls, 'mt-2')} />
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-xs text-ink-500">{note?.sharedSummary && note.sharedSummary === summary ? <span className="inline-flex items-center gap-1 text-success"><CircleCheck size={12} /> Shared with client</span> : ''}</span>
                        <Button size="sm" variant="secondary" disabled={!summary.trim() || streaming === 'summary' || sharing || note?.sharedSummary === summary} onClick={async () => {
                          setSharing(true)
                          await delay(600)
                          const id = note?.id ?? noteForBooking(b.id)
                          shareSummary(id, summary.trim())
                          setSharing(false)
                          toast('Summary shared. It appears in the client\u2019s Sessions tab.')
                        }}>{sharing ? <Spinner /> : <Send size={14} />} Share</Button>
                      </div>
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      <HomeworkDialog open={hwOpen} onClose={() => setHwOpen(false)} clientId={c.id} therapistId={b.therapistId} />
      <Confirm open={confirm === 'sign'} onClose={() => setConfirm(null)} title="Sign and lock this note?"
        body="Signed notes can't be edited. You can still share or update the client summary."
        confirmLabel="Sign & lock"
        onConfirm={async () => {
          await delay(600)
          saveNote(b.id, { ...soap, aiDrafted: phase === 'review', aiConsent: consent.on })
          const id = note?.id ?? noteForBooking(b.id)
          signNote(id)
          setConfirm(null)
          toast('Note signed and locked')
        }}>
        {phase === 'review' && <p className="rounded-lg bg-pride-soft/60 px-3 py-2 text-sm text-ink-700">This note was drafted by the co-pilot. By signing you confirm you&rsquo;ve reviewed every section.</p>}
      </Confirm>
      <Confirm open={confirm === 'end'} onClose={() => setConfirm(null)} title="End this session?" confirmLabel="End session" danger
        body={locked ? 'The session will be marked as completed.' : 'The session is marked completed and your note is saved to the Notes inbox. Sign it within 48 hours.'}
        onConfirm={endSession} />
      <Confirm open={confirm === 'flag'} onClose={() => setConfirm(null)} title="Raise a crisis flag?" danger confirmLabel="Raise flag"
        body="The on-duty counsellor is alerted straight away and logs every step. Stay with the client and follow your safety plan."
        onConfirm={async () => {
          await delay(600)
          flagFromSession(c.id, b.therapistId, flagExcerpt)
          setConfirm(null)
          toast('Crisis flag raised. Dr. Aparna Sen (on-duty) has been alerted.')
        }}>
        <p className="rounded-lg bg-sand-50 px-3 py-2 text-sm italic text-ink-700">&ldquo;{flagExcerpt.slice(0, 160)}&rdquo;</p>
      </Confirm>
    </div>
  )
}

function CallBtn({ on, onClick, label, children }: { on: boolean; onClick: () => void; label: string; children: ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className={cn('grid h-12 w-12 place-items-center rounded-full transition-colors', on ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-white text-ink-900')}>
      {children}
    </button>
  )
}

function ContextTab({ ctx }: { ctx: Ctx }) {
  const db = useDb()
  const c = ctx.client
  const last = db.notes.filter((n) => n.clientId === c.id && n.therapistId === ctx.booking.therapistId && n.bookingId !== ctx.booking.id && n.signedAt)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
  const next = nextSessionFor(db, c.id)
  const scores = (['PHQ-9', 'GAD-7'] as const).map((k) => ({ k, list: ctx.assessments.filter((a) => a.kind === k).sort((a, b) => a.at.localeCompare(b.at)) })).filter((x) => x.list.length)
  return (
    <AnimatePresence mode="wait">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
        <div className="flex items-center gap-3">
          <ClientAvatar c={c} size={40} />
          <div className="min-w-0">
            <Link to={`/therapist/clients/${c.id}`} className="font-semibold text-ink-900 hover:text-sage-700">{clientLabel(c)}</Link>
            <p className="text-xs text-ink-500">{c.pronouns} · {c.age} · {c.languages.join(', ')}</p>
          </div>
          {c.risk !== 'none' && <Pill tone={RISK_META[c.risk].tone} className="ml-auto"><ShieldAlert size={11} /> {RISK_META[c.risk].label}</Pill>}
        </div>
        <div className="flex flex-wrap gap-1.5">{c.concerns.map((k) => <Pill key={k} tone="sage">{CONCERNS[k].label}</Pill>)}</div>

        <Block title="Last session summary">
          {last ? <>
            <p className="text-sm leading-relaxed text-ink-700">{last.sharedSummary || last.subjective}</p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-ink-500">Plan</p>
            <p className="mt-0.5 whitespace-pre-line text-sm text-ink-700">{last.plan}</p>
          </> : <p className="text-sm text-ink-500">No signed notes yet. This may be a first session.</p>}
        </Block>

        <Block title="Homework">
          {ctx.homework.length === 0 ? <p className="text-sm text-ink-500">None assigned.</p> : (
            <ul className="space-y-2">
              {ctx.homework.map((h) => (
                <li key={h.id} className="flex items-start gap-2 text-sm">
                  <CircleCheck size={15} className={cn('mt-0.5 shrink-0', h.doneAt ? 'text-success' : 'text-ink-300')} />
                  <span className="min-w-0">
                    <span className="font-medium text-ink-900">{h.title}</span>
                    <span className="block text-xs text-ink-500">{h.doneAt ? 'Done' : h.due ? `Due ${fmtDay(h.due)}` : 'Open'}</span>
                    {h.reflection && <span className="mt-1 block text-xs italic text-ink-700">&ldquo;{h.reflection}&rdquo;</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Block>

        <Block title="Latest scores">
          {scores.length === 0 ? <p className="text-sm text-ink-500">No shared PHQ-9 or GAD-7 yet.</p> : (
            <div className="grid grid-cols-2 gap-2">
              {scores.map(({ k, list }) => {
                const l = list[list.length - 1]
                const p = list[list.length - 2]
                return (
                  <div key={k} className="rounded-lg bg-sand-50 px-3 py-2">
                    <p className="text-xs text-ink-500">{k}</p>
                    <p className="text-lg font-semibold text-ink-900">{l.score} <span className="text-xs font-medium text-ink-500">{severityBand(k, l.score)}</span></p>
                    {p && <p className={cn('text-xs font-semibold', l.score < p.score ? 'text-success' : l.score > p.score ? 'text-danger' : 'text-ink-500')}>{l.score < p.score ? '↓' : l.score > p.score ? '↑' : '→'} {Math.abs(l.score - p.score)} since {fmtDay(p.at)}</p>}
                  </div>
                )
              })}
            </div>
          )}
        </Block>

        <Block title="Next booking">
          <p className="text-sm text-ink-700">{next && next.id !== ctx.booking.id ? `${fmtDay(next.start)}, ${fmtTime(next.start)}` : 'Nothing booked after today. Suggest a time before you finish.'}</p>
        </Block>
      </motion.div>
    </AnimatePresence>
  )
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl bg-surface p-3.5 ring-1 ring-sand-200">
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500">{title}</p>
      {children}
    </section>
  )
}
