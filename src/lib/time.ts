const DEFAULT_TIMEZONE = 'Australia/Melbourne'
const DAY_MS = 86_400_000
const MIN_CLEAN_YEAR = 1900

function safeTimeZone(timeZone?: string): string {
  if (!timeZone) return DEFAULT_TIMEZONE
  try {
    new Intl.DateTimeFormat(undefined, { timeZone })
    return timeZone
  } catch {
    return DEFAULT_TIMEZONE
  }
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < MIN_CLEAN_YEAR || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) return false
  const check = new Date(Date.UTC(year, month - 1, day))
  return check.getUTCFullYear() === year && check.getUTCMonth() === month - 1 && check.getUTCDate() === day
}

const clocks = new Map<string, Intl.DateTimeFormat>()

/** What a clock in `timeZone` shows at `at`, as if it were UTC. Throws when the name is not a time zone. */
export function zonedClockMs(at: number, timeZone: string): number {
  let clock = clocks.get(timeZone)
  if (!clock) {
    clock = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
    clocks.set(timeZone, clock)
  }
  const parts = clock.formatToParts(new Date(at))
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value ?? 0)
  return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
}

export function zonedWallTimeToUTCMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  timeZone: string,
): number {
  const targetUTC = Date.UTC(year, month - 1, day, hour, minute, 0)
  let guess = targetUTC
  for (let pass = 0; pass < 3; pass++) {
    const asUTC = zonedClockMs(guess, timeZone)
    if (asUTC === targetUTC) return guess
    guess += targetUTC - asUTC
  }
  // A missing spring-forward time oscillates between offsets and never round-trips.
  return Number.NaN
}

/** e.g. "Thu, 4 Dec 2026, 09:30 am" in the given timezone (en-AU). */
export function formatDateTime(
  date: string | number | Date,
  timeZone = DEFAULT_TIMEZONE,
  options?: Intl.DateTimeFormatOptions,
): string {
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return 'Invalid date'
  return new Intl.DateTimeFormat('en-AU', {
    timeZone: safeTimeZone(timeZone),
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...options,
  }).format(parsed)
}

/** Today's date as YYYY-MM-DD in the given timezone. */
export function getTodayDateKey(timeZone = DEFAULT_TIMEZONE, now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTimeZone(timeZone),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** The hour of the day, 0 to 23, in the given timezone. */
export function getHourIn(timeZone = DEFAULT_TIMEZONE, now: Date = new Date()): number {
  const hour = new Intl.DateTimeFormat('en-US', { timeZone: safeTimeZone(timeZone), hour: 'numeric', hourCycle: 'h23' })
    .formatToParts(now)
    .find((part) => part.type === 'hour')?.value
  const parsed = Number(hour)
  return Number.isInteger(parsed) && parsed >= 0 && parsed <= 23 ? parsed : now.getHours()
}

/** e.g. "Sat 12 Dec" in the given timezone (en-AU), for a heading that names today. */
export function formatDayLabel(timeZone = DEFAULT_TIMEZONE, now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-AU', { timeZone: safeTimeZone(timeZone), weekday: 'short', day: 'numeric', month: 'short' })
    .format(now)
    .replace(',', '')
}

export function deviceTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return undefined
  }
}

export function detectTimezone(): string {
  return safeTimeZone(deviceTimezone())
}

/**
 * Parses a stored clean date, returning null if missing, malformed, pre-1900,
 * non-4-digit year, calendar rollover, or in the future relative to `nowMs`.
 */
export function parseCleanDate(cleanDate: string | null | undefined, nowMs: number = Date.now()): Date | null {
  if (typeof cleanDate !== 'string') return null
  const trimmed = cleanDate.trim()
  if (!trimmed) return null
  // Reject >4-digit years (e.g. "20260-07-23") and invalid calendar days (e.g. "2026-02-31").
  const datePrefix = /^([+-]?\d+)-(\d{2})-(\d{2})(?:$|[T\s])/.exec(trimmed)
  if (datePrefix) {
    const yearText = datePrefix[1]!
    if (!/^\d{4}$/.test(yearText)) return null
    if (!isValidCalendarDate(Number(yearText), Number(datePrefix[2]), Number(datePrefix[3]))) return null
  }
  const parsed = new Date(trimmed)
  const ms = parsed.getTime()
  if (Number.isNaN(ms)) return null
  const utcYear = parsed.getUTCFullYear()
  if (utcYear < MIN_CLEAN_YEAR || utcYear > 9999) return null
  if (ms > nowMs) return null
  return parsed
}

/** Non-negative floored days elapsed since `cleanDate`, or null when invalid/future. */
export function getCleanDays(cleanDate: string | null | undefined, nowMs: number = Date.now()): number | null {
  const parsed = parseCleanDate(cleanDate, nowMs)
  if (!parsed) return null
  return Math.floor((nowMs - parsed.getTime()) / DAY_MS)
}

/**
 * Converts a local `YYYY-MM-DD` + `HH:mm` input in `timeZone` into a validated UTC ISO string.
 * Rejects malformed inputs, rollover dates, years < 1900, and future calendar days.
 * If `dateInput` is today in `timeZone` and `timeInput` is later today, clamps to `now`.
 */
export function buildCleanDateISO(
  dateInput: string,
  timeInput = '00:00',
  timeZone = DEFAULT_TIMEZONE,
  now: Date = new Date(),
): string | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateInput.trim())
  const timeMatch = /^(\d{2}):(\d{2})$/.exec((timeInput.trim() || '00:00'))
  if (!dateMatch || !timeMatch) return null
  const year = Number(dateMatch[1])
  const month = Number(dateMatch[2])
  const day = Number(dateMatch[3])
  const hour = Number(timeMatch[1])
  const minute = Number(timeMatch[2])
  if (!isValidCalendarDate(year, month, day) || hour > 23 || minute > 59) return null
  const tz = safeTimeZone(timeZone)
  if (dateInput.trim() > getTodayDateKey(tz, now)) return null
  const utcMs = zonedWallTimeToUTCMs(year, month, day, hour, minute, tz)
  if (!Number.isFinite(utcMs)) return null
  return new Date(Math.min(utcMs, now.getTime())).toISOString()
}

/** Extracts `YYYY-MM-DD` in `timeZone` for `<input type="date">`, or `""` when invalid/future. */
export function cleanDateInputValue(
  cleanDate: string | null | undefined,
  timeZone = DEFAULT_TIMEZONE,
  now: Date = new Date(),
): string {
  const parsed = parseCleanDate(cleanDate, now.getTime())
  if (!parsed) return ''
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTimeZone(timeZone),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(parsed)
}

/** Extracts `HH:mm` (24h) in `timeZone`, or `"00:00"` when invalid/future. */
export function cleanTimeInputValue(
  cleanDate: string | null | undefined,
  timeZone = DEFAULT_TIMEZONE,
  now: Date = new Date(),
): string {
  const parsed = parseCleanDate(cleanDate, now.getTime())
  if (!parsed) return '00:00'
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: safeTimeZone(timeZone),
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(parsed)
  const hour = parts.find((p) => p.type === 'hour')?.value ?? '00'
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00'
  return `${hour}:${minute}`
}

/** Preserves valid non-future ISO clean dates; clamps invalid or future values to `now`. */
export function sanitizeCleanDateISO(cleanDate: unknown, now: Date = new Date()): string {
  if (typeof cleanDate === 'string' && parseCleanDate(cleanDate, now.getTime())) {
    return cleanDate.trim()
  }
  return now.toISOString()
}
