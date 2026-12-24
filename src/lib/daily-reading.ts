/** One day's reading, from a source licensed for this app. */
export interface DailyReading {
  title: string
  body: string
  /** The copyright line the licence asks for. Always shown with the text. */
  attribution: string
}

/**
 * Where licensed readings would plug in. None is licensed, so this stays null and the page says so.
 *
 * To add one: get written permission from the copyright holder, bundle the text as a local file keyed by month and day
 * ("12-25"), and import it here. Every reading needs its attribution line. Never fetch, scrape or embed a reading: the
 * page works offline and asks no one for anything.
 */
const LICENSED: Record<string, unknown> | null = null

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

/** The licensed reading for a YYYY-MM-DD day, or null. One with a missing part, attribution included, is not shown. */
export function dailyReading(date: string, source: Record<string, unknown> | null = LICENSED): DailyReading | null {
  const entry = source?.[date.slice(5)]
  if (typeof entry !== 'object' || entry === null) return null
  const reading = {
    title: text('title' in entry && entry.title),
    body: text('body' in entry && entry.body),
    attribution: text('attribution' in entry && entry.attribution),
  }
  return reading.title && reading.body && reading.attribution ? reading : null
}
