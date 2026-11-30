import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes, type RefObject } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, CircleCheck, CircleAlert, Info, LoaderCircle, X } from 'lucide-react'
import { cn } from '../../components/ui'
import { tint } from '../../theme/tone'

/* ------------------------------------------------------------------ time */

/** Re-renders every `ms` so live timers (SLA, "x min ago") stay current. */
export function useNow(ms = 1000) {
  const [t, setT] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setT(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return t
}

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const on = () => setM(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [q])
  return m
}

/* ------------------------------------------------------------------ toasts */

type ToastTone = 'success' | 'error' | 'info'
interface ToastItem { id: number; tone: ToastTone; title: string; body?: string; action?: { label: string; run: () => void } }
interface ToastApi { push: (t: Omit<ToastItem, 'id'>) => void }

const ToastCtx = createContext<ToastApi>({ push: () => {} })
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const seq = useRef(0)
  const dismiss = useCallback((id: number) => setItems((x) => x.filter((i) => i.id !== id)), [])
  const push = useCallback((t: Omit<ToastItem, 'id'>) => {
    const id = ++seq.current
    setItems((x) => [...x.slice(-3), { ...t, id }])
    setTimeout(() => dismiss(id), t.action ? 7000 : 4500)
  }, [dismiss])
  const api = useMemo(() => ({ push }), [push])
  return (
    <ToastCtx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6" aria-live="polite">
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <motion.div
              key={t.id} layout
              initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl bg-ink-900 px-4 py-3 text-white shadow-lift"
              role="status"
            >
              <span className="mt-0.5 shrink-0">
                {t.tone === 'success' ? <CircleCheck size={17} className="text-sage-200" /> : t.tone === 'error' ? <CircleAlert size={17} className="text-clay-100" /> : <Info size={17} className="text-sand-200" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{t.title}</p>
                {t.body && <p className="mt-0.5 text-[13px] text-sand-200">{t.body}</p>}
              </div>
              {t.action && (
                <button
                  className="shrink-0 rounded-md px-2 py-1 text-[13px] font-semibold text-sage-200 hover:bg-white/10"
                  onClick={() => { t.action!.run(); dismiss(t.id) }}
                >{t.action.label}</button>
              )}
              <button aria-label="Dismiss" className="shrink-0 rounded-md p-0.5 text-sand-200 hover:bg-white/10" onClick={() => dismiss(t.id)}><X size={15} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}

/* ------------------------------------------------------------------ buttons */

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-soft'
export function Btn({
  variant = 'secondary', size = 'md', loading, className, children, disabled, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md'; loading?: boolean }) {
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45',
        size === 'sm' ? 'h-8 px-2.5 text-[13px]' : 'h-9 px-3.5 text-sm',
        {
          primary: 'bg-sage-700 text-white hover:bg-sage-900',
          secondary: 'bg-surface text-ink-900 ring-1 ring-sand-300 hover:bg-sand-50',
          ghost: 'text-ink-700 hover:bg-sand-100',
          danger: 'bg-danger text-white hover:brightness-95',
          'danger-soft': 'bg-danger-soft text-danger hover:brightness-[0.97]',
        }[variant],
        className,
      )}
      {...props}
    >
      {loading && <LoaderCircle size={15} className="animate-spin" />}
      {children}
    </button>
  )
}

/* ------------------------------------------------------------------ surfaces */

export function Panel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-xl bg-surface ring-1 ring-sand-200 shadow-[0_1px_2px_rgb(31_42_46/0.04)]', className)} {...props} />
}

