import type { StepSignoff } from '@/store/types'

/** A signoff counts only with a first name and a date. */
export function hasSignoff(signoff: StepSignoff | undefined): signoff is StepSignoff {
  return Boolean(signoff && typeof signoff.name === 'string' && signoff.name.trim() && typeof signoff.dateISO === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(signoff.dateISO))
}

/** Local calendar date, so a day stored as YYYY-MM-DD never shifts with the timezone. */
export function formatSignoffDate(dateISO: string): string {
  const [year, month, day] = dateISO.split('-').map(Number)
  if (!year || !month || !day) return dateISO
  return new Date(year, month - 1, day).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** A time an answer was written, as the member's day. */
export function formatWrittenDate(iso: string): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  return at.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Today as the member's own calendar date, YYYY-MM-DD. */
export function todayLocalISO(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}
