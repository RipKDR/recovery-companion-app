/** A 0-10 mood score in words. Mood is always written out, never shown as a colour or a face alone. */
export const moodWord = (mood: number) =>
  mood <= 2 ? 'Very low' : mood <= 4 ? 'Low' : mood <= 6 ? 'Steady' : mood <= 8 ? 'Good' : 'Very good'

export const hasMood = (mood: number | undefined): mood is number => typeof mood === 'number'

export function formatEntryDate(date: string): string {
  return new Date(date).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

/** "Sat 12 Dec, 9:41 pm": the stamp read out for a journal row. The month heading above it carries the year. */
export function formatEntryStamp(date: string): string {
  const value = new Date(date)
  const day = value.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')
  return `${day}, ${formatEntryTime(date)}`
}

/** "9:41 pm" */
export function formatEntryTime(date: string): string {
  return new Date(date).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' })
}

/** "Monday 14 December": the heading on today's page and the new-entry sheet. */
export function formatLongDay(date: Date): string {
  return date.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '')
}

/** A sortable key for the calendar day an entry was written on, in local time. */
export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** "December 2026" split into its parts, and a sortable key for grouping rows under it. */
export function monthOf(date: string): { key: string; label: string; month: string; year: string } {
  const value = new Date(date)
  const month = String(value.getMonth() + 1).padStart(2, '0')
  return {
    key: `${value.getFullYear()}-${month}`,
    label: value.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' }),
    month: value.toLocaleDateString('en-AU', { month: 'long' }),
    year: String(value.getFullYear()),
  }
}

/**
 * The question on today's page. One a day, picked by the date so it holds still for the whole day and changes
 * tomorrow.
 */
const DAILY_PROMPTS = [
  'What actually happened today?',
  'What went better than you expected?',
  'Where did you feel the pull today?',
  'Who helped today, even a little?',
  'What would you tell this morning’s version of you?',
  'What are you carrying into tonight?',
  'What did you do today that you are glad about?',
]

export function promptFor(date: Date): string {
  const start = new Date(date.getFullYear(), 0, 0).getTime()
  const dayOfYear = Math.floor((date.getTime() - start) / 86_400_000)
  return DAILY_PROMPTS[dayOfYear % DAILY_PROMPTS.length]
}