export function PanelHeader({ title, sub, action }: { title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-sand-200 px-4 py-3">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-ink-900">{title}</h2>
        {sub && <p className="mt-0.5 text-[13px] text-ink-500">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

export function PageHeader({ title, sub, actions, back }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  return (
    <div className="mb-5">
      {back}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold tracking-tight text-ink-900">{title}</h1>
          {sub && <p className="mt-1 text-sm text-ink-500">{sub}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}

const TONES = {
  neutral: 'bg-sand-100 text-ink-700',
  green: 'bg-sage-50 text-sage-700 ring-sage-100',
  amber: 'bg-family-soft text-[#7a4f12]',
  red: 'bg-danger-soft text-danger',
  blue: 'bg-campus-soft text-[#30478a]',
  purple: 'bg-pride-soft text-[#5e3a8f]',
} as const
export type Tone = keyof typeof TONES

export function Pill({ tone = 'neutral', children, dot, className }: { tone?: Tone; children: ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-semibold', TONES[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

export function Empty({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      {icon && <div className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-sand-100 text-ink-500">{icon}</div>}
      <p className="font-semibold text-ink-900">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-ink-500">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-sand-100', className)} />
}

export function Field({ label, hint, children, error }: { label: string; hint?: string; children: ReactNode; error?: string }) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-semibold text-ink-900">{label}</label>
      <FieldIdCtx.Provider value={id}>{children}</FieldIdCtx.Provider>
      {error ? <p className="text-xs font-medium text-danger">{error}</p> : hint && <p className="text-xs text-ink-500">{hint}</p>}
    </div>
  )
}
const FieldIdCtx = createContext<string | undefined>(undefined)
const useFieldId = () => useContext(FieldIdCtx)

const inputCls = 'w-full rounded-lg bg-surface px-3 text-sm text-ink-900 outline-none ring-1 ring-sand-300 transition placeholder:text-ink-500/70 focus:ring-2 focus:ring-sage-500'
export function TextInput({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  const id = useFieldId()
  return <input id={id} className={cn(inputCls, 'h-9', className)} {...p} />
}
export function TextArea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useFieldId()
  return <textarea id={id} className={cn(inputCls, 'min-h-24 py-2 leading-relaxed', className)} {...p} />
}
export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useFieldId()
  return (
    <select id={p.id ?? id} className={cn(inputCls, 'h-9 cursor-pointer pr-8', className)} {...p}>{children}</select>
  )
}

/** Compact segmented control for filters. */
export function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg bg-sand-100 p-0.5">
      {options.map((o) => (
        <button
          key={String(o.value)} role="radio" aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn('h-8 rounded-md px-2.5 text-[13px] font-semibold transition-colors',
            value === o.value ? 'bg-surface text-ink-900 shadow-[0_1px_2px_rgb(31_42_46/0.1)]' : 'text-ink-500 hover:text-ink-900')}
        >{o.label}</button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ overlays */

function useEsc(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [open, onClose])
}

/** Focus the first focusable element when an overlay opens, and restore focus when it closes. */
function useFocusIn(open: boolean, ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const t = setTimeout(() => {
      const el = ref.current?.querySelector<HTMLElement>('[data-autofocus], textarea, input, select, button:not([data-close])')
      el?.focus()
    }, 30)
    return () => { clearTimeout(t); prev?.focus?.() }
  }, [open, ref])
}

export function Dialog({ open, onClose, title, children, footer, tone, width = 'max-w-lg' }: {
  open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; tone?: 'danger'; width?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEsc(open, onClose)
  useFocusIn(open, ref)
  const id = useId()
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-ink-900/35 p-0 sm:items-center sm:p-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}
        >
          <motion.div
            ref={ref} role="dialog" aria-modal aria-labelledby={id}
            className={cn('flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-surface shadow-lift sm:rounded-2xl', width)}
            initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className={cn('flex items-start justify-between gap-3 border-b px-5 py-4', tone === 'danger' ? 'border-danger-soft bg-danger-soft/40' : 'border-sand-200')}>
              <h2 id={id} className={cn('text-base font-semibold', tone === 'danger' ? 'text-danger' : 'text-ink-900')}>{title}</h2>
              <button data-close onClick={onClose} aria-label="Close" className="-mr-1 rounded-md p-1 text-ink-500 hover:bg-sand-100"><X size={18} /></button>
            </div>
            <div className="overflow-y-auto px-5 py-4 text-sm text-ink-700">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-sand-200 bg-sand-50/60 px-5 py-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export function Drawer({ open, onClose, title, sub, children, footer }: {
  open: boolean; onClose: () => void; title: ReactNode; sub?: ReactNode; children: ReactNode; footer?: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEsc(open, onClose)
  useFocusIn(open, ref)
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 bg-ink-900/25" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.aside
            ref={ref} role="dialog" aria-modal aria-label={typeof title === 'string' ? title : 'Details'}
            className="absolute inset-y-0 right-0 flex w-full max-w-[520px] flex-col bg-surface shadow-lift"
            initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-sand-200 px-5 py-4">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-ink-900">{title}</h2>
                {sub && <div className="mt-0.5 text-[13px] text-ink-500">{sub}</div>}
              </div>
              <button data-close onClick={onClose} aria-label="Close panel" className="-mr-1 rounded-md p-1 text-ink-500 hover:bg-sand-100"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
            {footer && <div className="flex flex-wrap gap-2 border-t border-sand-200 bg-sand-50/60 px-5 py-3">{footer}</div>}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Confirmation with an optional required reason. Handles its own loading state. */
export function ConfirmDialog({
  open, onClose, title, body, confirmLabel, tone, reasonLabel, reasonPlaceholder, reasonOptions, onConfirm,
}: {
  open: boolean; onClose: () => void; title: string; body?: ReactNode; confirmLabel: string; tone?: 'danger'
  reasonLabel?: string; reasonPlaceholder?: string; reasonOptions?: string[]
  onConfirm: (reason: string) => Promise<void> | void
}) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [touched, setTouched] = useState(false)
  useEffect(() => { if (open) { setReason(''); setTouched(false); setBusy(false) } }, [open])
  const needs = !!reasonLabel
  const invalid = needs && reason.trim().length < 4
  const go = async () => {
    setTouched(true)
    if (invalid) return
    setBusy(true)
    try { await onConfirm(reason.trim()) } finally { setBusy(false) }
    onClose()
  }
  return (
    <Dialog
      open={open} onClose={busy ? () => {} : onClose} title={title} tone={tone}
      footer={<>
        <Btn variant="ghost" onClick={onClose} disabled={busy}>Cancel</Btn>
        <Btn variant={tone === 'danger' ? 'danger' : 'primary'} onClick={go} loading={busy}>{confirmLabel}</Btn>
      </>}
    >
      {body && <div className="space-y-2 leading-relaxed">{body}</div>}
      {needs && (
        <div className="mt-4 space-y-2">
          {reasonOptions && (
            <div className="flex flex-wrap gap-1.5">
              {reasonOptions.map((o) => (
                <button key={o} onClick={() => setReason(o)} className={cn('rounded-md px-2 py-1 text-xs font-semibold ring-1', reason === o ? 'bg-sage-700 text-white ring-sage-700' : 'bg-surface text-ink-700 ring-sand-300 hover:bg-sand-50')}>{o}</button>
              ))}
            </div>
          )}
          <Field label={reasonLabel!} error={touched && invalid ? 'A reason is required (it is saved to the audit log).' : undefined} hint="Saved to the audit log.">
            <TextArea value={reason} onChange={(e) => setReason(e.target.value)} placeholder={reasonPlaceholder} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) go() }} />
          </Field>
        </div>
      )}
    </Dialog>
  )
}

/* ------------------------------------------------------------------ data table */

export interface Col<T> {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  sort?: (row: T) => string | number
  className?: string
  /** Hide on tablet widths (still shown on phone cards and desktop). */
  wide?: boolean
  align?: 'right'
}

export type SortState = { key: string; dir: 'asc' | 'desc' } | null

export function sortRows<T>(rows: T[], cols: Col<T>[], sort: SortState) {
  if (!sort) return rows
  const col = cols.find((c) => c.key === sort.key)
  if (!col?.sort) return rows
  const f = col.sort
  return [...rows].sort((a, b) => {
    const x = f(a), y = f(b)
    const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))
    return sort.dir === 'asc' ? r : -r
  })
}

/** Dense table on tablet/desktop, stacked cards on phones. */
export function DataTable<T>({
  rows, cols, rowKey, onRowClick, sort, onSort, empty, activeKey, cardTitle,
}: {
  rows: T[]; cols: Col<T>[]; rowKey: (r: T) => string; onRowClick?: (r: T) => void
  sort?: SortState; onSort?: (s: SortState) => void; empty?: ReactNode; activeKey?: string
  /** Column key used as the card heading on phones. */
  cardTitle?: string
}) {
  const toggle = (key: string) => {
    if (!onSort) return
    if (!sort || sort.key !== key) onSort({ key, dir: 'desc' })
    else if (sort.dir === 'desc') onSort({ key, dir: 'asc' })
    else onSort(null)
  }
  if (rows.length === 0) return <>{empty}</>
  const titleCol = cols.find((c) => c.key === cardTitle) ?? cols[0]
  return (
    <>
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-sand-200 bg-sand-50/70">
              {cols.map((c) => (
                <th
                  key={c.key} scope="col"
                  aria-sort={sort?.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={cn('h-9 whitespace-nowrap px-3 font-semibold text-ink-500 first:pl-4 last:pr-4', c.wide && 'hidden lg:table-cell', c.align === 'right' && 'text-right', c.className)}
                >
                  {c.sort && onSort ? (
                    <button onClick={() => toggle(c.key)} className={cn('inline-flex items-center gap-1 hover:text-ink-900', sort?.key === c.key && 'text-ink-900')}>
                      {c.header}
                      {sort?.key === c.key ? (sort.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : <ChevronsUpDown size={12} className="text-ink-300" />}
                    </button>
                  ) : c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const k = rowKey(r)
              return (
                <tr
                  key={k}
                  onClick={onRowClick ? () => onRowClick(r) : undefined}
                  onKeyDown={onRowClick ? (e) => { if (e.key === 'Enter') onRowClick(r) } : undefined}
                  tabIndex={onRowClick ? 0 : undefined}
                  className={cn('border-b border-sand-100 last:border-0', onRowClick && 'cursor-pointer hover:bg-sand-50 focus-visible:bg-sand-50', activeKey === k && 'bg-sage-50/60 hover:bg-sage-50')}
                >
                  {cols.map((c) => (
                    <td key={c.key} className={cn('h-11 px-3 align-middle text-ink-700 first:pl-4 last:pr-4', c.wide && 'hidden lg:table-cell', c.align === 'right' && 'text-right tabular-nums', c.className)}>{c.cell(r)}</td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <ul className="divide-y divide-sand-100 sm:hidden">
        {rows.map((r) => (
          <li key={rowKey(r)}>
            <button onClick={onRowClick ? () => onRowClick(r) : undefined} className="block w-full px-4 py-3 text-left active:bg-sand-50" disabled={!onRowClick}>
              <div className="mb-1.5 text-sm font-semibold text-ink-900">{titleCol.cell(r)}</div>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-[13px]">
                {cols.filter((c) => c !== titleCol).map((c) => (
                  <div key={c.key} className="min-w-0">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-ink-500">{c.header}</dt>
                    <dd className="truncate text-ink-700">{c.cell(r)}</dd>
                  </div>
                ))}
              </dl>
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

export function Pager({ page, pages, total, from, to, onPage }: { page: number; pages: number; total: number; from: number; to: number; onPage: (p: number) => void }) {
  if (total === 0) return null
  return (
    <div className="flex items-center justify-between gap-3 border-t border-sand-200 px-4 py-2.5 text-[13px] text-ink-500">
      <span className="tabular-nums">{from}–{to} of {total}</span>
      <div className="flex items-center gap-1">
        <Btn size="sm" variant="ghost" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={15} /></Btn>
        <span className="px-1 tabular-nums">Page {page} of {pages}</span>
        <Btn size="sm" variant="ghost" aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={15} /></Btn>
      </div>
    </div>
  )
}

export function usePaged<T>(rows: T[], size: number, resetKey: unknown) {
  const [page, setPage] = useState(1)
  useEffect(() => setPage(1), [resetKey])
  const pages = Math.max(1, Math.ceil(rows.length / size))
  const p = Math.min(page, pages)
  const slice = rows.slice((p - 1) * size, p * size)
  return { slice, page: p, pages, setPage, total: rows.length, from: rows.length ? (p - 1) * size + 1 : 0, to: Math.min(p * size, rows.length) }
}

/* ------------------------------------------------------------------ misc */

export function downloadCsv(filename: string, rows: (string | number | undefined | null)[][]) {
  const esc = (v: string | number | undefined | null) => {
    const s = v == null ? '' : String(v)
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold text-ink-500">{label}</p>
      <p className="mt-0.5 truncate text-base font-semibold tabular-nums text-ink-900">{value}</p>
      {sub && <p className="text-xs text-ink-500">{sub}</p>}
    </div>
  )
}

export function Initials({ name, hue = 30, size = 32 }: { name: string; hue?: number; size?: number }) {
  const ini = name.replace('Dr. ', '').split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '?'
  return (
    <span
      aria-hidden className="grid shrink-0 place-items-center rounded-full font-semibold text-ink-900"
      style={{ width: size, height: size, fontSize: size * 0.38, background: tint(hue, 45, 88) }}
    >{ini}</span>
  )
}

export function Progress({ value, tone = 'green', className }: { value: number; tone?: 'green' | 'amber' | 'red'; className?: string }) {
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-sand-100', className)} role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn('h-full rounded-full', { green: 'bg-sage-500', amber: 'bg-warning', red: 'bg-danger' }[tone])} style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} />
    </div>
  )
}
