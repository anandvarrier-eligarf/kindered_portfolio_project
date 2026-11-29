import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, Bookmark, CheckCheck, MessageSquare, Plus, Search, Send, ShieldAlert } from 'lucide-react'
import { useDb } from '../../backend/db'
import { markThreadRead, sendMessage, threadFor } from '../../backend/actions'
import { fmtAgo, fmtDay, fmtTime, isSameDay } from '../../backend/time'
import { BRAND } from '../../brand'
import { cn } from '../../components/ui'
import { ClientAvatar, Dialog, Empty, inputCls, Pill, RISK_META, useDismiss, useToast } from './kit'
import { clientLabel, isFlagged, myClients, myTherapist, nextSessionFor, openCrisisFor, shortName } from './actions'

const TEMPLATES = (first: string, next?: string) => [
  { label: 'Running late', text: `Hi ${first}, I\u2019m running about 5 minutes late. I\u2019ll be with you shortly, and we\u2019ll still have our full time.` },
  { label: 'Session reminder', text: `Hi ${first}, a gentle reminder about our session${next ? ` ${next}` : ''}. The link will be in your Sessions tab.` },
  { label: 'Homework nudge', text: `Hi ${first}, how is the exercise going? No pressure to finish it. Bring whatever you managed, even if it\u2019s just a line.` },
  { label: 'Reschedule offer', text: `Hi ${first}, I need to move our session. I\u2019ve opened a few other times this week. Pick whichever works and I\u2019ll confirm.` },
  { label: 'Between-session boundary', text: `Thanks for letting me know, ${first}. I read messages during working hours and reply within a day. Let\u2019s go into this properly in our next session.` },
  { label: 'Crisis resources', text: `${first}, I\u2019m glad you told me. If you feel unsafe right now, please call ${BRAND.crisisLine.name} on ${BRAND.crisisLine.number} (free, 24/7) or 112. Our on-duty counsellor can also call you.` },
]

