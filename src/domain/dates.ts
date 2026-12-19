const pad = (n: number) => String(n).padStart(2, '0')

export function toLocalDate(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseLocalDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(date: string, n: number): string {
  const d = parseLocalDate(date)
  d.setDate(d.getDate() + n)
  return toLocalDate(d)
}

/** Start (local date) of the week containing `date`. */
export function weekStart(date: string, weekStartsOn: 0 | 1): string {
  const d = parseLocalDate(date)
  const diff = (d.getDay() - weekStartsOn + 7) % 7
  d.setDate(d.getDate() - diff)
  return toLocalDate(d)
}

export function formatDayLabel(date: string, today: string): string {
  if (date === today) return 'Today'
  if (date === addDays(today, -1)) return 'Yesterday'
  return parseLocalDate(date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}
