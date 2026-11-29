import { useEffect, useId, useRef, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { cn } from './ui'

/** Stack of open dialogs so only the top-most one reacts to Esc and Tab. */
const stack: symbol[] = []
const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

function useFocusTrap(open: boolean, panel: React.RefObject<HTMLElement | null>, onClose: () => void) {
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!open) return
    const token = Symbol('dialog')
    stack.push(token)
    const previous = document.activeElement as HTMLElement | null
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = setTimeout(() => {
      const el = panel.current
      if (!el) return
      const auto = el.querySelector<HTMLElement>('[data-autofocus]')
      const first = auto ?? el.querySelector<HTMLElement>(FOCUSABLE)
      ;(first ?? el).focus({ preventScroll: true })
    }, 30)
    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== token) return
      if (e.key === 'Escape') {
        close.current()
        return
      }
      if (e.key !== 'Tab' || !panel.current) return
      const els = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((x) => x.offsetParent !== null)
      if (els.length === 0) { e.preventDefault(); return }
      const first = els[0]
      const last = els[els.length - 1]
      if (e.shiftKey && (document.activeElement === first || !panel.current.contains(document.activeElement))) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      document.removeEventListener('keydown', onKey)
      const i = stack.indexOf(token)
      if (i >= 0) stack.splice(i, 1)
      if (stack.length === 0) document.body.style.overflow = prevOverflow
      previous?.focus?.({ preventScroll: true })
    }
  }, [open, panel])
}

export interface DialogProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  /** Width on desktop. On phones every dialog is a bottom sheet. */
  size?: 'sm' | 'md' | 'lg'
  className?: string
  /** Dark full-bleed content (e.g. a video player). */
  tone?: 'light' | 'dark'
  hideClose?: boolean
}

/** Accessible modal: bottom sheet on phones, centred card on larger screens. Esc closes, focus is trapped and restored. */
export function Dialog({ open, onClose, title, description, children, footer, size = 'md', className, tone = 'light', hideClose }: DialogProps) {
  const panel = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const descId = useId()
  useFocusTrap(open, panel, onClose)

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-ink-900/45 sm:items-center sm:p-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}
        >
          <motion.div
            ref={panel} role="dialog" aria-modal="true" tabIndex={-1}
            aria-labelledby={title ? titleId : undefined} aria-describedby={description ? descId : undefined}
            className={cn(
              'relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl outline-none sm:rounded-3xl',
              tone === 'dark' ? 'bg-ink-900 text-white' : 'bg-surface',
              { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' }[size],
              className,
            )}
            initial={{ y: 48, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 48, opacity: 0 }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          >
            <span aria-hidden className={cn('mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full sm:hidden', tone === 'dark' ? 'bg-white/25' : 'bg-sand-300')} />
            {(title || !hideClose) && (
              <div className={cn('flex shrink-0 items-start gap-3 px-5 pt-3 sm:px-6 sm:pt-6', !title && 'absolute right-0 top-0 z-10')}>
                {title && (
                  <div className="min-w-0 flex-1">
                    <h2 id={titleId} className={cn('font-serif text-2xl leading-tight', tone === 'dark' ? 'text-white' : 'text-ink-900')}>{title}</h2>
                    {description && <p id={descId} className={cn('mt-1.5 text-[15px]', tone === 'dark' ? 'text-white/70' : 'text-ink-500')}>{description}</p>}
                  </div>
                )}
                {!hideClose && (
                  <button
                    onClick={onClose} aria-label="Close"
                    className={cn('-mr-2 shrink-0 rounded-full p-2', tone === 'dark' ? 'text-white/70 hover:bg-white/10' : 'text-ink-500 hover:bg-sand-100')}
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
            )}
            <div className={cn('min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-4 sm:px-6 sm:pb-6', !title && hideClose && 'pt-2')}>{children}</div>
            {footer && (
              <div className={cn('shrink-0 border-t px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6', tone === 'dark' ? 'border-white/10' : 'border-sand-200')}>
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
