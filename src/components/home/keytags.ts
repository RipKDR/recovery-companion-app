import { addDays, addMonths, addYears, intervalToDuration } from 'date-fns'

export interface KeytagSpec {
  id: string
  /** Large stamped figure, e.g. "30". */
  figure: string
  /** Small stamped unit under the figure, e.g. "DAYS". */
  unit: string
  /** Colour word used in copy: "18 days to your red keytag". */
  name: string
  colour: string
  /** Stamped-ink colour on this tag's face. */
  ink: string
  glow?: boolean
  due: (clean: Date) => Date
}

// ponytail: one English NA-style sequence. VISION §16 says colours follow fellowship and region (verify); this table is
// the seam where a content pack replaces it. Multi-year tags are generated below and capped to the latest three.
const SEQUENCE: readonly KeytagSpec[] = [
  { id: 'welcome', figure: 'IN', unit: 'WELCOME', name: 'white', colour: '#efede7', ink: '#4a4842', due: (c) => c },
  { id: '30d', figure: '30', unit: 'DAYS', name: 'orange', colour: '#f26b21', ink: '#6b2a07', due: (c) => addDays(c, 30) },
  { id: '60d', figure: '60', unit: 'DAYS', name: 'green', colour: '#1f9d55', ink: '#073a1d', due: (c) => addDays(c, 60) },
  { id: '90d', figure: '90', unit: 'DAYS', name: 'red', colour: '#d6402f', ink: '#4f0f08', due: (c) => addDays(c, 90) },
  { id: '6m', figure: '6', unit: 'MONTHS', name: 'blue', colour: '#2f6fdb', ink: '#0b2250', due: (c) => addMonths(c, 6) },
  { id: '9m', figure: '9', unit: 'MONTHS', name: 'yellow', colour: '#f2c230', ink: '#5a4300', due: (c) => addMonths(c, 9) },
  { id: '1y', figure: '1', unit: 'YEAR', name: 'glow-in-the-dark', colour: '#dcf4b8', ink: '#3f5d1d', glow: true, due: (c) => addYears(c, 1) },
  { id: '18m', figure: '18', unit: 'MONTHS', name: 'grey', colour: '#9ba1a7', ink: '#25282b', due: (c) => addMonths(c, 18) },
]

function multiYear(years: number): KeytagSpec {
  return {
    id: `${years}y`,
    figure: String(years),
    unit: 'YEARS',
    name: 'black',
    colour: '#1c1e21',
    ink: '#a3a9b0',
    due: (c) => addYears(c, years),
  }
}

/** Rebuilds specs from `earnedKeytags(...).map(t => t.id).join(',')`, so callers can key effects on a string. */
export function keytagsFromIds(ids: string): KeytagSpec[] {
  return ids
    .split(',')
    .filter(Boolean)
    .map((id) => SEQUENCE.find((tag) => tag.id === id) ?? multiYear(Number.parseInt(id, 10) || 2))
}

export function earnedKeytags(clean: Date, now: Date): KeytagSpec[] {
  const earned = SEQUENCE.filter((tag) => tag.due(clean) <= now)
  const years = intervalToDuration({ start: clean, end: now }).years ?? 0
  for (let y = Math.max(2, years - 2); y <= years; y++) earned.push(multiYear(y))
  return earned
}

/** The current tag stays in front. Each design has one back for words and voices. */
export function ringKeytags(current: KeytagSpec[], records: Record<string, unknown>): KeytagSpec[] {
  const prior = SEQUENCE.filter((tag) => records[`kept-keytag-${tag.id}`])
  const years = Object.keys(records)
    .map((key) => /^kept-keytag-([1-9]\d{0,2})y$/.exec(key))
    .flatMap((match) => match && Number(match[1]) >= 2 ? [Number(match[1])] : [])
    .filter((year) => !current.some((tag) => tag.id === `${year}y`))
    .sort((a, b) => a - b)
  const older = [...prior, ...years.slice(-3).map(multiYear)]
  return [...older.filter((tag) => !current.some((now) => now.id === tag.id)), ...current]
}

/** Key in `celebratedMilestones` for a keytag the member has picked up, so its drop onto the ring plays once. */
export function pickupId(tag: KeytagSpec): string {
  return `keytag-${tag.id}`
}

/**
 * The newest earned keytag, if the member hasn't picked it up yet. Tags under it are already on the ring: a member
 * who arrives with a year clean watches the one-year tag drop in, not every tag below it in turn.
 */
export function keytagToPickUp(clean: Date, now: Date, pickedUp: Record<string, unknown>): KeytagSpec | null {
  const newest = earnedKeytags(clean, now).at(-1)
  return newest && !pickedUp[pickupId(newest)] ? newest : null
}

/** What the tag says, read aloud: "Welcome", "30 days", "1 year". */
export function keytagLabel(tag: KeytagSpec): string {
  return tag.id === 'welcome' ? 'Welcome' : `${tag.figure} ${tag.unit.toLowerCase()}`
}

export function nextKeytag(clean: Date, now: Date): { tag: KeytagSpec; daysLeft: number } | null {
  const years = intervalToDuration({ start: clean, end: now }).years ?? 0
  const tag = SEQUENCE.find((t) => t.due(clean) > now) ?? multiYear(Math.max(2, years + 1))
  // Same 24-hour days as getCleanDays, so "N days clean" and "N days to" never disagree.
  return { tag, daysLeft: Math.ceil((tag.due(clean).getTime() - now.getTime()) / 86_400_000) }
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? '' : 's'}`
}

/** "1 year, 1 month, 15 days". Parts that are zero are left out; day 0 reads "Today". */
export function formatCleanDuration(clean: Date, now: Date): string {
  const { years = 0, months = 0, days = 0 } = intervalToDuration({ start: clean, end: now })
  const parts = [years && plural(years, 'year'), months && plural(months, 'month'), days && plural(days, 'day')].filter(Boolean)
  return parts.length ? parts.join(', ') : 'Today'
}
