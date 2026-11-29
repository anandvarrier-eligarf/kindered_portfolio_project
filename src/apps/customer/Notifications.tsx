import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { Bell, CalendarDays, CheckCheck, ClipboardList, FileText, MessageCircle, ShieldCheck } from 'lucide-react'
import { markNotificationsRead, notificationsFor } from '../../backend/actions'
import { fmtAgo } from '../../backend/time'
import type { Notification } from '../../backend/types'
import { cn } from '../../components/ui'
import { markNotificationRead, notificationView } from './model'
import { useStore } from './store'

function iconFor(n: Notification) {
  const t = n.title.toLowerCase()
  if (t.includes('message') || t.includes('replied')) return MessageCircle
  if (t.includes('homework')) return ClipboardList
  if (t.includes('summary') || t.includes('note')) return FileText
  if (t.includes('safety') || t.includes('crisis')) return ShieldCheck
  return CalendarDays
}

/** Bell with unread count and a panel of the user's notifications. */
export function NotificationBell({ align = 'right' }: { align?: 'right' | 'left' }) {
  const { db, me } = useStore()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const list = notificationsFor(db, 'client', db.meId)
  const unread = list.filter((n) => !n.read).length

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const onDown = (e: MouseEvent) => { if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown) }
  }, [open])

  const go = (n: Notification) => {
    markNotificationRead(n.id)
    setOpen(false)
    if (n.link?.startsWith('/app')) nav(n.link)
  }

  return (
    <div ref={wrap} className="relative">
      <button
        onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="dialog"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        className="relative grid h-9 w-9 place-items-center rounded-full text-ink-700 hover:bg-sand-100"
      >
        <Bell size={19} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-clay-500 px-1 text-[10px] font-bold text-white ring-2 ring-canvas">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog" aria-label="Notifications"
            initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className={cn(
              'fixed inset-x-3 top-[60px] z-50 overflow-hidden rounded-2xl bg-surface shadow-lift ring-1 ring-sand-200 sm:absolute sm:inset-x-auto sm:top-11 sm:w-96',
              align === 'right' ? 'sm:right-0' : 'sm:left-0',
            )}
          >
            <div className="flex items-center justify-between border-b border-sand-200 px-4 py-3">
              <p className="font-semibold text-ink-900">Notifications</p>
              <button
                disabled={unread === 0} onClick={() => markNotificationsRead('client', db.meId)}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold text-sage-700 hover:bg-sage-50 disabled:text-ink-300 disabled:hover:bg-transparent"
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            </div>
            <div className="max-h-[60dvh] overflow-y-auto">
              {list.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-sand-100 text-ink-500"><Bell size={20} /></span>
                  <p className="mt-3 font-semibold text-ink-900">You&rsquo;re all caught up</p>
                  <p className="text-sm text-ink-500">Reminders and replies will show up here.</p>
                </div>
              ) : (
                <ul className="divide-y divide-sand-100">
                  {list.slice(0, 30).map((n) => {
                    const v = notificationView(n, !!me?.discreet)
                    const Icon = iconFor(n)
                    return (
                      <li key={n.id}>
                        <button onClick={() => go(n)} className={cn('flex w-full gap-3 px-4 py-3 text-left hover:bg-sand-50', !n.read && 'bg-sage-50/50')}>
                          <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sand-100 text-ink-700"><Icon size={15} /></span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start justify-between gap-2">
                              <span className={cn('text-sm text-ink-900', !n.read && 'font-semibold')}>{v.title}</span>
                              <span className="shrink-0 text-[11px] text-ink-500">{fmtAgo(n.at)}</span>
                            </span>
                            <span className="mt-0.5 line-clamp-2 block text-[13px] text-ink-500">{v.body}</span>
                          </span>
                          {!n.read && <span aria-label="Unread" className="mt-2 h-2 w-2 shrink-0 rounded-full bg-clay-500" />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
