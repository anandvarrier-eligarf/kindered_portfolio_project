/** Date helpers. All times are shown in IST (the browser's local time in demos). */

export const DAY = 86_400_000

export function startOfDay(d: Date | string | number) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export function addDays(d: Date | string | number, n: number) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export function atTime(day: Date | string, hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  const x = startOfDay(day)
  x.setHours(h, m, 0, 0)
  return x
}

export function dateKey(d: Date | string | number) {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

export function isSameDay(a: Date | string, b: Date | string) {
  return dateKey(a) === dateKey(b)
}

export function fmtTime(d: Date | string) {
  return new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()
}

/** "Today", "Tomorrow", "Yesterday", or "Thu, 3 Apr". */
export function fmtDay(d: Date | string) {
  const diff = Math.round((startOfDay(d).getTime() - startOfDay(new Date()).getTime()) / DAY)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

export function fmtDayTime(d: Date | string) {
  return `${fmtDay(d)}, ${fmtTime(d)}`
}

/** "just now", "5 min ago", "3 h ago", "2 d ago", or a date. */
export function fmtAgo(d: Date | string) {
  const s = (Date.now() - new Date(d).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

/** Minutes until a time (negative if past). */
export function minutesUntil(d: Date | string) {
  return Math.round((new Date(d).getTime() - Date.now()) / 60000)
}