export function MessagesPage() {
  const { clientId } = useParams()
  const db = useDb()
  const nav = useNavigate()
  const t = myTherapist(db)
  const [q, setQ] = useState('')
  const [picker, setPicker] = useState(false)

  const threads = useMemo(() => {
    const mine = db.messages.filter((m) => m.therapistId === t.id)
    const ids = [...new Set(mine.map((m) => m.clientId))]
    return ids.map((id) => {
      const msgs = mine.filter((m) => m.clientId === id).sort((a, b) => a.at.localeCompare(b.at))
      return { c: db.clients.find((x) => x.id === id)!, last: msgs[msgs.length - 1], unread: msgs.filter((m) => m.from === 'client' && !m.readByTherapist).length }
    }).filter((x) => x.c).sort((a, b) => b.last.at.localeCompare(a.last.at))
  }, [db, t.id])

  const s = q.trim().toLowerCase()
  const visible = threads.filter((x) => !s || clientLabel(x.c).toLowerCase().includes(s))
  const active = clientId ? db.clients.find((x) => x.id === clientId) : undefined

  return (
    <div className="-mx-4 -mb-28 -mt-5 sm:-mx-6 md:-mb-10 lg:-mx-8 lg:-mt-7">
      <div className="flex h-[calc(100dvh-56px-64px)] md:h-[calc(100dvh-56px)]">
        {/* Thread list */}
        <aside className={cn('flex w-full shrink-0 flex-col border-r border-sand-200 bg-surface md:w-80', clientId && 'hidden md:flex')}>
          <div className="border-b border-sand-200 p-3">
            <div className="mb-2 flex items-center justify-between">
              <h1 className="font-serif text-xl text-ink-900">Messages</h1>
              <button onClick={() => setPicker(true)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-sage-700 hover:bg-sage-50"><Plus size={15} /> New</button>
            </div>
            <div className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search threads" aria-label="Search threads" className={cn(inputCls, 'h-9 pl-9')} />
            </div>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {visible.length === 0 && <li><Empty icon={<MessageSquare size={18} />} title={s ? 'No threads match' : 'No messages yet'} body="Start a conversation with any client on your caseload." /></li>}
            {visible.map(({ c, last, unread }) => (
              <li key={c.id}>
                <Link to={`/therapist/messages/${c.id}`} className={cn('flex gap-3 border-b border-sand-100 px-3 py-3 hover:bg-sand-50', c.id === clientId && 'bg-sage-50/70 hover:bg-sage-50')}>
                  <ClientAvatar c={c} size={38} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className={cn('flex min-w-0 items-center gap-1 truncate text-sm', unread ? 'font-bold text-ink-900' : 'font-semibold text-ink-900')}>
                        <span className="truncate">{shortName(c)}</span>{isFlagged(db, c) && <ShieldAlert size={13} className="shrink-0 text-danger" />}
                      </span>
                      <span className="shrink-0 text-[11px] text-ink-500">{fmtAgo(last.at)}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <p className={cn('min-w-0 flex-1 truncate text-sm', unread ? 'text-ink-900' : 'text-ink-500')}>{last.from === 'therapist' ? 'You: ' : ''}{last.text}</p>
                      {unread > 0 && <span className="min-w-5 rounded-full bg-clay-500 px-1.5 text-center text-[11px] font-bold leading-5 text-white">{unread}</span>}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        {/* Thread */}
        <section className={cn('min-w-0 flex-1 flex-col bg-canvas', clientId ? 'flex' : 'hidden md:flex')}>
          {active ? <Thread key={active.id} clientId={active.id} /> : (
            <div className="grid flex-1 place-items-center"><Empty icon={<MessageSquare size={18} />} title="Pick a conversation" body="Messages are shared live with the client app. Reply within one working day." /></div>
          )}
        </section>
      </div>

      <Dialog open={picker} onClose={() => setPicker(false)} title="New message" description="Choose a client from your caseload.">
        <ul className="-mx-2 max-h-[50vh] overflow-y-auto">
          {myClients(db).map((c) => (
            <li key={c.id}>
              <button onClick={() => { setPicker(false); nav(`/therapist/messages/${c.id}`) }} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-sand-50">
                <ClientAvatar c={c} size={30} /><span className="flex-1 text-sm font-medium text-ink-900">{clientLabel(c)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    </div>
  )
}

function Thread({ clientId }: { clientId: string }) {
  const db = useDb()
  const t = myTherapist(db)
  const toast = useToast()
  const c = db.clients.find((x) => x.id === clientId)!
  const msgs = useMemo(() => threadFor(db, clientId, t.id), [db, clientId, t.id])
  const unread = msgs.some((m) => m.from === 'client' && !m.readByTherapist)
  const [text, setText] = useState('')
  const [tplOpen, setTplOpen] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const ta = useRef<HTMLTextAreaElement>(null)
  const closeTpl = useCallback(() => setTplOpen(false), [])
  const tplRef = useDismiss<HTMLDivElement>(tplOpen, closeTpl)

  useEffect(() => { if (unread) markThreadRead(clientId, t.id, 'therapist') }, [unread, clientId, t.id])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs.length])

  const next = nextSessionFor(db, c.id)
  const first = c.name.split(' ')[0] || 'there'
  const flagged = isFlagged(db, c)
  const crisis = openCrisisFor(db, c.id)

  const send = () => {
    const v = text.trim()
    if (!v) return
    sendMessage(clientId, t.id, 'therapist', v)
    setText('')
    toast(`Sent to ${first}`)
    ta.current?.focus()
  }

  return (
    <>
      <header className="flex items-center gap-3 border-b border-sand-200 bg-surface px-3 py-2.5 sm:px-4">
        <Link to="/therapist/messages" className="rounded-lg p-1.5 text-ink-500 hover:bg-sand-100 md:hidden" aria-label="Back to threads"><ArrowLeft size={18} /></Link>
        <ClientAvatar c={c} size={34} />
        <div className="min-w-0 flex-1">
          <Link to={`/therapist/clients/${c.id}`} className="block truncate text-sm font-semibold text-ink-900 hover:text-sage-700">{clientLabel(c)}</Link>
          <p className="truncate text-xs text-ink-500">{next ? `Next session ${fmtDay(next.start)}, ${fmtTime(next.start)}` : 'No upcoming session'}{c.discreet ? ' · discreet mode: notifications are neutral' : ''}</p>
        </div>
        {c.risk !== 'none' && <Pill tone={RISK_META[c.risk].tone} className="hidden sm:inline-flex">{RISK_META[c.risk].label}</Pill>}
      </header>

      {flagged && (
        <div className={cn('flex items-start gap-2 border-b px-4 py-2.5 text-sm', crisis ? 'border-danger/20 bg-danger-soft text-danger' : 'border-family/30 bg-family-soft text-[#7a4f10]')}>
          <ShieldAlert size={16} className="mt-0.5 shrink-0" />
          <p className="min-w-0"><b>{crisis ? 'Open safety flag.' : 'Safety flag on this client.'}</b> <span className="text-ink-700">Messages aren&rsquo;t monitored around the clock. If {first} mentions being unsafe, share {BRAND.crisisLine.name} {BRAND.crisisLine.number} and raise a flag from their profile.</span></p>
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
        {msgs.length === 0 ? <Empty icon={<MessageSquare size={18} />} title={`Start a conversation with ${first}`} body="Use a saved reply below, or write your own." /> : (
          <ol className="mx-auto max-w-2xl space-y-2">
            {msgs.map((m, i) => {
              const mine = m.from === 'therapist'
              const showDay = i === 0 || !isSameDay(msgs[i - 1].at, m.at)
              return (
                <li key={m.id}>
                  {showDay && <p className="my-3 text-center text-[11px] font-semibold uppercase tracking-wide text-ink-500">{fmtDay(m.at)}</p>}
                  {m.from === 'system' ? <p className="text-center text-xs text-ink-500">{m.text}</p> : (
                    <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
                      <div className={cn('max-w-[80%] rounded-2xl px-3.5 py-2 text-[15px] leading-snug', mine ? 'rounded-br-md bg-sage-700 text-white' : 'rounded-bl-md bg-surface text-ink-900 ring-1 ring-sand-200')}>
                        <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.text}</p>
                        <p className={cn('mt-0.5 flex items-center justify-end gap-1 text-[11px]', mine ? 'text-sage-100' : 'text-ink-500')}>
                          {fmtTime(m.at)}{mine && <CheckCheck size={12} className={m.readByClient ? 'text-sage-200' : 'opacity-60'} aria-label={m.readByClient ? 'Read' : 'Delivered'} />}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </li>
              )
            })}
          </ol>
        )}
        <div ref={end} />
      </div>

      <div className="border-t border-sand-200 bg-surface px-3 py-3 sm:px-4">
        <div className="mx-auto flex max-w-2xl items-end gap-2">
          <div ref={tplRef} className="relative">
            <button onClick={() => setTplOpen(!tplOpen)} aria-label="Saved replies" title="Saved replies" aria-expanded={tplOpen}
              className={cn('grid h-10 w-10 place-items-center rounded-full ring-1 ring-sand-300 hover:bg-sand-50', tplOpen ? 'bg-sand-100 text-ink-900' : 'text-ink-500')}><Bookmark size={17} /></button>
            <AnimatePresence>
              {tplOpen && (
                <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.15 }}
                  className="absolute bottom-12 left-0 z-30 w-[min(340px,calc(100vw-32px))] overflow-hidden rounded-xl bg-surface shadow-lift ring-1 ring-sand-200">
                  <p className="border-b border-sand-200 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-ink-500">Saved replies</p>
                  <ul className="max-h-72 overflow-y-auto py-1">
                    {TEMPLATES(first, next ? `on ${fmtDay(next.start)} at ${fmtTime(next.start)}` : undefined).map((x) => (
                      <li key={x.label}>
                        <button onClick={() => { setText(x.text); setTplOpen(false); ta.current?.focus() }} className="block w-full px-3 py-2 text-left hover:bg-sand-50">
                          <span className="block text-sm font-semibold text-ink-900">{x.label}</span>
                          <span className="line-clamp-1 text-xs text-ink-500">{x.text}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <label htmlFor="reply" className="sr-only">Reply to {first}</label>
          <textarea id="reply" ref={ta} rows={1} value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            placeholder={`Reply to ${first}…`}
            className="max-h-36 min-h-10 flex-1 resize-none rounded-2xl bg-sand-50 px-4 py-2.5 text-[15px] text-ink-900 outline-none ring-1 ring-sand-200 [field-sizing:content] placeholder:text-ink-500 focus:bg-surface focus:ring-2 focus:ring-sage-500" />
          <button onClick={send} disabled={!text.trim()} aria-label="Send" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sage-700 text-white transition hover:bg-sage-900 disabled:opacity-40"><Send size={16} /></button>
        </div>
        <p className="mx-auto mt-1.5 hidden max-w-2xl text-[11px] text-ink-500 sm:block">Enter to send · Shift + Enter for a new line · the client sees this in their app instantly</p>
      </div>
    </>
  )
}
