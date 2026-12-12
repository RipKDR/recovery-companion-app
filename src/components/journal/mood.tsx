/** A 0-10 mood score in words. Mood is always written out, never shown as a colour or a face alone. */
export const moodWord = (mood: number) =>
  mood <= 2 ? 'Very low' : mood <= 4 ? 'Low' : mood <= 6 ? 'Steady' : mood <= 8 ? 'Good' : 'Very good'

export const hasMood = (mood: number | undefined): mood is number => typeof mood === 'number'

export function formatEntryDate(date: string): string {
  return new Date(date).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

/** "Sat 12 Dec · 9:41 pm": the stamp on a journal row. The month heading above it carries the year. */
export function formatEntryStamp(date: string): string {
  const value = new Date(date)
  const day = value.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')
  const time = value.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' })
  return `${day} · ${time}`
}

/** "December 2026", and a sortable key for grouping rows under it. */
export function monthOf(date: string): { key: string; label: string } {
  const value = new Date(date)
  const month = String(value.getMonth() + 1).padStart(2, '0')
  return {
    key: `${value.getFullYear()}-${month}`,
    label: value.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' }),
  }
}
