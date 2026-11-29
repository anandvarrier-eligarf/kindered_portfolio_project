import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CircleCheck, CircleX, Info, X } from 'lucide-react'
import { cn } from './ui'

/**
 * Toasts: short confirmation for a completed action, with optional Undo.
 * `onExpire` runs when the toast times out or is dismissed (not when its action is clicked),
 * which makes "commit after 5 s unless undone" flows simple.
 */
export interface ToastInput {
  title: string
  body?: string
  tone?: 'success' | 'info' | 'error'
  action?: { label: string; onClick: () => void }
  duration?: number
  onExpire?: () => void
}
interface ToastItem extends ToastInput { id: number }

interface ToastApi { toast: (t: ToastInput) => number; dismiss: (id: number) => void }
const Ctx = createContext<ToastApi | null>(null)
let seq = 0

export function ToastProvider({ children, offsetClass }: { children: ReactNode; offsetClass?: string }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const live = useRef(new Map<number, ToastItem>())
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  const remove = useCallback((id: number) => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    live.current.delete(id)
    setItems((l) => l.filter((x) => x.id !== id))
  }, [])

  const expire = useCallback((id: number) => {
    const t = live.current.get(id)
    remove(id)
    t?.onExpire?.()
  }, [remove])

  const toast = useCallback((t: ToastInput) => {
    const id = ++seq
    const item = { ...t, id }
    live.current.set(id, item)
    setItems((l) => [...l, item])
    timers.current.set(id, setTimeout(() => expire(id), t.duration ?? (t.action ? 5000 : 3400)))
    return id
  }, [expire])

  const api = useMemo(() => ({ toast, dismiss: expire }), [toast, expire])

  return (
    <Ctx.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className={cn(
          'pointer-events-none fixed inset-x-0 z-[70] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:items-end',
          offsetClass ?? 'bottom-6',
        )}
      >
        <AnimatePresence initial={false}>
          {items.slice(-3).map((t) => {
            const Icon = t.tone === 'error' ? CircleX : t.tone === 'info' ? Info : CircleCheck
            return (
              <motion.div
                key={t.id} layout
                initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                role="status"
                className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl bg-ink-900 px-4 py-3 text-white shadow-lift"
              >
                <Icon size={18} className={cn('mt-0.5 shrink-0', t.tone === 'error' ? 'text-clay-100' : 'text-sage-200')} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{t.title}</p>
                  {t.body && <p className="mt-0.5 text-[13px] leading-snug text-white/75">{t.body}</p>}
                </div>
                {t.action && (
                  <button
                    onClick={() => { t.action!.onClick(); remove(t.id) }}
                    className="shrink-0 rounded-full px-2.5 py-1 text-sm font-semibold text-sage-200 hover:bg-white/10"
                  >
                    {t.action.label}
                  </button>
                )}
                <button onClick={() => expire(t.id)} aria-label="Dismiss" className="-mr-1 shrink-0 rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white">
                  <X size={15} />
                </button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

export function useToast() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useToast must be used inside ToastProvider')
  return c
}
