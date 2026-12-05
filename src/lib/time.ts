const DEFAULT_TIMEZONE = 'Australia/Melbourne'

/** e.g. "Thu, 4 Dec 2026, 09:30 am" in the given timezone (en-AU). */
export function formatDateTime(
  date: string | number | Date,
  timeZone = DEFAULT_TIMEZONE,
  options?: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat('en-AU', {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...options,
  }).format(new Date(date))
}

/** Today's date as YYYY-MM-DD in the given timezone. */
export function getTodayDateKey(timeZone = DEFAULT_TIMEZONE): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(),
  )
}

export function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return DEFAULT_TIMEZONE
  }
}
