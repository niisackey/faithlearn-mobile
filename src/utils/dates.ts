/** Local calendar date as YYYY-MM-DD (not UTC, so "today" matches the teacher's clock). */
export function isoDay(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(day: string, delta: number): string {
  const d = parseDay(day)
  d.setDate(d.getDate() + delta)
  return isoDay(d)
}

/** "Today", "Yesterday" or e.g. "Sun 12 Oct". */
export function dayLabel(day: string): string {
  const today = isoDay()
  if (day === today) return 'Today'
  if (day === addDays(today, -1)) return 'Yesterday'
  return parseDay(day).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}
