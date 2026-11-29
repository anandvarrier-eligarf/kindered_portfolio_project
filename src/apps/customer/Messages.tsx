import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import { ArrowLeft, Check, CheckCheck, Info, LifeBuoy, LoaderCircle, MessageCircle, SendHorizontal } from 'lucide-react'
import { markThreadRead, sendMessage, threadFor } from '../../backend/actions'
import { delay } from '../../backend/db'
import { fmtAgo, fmtDay, fmtTime, isSameDay } from '../../backend/time'
import type { Message } from '../../backend/types'
import { Avatar, Button, Card, cn } from '../../components/ui'
import { getTherapist } from '../../data/therapists'
import { ensureAutoReply, firstName, myTherapistIds, unreadMessages, upcomingBookings } from './model'
import { EmptyState, PageTitle } from './parts'
import { useStore } from './store'

const AUTO_REPLY_MS = 4000

export function Inbox() {
  const { db } = useStore()
  const ids = myTherapistIds(db)
  const rows = ids.map((tid) => {
    const thread = threadFor(db, db.meId, tid)
    return { tid, t: getTherapist(tid)!, last: thread.at(-1), unread: unreadMessages(db, tid) }
  }).filter((r) => r.t).sort((a, b) => (b.last?.at ?? '').localeCompare(a.last?.at ?? ''))

  return (
    <div>
      <PageTitle title="Messages" sub="Private, between you and your therapist. Not monitored around the clock." />
      {rows.length === 0 ? (
        <EmptyState
          icon={MessageCircle} title="No conversations yet"
          body="Once you book a session or intro call, you can message your therapist here between sessions."
          action={<Link to="/app/matches"><Button>Find a therapist</Button></Link>}
        />
      ) : (
        <Card className="divide-y divide-sand-100 overflow-hidden">
          {rows.map(({ tid, t, last, unread }) => (
            <Link key={tid} to={`/app/messages/${tid}`} className="flex items-center gap-3 px-4 py-4 hover:bg-sand-50 sm:px-5">
              <Avatar name={t.name} hue={t.hue} size={48} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className={cn('truncate text-ink-900', unread ? 'font-bold' : 'font-semibold')}>{t.name}</p>
                  {last && <span className="shrink-0 text-xs text-ink-500">{fmtAgo(last.at)}</span>}
                </div>
                <p className={cn('truncate text-sm', unread ? 'font-medium text-ink-900' : 'text-ink-500')}>
                  {last ? `${last.from === 'client' ? 'You: ' : last.from === 'system' ? 'Auto-reply: ' : ''}${last.text}` : 'Say hello before your session'}
                </p>
              </div>
              {unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-clay-500 px-1.5 text-[11px] font-bold text-white">{unread}</span>}
            </Link>
          ))}
        </Card>
      )}
    </div>
  )
}

interface Pending { id: string; text: string; at: string }

export function Thread() {
  const { tid = '' } = useParams()
  const { db, openCrisis } = useStore()
  const t = getTherapist(tid)
  const thread = threadFor(db, db.meId, tid)
  const allowed = myTherapistIds(db).includes(tid)
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState<Pending[]>([])
  const scroller = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const unread = unreadMessages(db, tid)
  const next = upcomingBookings(db).find((b) => b.therapistId === tid)

  useEffect(() => { if (unread > 0) markThreadRead(db.meId, tid, 'client') }, [unread, db.meId, tid])
  useLayoutEffect(() => {
    const el = scroller.current
    if (el) el.scrollTop = el.scrollHeight
  }, [thread.length, pending.length])
  useEffect(() => {
    const el = input.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(140, el.scrollHeight)}px`
  }, [draft])

  if (!t || !allowed) {
    return (
      <EmptyState
        icon={MessageCircle} title="You can message therapists you've booked with"
        body="Book a session or a free intro call first. It keeps inboxes manageable for therapists."
        action={<Link to={t ? `/app/therapist/${t.id}` : '/app/matches'}><Button>{t ? `See ${firstName(t.name)}'s profile` : 'Find a therapist'}</Button></Link>}
      />
    )
  }

  const send = async () => {
    const text = draft.trim()
    if (!text) return
    const p: Pending = { id: `p${Date.now()}`, text, at: new Date().toISOString() }
    setPending((l) => [...l, p])
    setDraft('')
    await delay(550)
    const { crisis } = sendMessage(db.meId, tid, 'client', text)
    setPending((l) => l.filter((x) => x.id !== p.id))
    if (crisis) openCrisis()
    setTimeout(() => ensureAutoReply(tid), AUTO_REPLY_MS)
  }

  const items: (Message | (Pending & { from: 'pending' }))[] = [...thread, ...pending.map((p) => ({ ...p, from: 'pending' as const }))]
  const lastClientIdx = items.map((m) => m.from).lastIndexOf('client')

  return (
    <div className="flex h-[calc(100dvh-92px)] flex-col lg:h-[calc(100dvh-64px-80px)]">
      <div className="flex shrink-0 items-center gap-3 border-b border-sand-200 pb-3">
        <Link to="/app/messages" aria-label="Back to messages" className="-ml-1 grid h-9 w-9 place-items-center rounded-full text-ink-700 hover:bg-sand-100"><ArrowLeft size={18} /></Link>
        <Avatar name={t.name} hue={t.hue} size={40} />
        <div className="min-w-0 flex-1">
          <Link to={`/app/therapist/${t.id}`} className="block truncate font-semibold text-ink-900 hover:underline">{t.name}</Link>
          <p className="truncate text-xs text-ink-500">{next ? `Next session ${fmtDay(next.start)}, ${fmtTime(next.start)}` : 'Usually replies within 24 hours'}</p>
        </div>
      </div>

      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto py-4" aria-live="polite">
        {items.length === 0 && (
          <div className="mx-auto mt-10 max-w-xs text-center">
            <Avatar name={t.name} hue={t.hue} size={64} className="mx-auto" />
            <p className="mt-3 font-semibold text-ink-900">Start a conversation with {firstName(t.name)}</p>
            <p className="mt-1 text-sm text-ink-500">Good for practical things and short updates. Save the big stuff for your session.</p>
          </div>
        )}
        <div className="space-y-1.5">
          {items.map((m, i) => {
            const prev = items[i - 1]
            const newDay = !prev || !isSameDay(prev.at, m.at)
            const mine = m.from === 'client' || m.from === 'pending'
            const grouped = prev && !newDay && prev.from === m.from
            return (
              <Fragment key={m.id}>
                {newDay && (
                  <div className="flex items-center gap-3 py-3" role="separator">
                    <span className="h-px flex-1 bg-sand-200" />
                    <span className="text-xs font-semibold text-ink-500">{fmtDay(m.at)}</span>
                    <span className="h-px flex-1 bg-sand-200" />
                  </div>
                )}
                {m.from === 'system' ? (
                  <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mx-auto my-2 max-w-md rounded-2xl bg-sand-100 px-4 py-3 text-center text-sm text-ink-700">
                    <p className="mb-1 flex items-center justify-center gap-1.5 text-xs font-semibold text-ink-500"><Info size={13} /> Automatic reply</p>
                    {m.text}
                    <button onClick={openCrisis} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-clay-50 px-3 py-1.5 text-xs font-semibold text-clay-700 hover:bg-clay-100">
                      <LifeBuoy size={14} /> Get help now
                    </button>
                  </motion.div>
                ) : (
                  <motion.div
                    initial={m.from === 'pending' ? { opacity: 0, y: 8 } : false} animate={{ opacity: 1, y: 0 }}
                    className={cn('flex', mine ? 'justify-end' : 'justify-start', !grouped && 'pt-2')}
                  >
                    <div className={cn('max-w-[82%] sm:max-w-[70%]')}>
                      <div className={cn('whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-[15px] leading-snug',
                        mine ? 'rounded-br-md bg-sage-700 text-white' : 'rounded-bl-md bg-surface text-ink-900 ring-1 ring-sand-200',
                        m.from === 'pending' && 'opacity-70')}
                      >
                        {m.text}
                      </div>
                      <p className={cn('mt-1 flex items-center gap-1 text-[11px] text-ink-500', mine && 'justify-end')}>
                        {fmtTime(m.at)}
                        {m.from === 'pending' && <><span aria-hidden>&middot;</span><LoaderCircle size={11} className="animate-spin" /> Sending</>}
                        {m.from === 'client' && i === lastClientIdx && (
                          (m as Message).readByTherapist
                            ? <><span aria-hidden>&middot;</span><CheckCheck size={13} className="text-sage-600" /> Read</>
                            : <><span aria-hidden>&middot;</span><Check size={13} /> Sent</>
                        )}
                      </p>
                    </div>
                  </motion.div>
                )}
              </Fragment>
            )
          })}
        </div>
      </div>

      <div className="shrink-0 border-t border-sand-200 pt-3">
        <div className="flex items-end gap-2 rounded-2xl bg-surface p-1.5 ring-1 ring-sand-300 focus-within:ring-2 focus-within:ring-sage-500">
          <textarea
            ref={input} value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} aria-label={`Message ${t.name}`}
            placeholder={`Message ${firstName(t.name)}\u2026`}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            className="max-h-36 min-h-10 flex-1 resize-none bg-transparent px-3 py-2 text-[15px] text-ink-900 outline-none placeholder:text-ink-500"
          />
          <Button size="sm" className="h-10 w-10 shrink-0 px-0" disabled={!draft.trim()} onClick={send} aria-label="Send">
            <SendHorizontal size={17} />
          </Button>
        </div>
        <p className="mt-2 text-center text-[11px] text-ink-500">
          Messages aren&rsquo;t monitored 24/7. <button onClick={openCrisis} className="font-semibold text-clay-700 underline">Need help now?</button>
        </p>
      </div>
    </div>
  )
}
