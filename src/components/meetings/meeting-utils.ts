// With its extension, so Node's checks can load this file without the bundler.
import { detectTimezone, zonedClockMs, zonedWallTimeToUTCMs } from '../../lib/time.ts'
import type { MeetingRecord } from './types'

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MS_DAY = 86_400_000
const twoDigits = (value: number) => String(value).padStart(2, '0')

/** Earlier versions saved the meeting list's own "19:30:00"; every reader here expects "19:30". */
export function withoutSeconds(time: string): string {
  const short = time.replace(/^(\d{2}:\d{2}):[0-5]\d$/, '$1')
  return clockOf(short) ? short : ''
}

function clockOf(time: string): [number, number] | null {
  const match = /^(\d{2}):(\d{2})$/.exec(time)
  if (!match) return null
  const hours = Number(match[1]), minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return null
  return [hours, minutes]
}

/** The zone the start time is in, when the list gave a real one. Without it the time is read as this phone's. */
function zoneOf(timeZone: string | undefined): string | undefined {
  if (!timeZone) return undefined
  try {
    zonedClockMs(0, timeZone)
    return timeZone
  } catch {
    return undefined
  }
}

/** Wall time in the zone, or here; skip a spring-forward gap rather than silently change the hour. */
function wallTime(year: number, month: number, day: number, hours: number, minutes: number, zone?: string): Date | null {
  if (zone) {
    const at = zonedWallTimeToUTCMs(year, month + 1, day, hours, minutes, zone)
    return Number.isNaN(at) ? null : new Date(at)
  }
  const date = new Date(year, month, day, hours, minutes, 0, 0)
  return date.getHours() === hours && date.getMinutes() === minutes ? date : null
}

/** The instant a weekly meeting next starts. Order, "Starting soon", Home, reminders and calendar files all read this. */
export function nextWeeklyStart(dayOfWeek: number, time: string, now: Date = new Date(), timeZone?: string): Date | null {
  const clock = clockOf(time)
  if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6 || !clock) return null
  const [hours, minutes] = clock
  const zone = zoneOf(timeZone)
  // Count calendar dates where the meeting is, held as UTC so that no day is 23 or 25 hours long.
  const today = zone ? zonedClockMs(now.getTime(), zone) : Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  for (let days = 0; days < 15; days++) {
    const day = new Date(today + days * MS_DAY)
    if (day.getUTCDay() !== dayOfWeek) continue
    const start = wallTime(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), hours, minutes, zone)
    if (start && start.getTime() >= now.getTime()) return start
  }
  return null
}

export function weeklyMinutes(dayOfWeek: number, time: string, now: Date = new Date(), timeZone?: string): number | null {
  const next = nextWeeklyStart(dayOfWeek, time, now, timeZone)
  return next ? Math.floor((next.getTime() - now.getTime()) / 60_000) : null
}

/** Elapsed time, not two wall-clock hours: the window can cross midnight or a clock change. */
export function startsSoon(start: Date | null, now: Date): boolean {
  return start !== null && start >= now && start.getTime() - now.getTime() <= 2 * 3_600_000
}

/** The weekday and time on the member's own clock, for the next start. */
export function localStart(
  { dayOfWeek, time, timeZone }: Pick<MeetingRecord, 'dayOfWeek' | 'time' | 'timeZone'>,
  now: Date = new Date(),
): { dayOfWeek: number; time: string } {
  const start = zoneOf(timeZone) ? nextWeeklyStart(dayOfWeek, time, now, timeZone) : null
  if (!start) return { dayOfWeek, time }
  return { dayOfWeek: start.getDay(), time: `${twoDigits(start.getHours())}:${twoDigits(start.getMinutes())}` }
}

/** "19:30" to "7:30 PM". */
export function formatTime(time: string): string {
  const clock = clockOf(time)
  if (!clock) return time
  const [hour, minutes] = clock
  return `${hour % 12 || 12}:${twoDigits(minutes)} ${hour >= 12 ? 'PM' : 'AM'}`
}

/** "in-person" as "In person", for detail lines. */
export function formatLabel(format: string): string {
  if (format === 'online') return 'Online'
  if (format === 'hybrid') return 'Hybrid'
  return 'In person'
}

/**
 * BMLT's format keys in words, the ones that decide whether a meeting suits someone first. Keys not listed here are left
 * out rather than shown as letters.
 */
const KINDS: [key: string, label: string][] = [
  ['W', 'Women'],
  ['M', 'Men'],
  ['YP', 'Young people'],
  ['LGBTQI', 'LGBTQI'],
  ['Indig', 'Indigenous'],
  ['B', 'Beginners'],
  ['C', 'Closed meeting'],
  ['O', 'Open meeting'],
  ['St', 'Steps'],
  ['Tr', 'Traditions'],
  ['BT', 'Basic Text'],
  ['LC', 'Living Clean'],
  ['JT', 'Just for Today'],
  ['S', 'Speaker'],
  ['Sp', 'Speaker'],
  ['SD', 'Speaker, then sharing'],
  ['D', 'Discussion'],
  ['WC', 'Wheelchair access'],
]

/** Every kind there is, in the order the screen lists them. */
export const KIND_LABELS = [...new Set(KINDS.map(([, label]) => label))]

/** What kind of meeting it is, in words. Empty for meetings saved before the list's keys were kept. */
export function kindsOf(meeting: MeetingRecord): string[] {
  return [...new Set(KINDS.filter(([key]) => meeting.formatKeys?.includes(key)).map(([, label]) => label))]
}

/** The list marks a hall that is shut for now with TC; the meeting may still be running online. */
export function venueClosedNote(meeting: MeetingRecord): string {
  if (!meeting.formatKeys?.includes('TC')) return ''
  return meeting.format === 'in-person' ? 'Venue closed for now' : 'Venue closed for now, online only'
}

/** Whether there is a room to go to. A closed hall is never offered as somewhere to travel. */
export function hasOpenVenue(meeting: MeetingRecord): boolean {
  return meeting.format !== 'online' && !venueClosedNote(meeting)
}

/**
 * What to say beside the member's own time: "8:00 PM Perth time" when the meeting's clock reads differently, with its
 * weekday when that differs too; or that the list gave no zone for a meeting people join from anywhere.
 */
export function zoneNote(meeting: MeetingRecord, now: Date = new Date()): string {
  const { dayOfWeek, time, format, location } = meeting
  const zone = zoneOf(meeting.timeZone)
  if (!zone) {
    if (format === 'in-person') return ''
    const town = typeof location === 'string' ? location : location?.city || location?.state
    return town ? `Time zone not given (${town})` : 'Time zone not given'
  }
  const local = localStart(meeting, now)
  if (local.time === time && local.dayOfWeek === dayOfWeek) return ''
  const day = local.dayOfWeek === dayOfWeek ? '' : `${DAY_NAMES[dayOfWeek]} `
  return `${day}${formatTime(time)} ${zone.split('/').pop()?.replaceAll('_', ' ')} time`
}

/** What must be said wherever a meeting is offered, so nobody goes to a shut hall or joins at the wrong hour. */
export function meetingWarnings(meeting: MeetingRecord, now: Date = new Date()): string[] {
  return [venueClosedNote(meeting), zoneNote(meeting, now)].filter(Boolean)
}

/** When the weekly meeting next starts. A meeting already under way today counts from next week. */
export function nextOccurrence(meeting: MeetingRecord, now: Date = new Date()): Date | null {
  return nextWeeklyStart(meeting.dayOfWeek, meeting.time, now, meeting.timeZone)
}

/** "Today", "Tomorrow", or the weekday, comparing local calendar dates rather than elapsed hours. */
export function dayLabel(date: Date, now: Date = new Date()): string {
  const localDay = (value: Date) => Date.UTC(value.getFullYear(), value.getMonth(), value.getDate())
  const days = Math.round((localDay(date) - localDay(now)) / MS_DAY)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return DAY_NAMES[date.getDay()]
}

/**
 * The question a member asks someone who would know, and the text that asks it. Names the day so that it reads the same
 * later: "tonight" only for an evening today, and a full date for anything further off or just after midnight. In
 * discreet mode only timing and the online distinction belong in the draft, never a name or place.
 */
export function askIfOn(
  meeting: MeetingRecord,
  { now = new Date(), start, from = '', discreet = false }: { now?: Date; start?: Date; from?: string; discreet?: boolean } = {},
): { title: string; text: string } {
  const kind = hasOpenVenue(meeting) || meeting.format === 'in-person' ? 'one' : 'online one'
  const say = (time: string, when: string) => {
    if (discreet) return `Hi. Do you know if ${time ? `the ${time} ${kind}` : 'it'} is ${when}?`
    return `Hi${from ? `, it’s ${from}` : ''}. Do you know if ${meeting.name.trim() || 'the meeting'} is ${when}?`
  }
  const at = start ?? nextWeeklyStart(meeting.dayOfWeek, meeting.time, now, meeting.timeZone)
  // An old record without a real day and time: ask without making one up.
  if (!at) return { title: 'Is it still on?', text: say('', 'still on') }

  const zone = zoneNote(meeting, at)
  // Never copy a free-form time or the zone's city into a discreet draft.
  const time = discreet
    ? formatTime(`${twoDigits(at.getHours())}:${twoDigits(at.getMinutes())}`) + (zone.endsWith(' time') ? ' (my time)' : '')
    : formatTime(localStart(meeting, at).time) + (zone.endsWith(' time') ? ` (${zone})` : '')
  if (at < now) return { title: 'Is it on now?', text: say(time, 'on right now') }
  const label = dayLabel(at, now)
  const hour = at.getHours()
  const near = hour >= 4 && (label === 'Today' || label === 'Tomorrow')
  const day = !near ? '' : label === 'Today' && hour >= 17 ? 'tonight' : label.toLowerCase()
  const when = day ? `on ${day}` : `still on for ${DAY_NAMES[at.getDay()]} ${at.toLocaleDateString('en-AU', { day: 'numeric', month: 'long' })}`
  return { title: day ? `Is it on ${day}?` : 'Is it still on?', text: say(time, discreet ? when : `${when} at ${time}`) }
}

/** An explicit link. Never infer a country, launch an app automatically, or replace the current page. */
export const AA_FINDER_URL = 'https://www.aa.org/find-aa'

/** Checked 2026-12-12: the searchable map lives at /meeting-search/, and the old na.org PDF path was a 404. */
export const NA_AUSTRALIA_MEETINGS = {
  title: 'NA meeting map',
  detail: 'Every NA meeting in Australia, by place',
  url: 'https://www.na.org.au/multi/meeting-search/',
} as const

/** Checked 2026-12-25: NA World Services' directory of local NA sites and phone lines. */
export const NA_WORLD_MEETINGS = {
  title: 'Local NA sites and phone lines',
  detail: 'Opens na.org. Check there before you travel.',
  url: 'https://na.org/meetingsearch/',
} as const

/** The UK's list can only be read on its own site. */
export const UKNA_MEETINGS = {
  title: 'Meetings in the UK',
  detail: 'Opens UKNA’s own finder',
  url: 'https://meetings.ukna.org/',
} as const

/** NA Australia's own meeting list, the one behind that map, and the list the app uses unless another is set in Settings. */
export const NA_AUSTRALIA_LIST = 'https://www.na.org.au/main_server'

/** A listing number belongs to its directory. Only the active directory uses bare numbers. */
export function meetingIdOnList(id: string, from = NA_AUSTRALIA_LIST, active = NA_AUSTRALIA_LIST): string {
  const at = id.indexOf('@')
  const number = at < 0 ? id : id.slice(0, at)
  const list = (at < 0 ? from : id.slice(at + 1)) || NA_AUSTRALIA_LIST
  return list === active ? number : `${number}@${list}`
}

/** The host, for showing which list is in use without the whole URL. */
export function hostOf(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

function escapeICS(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

/** 20261224T193000, from a date whose UTC fields hold the reading wanted. */
function toICSDate(date: Date): string {
  return date.toISOString().slice(0, 19).replace(/[-:]/g, '')
}

/** A calendar file must describe the zone it names: its clock changes in the year before `start`, as yearly rules. */
function toICSZone(zone: string, start: Date): string[] {
  const offset = (at: number) => zonedClockMs(at, zone) - at
  const named = (ms: number) => {
    const minutes = Math.abs(ms) / 60_000
    return `${ms < 0 ? '-' : '+'}${twoDigits(Math.floor(minutes / 60))}${twoDigits(minutes % 60)}`
  }
  const block = (kind: string, from: number, to: number, clock: string, rule: string[]) => [
    `BEGIN:${kind}`,
    `TZOFFSETFROM:${named(from)}`,
    `TZOFFSETTO:${named(to)}`,
    `DTSTART:${clock}`,
    ...rule,
    `END:${kind}`,
  ]
  const end = Math.floor(start.getTime() / 60_000) * 60_000
  const blocks: Record<string, string[]> = {}
  for (let day = end - 365 * MS_DAY; day < end; day += MS_DAY) {
    const from = offset(day), to = offset(day + MS_DAY)
    if (from === to) continue
    let before = day, after = day + MS_DAY
    while (after - before > 60_000) {
      const middle = before + Math.floor((after - before) / 120_000) * 60_000
      if (offset(middle) === from) before = middle
      else after = middle
    }
    // Written in the clock showing until then: 2 AM on the first Sunday in October, or the last (-1) in March.
    const clock = new Date(after + from)
    const date = clock.getUTCDate(), month = clock.getUTCMonth()
    const isLast = date + 7 > new Date(Date.UTC(clock.getUTCFullYear(), month + 1, 0)).getUTCDate()
    const kind = to > from ? 'DAYLIGHT' : 'STANDARD'
    blocks[kind] = block(kind, from, to, toICSDate(clock), [
      `RRULE:FREQ=YEARLY;BYMONTH=${month + 1};BYDAY=${isLast ? -1 : Math.ceil(date / 7)}${ICS_DAYS[clock.getUTCDay()]}`,
    ])
  }
  const changes = Object.values(blocks).flat()
  return [
    'BEGIN:VTIMEZONE',
    `TZID:${zone}`,
    ...(changes.length > 0 ? changes : block('STANDARD', offset(end), offset(end), '19700101T000000', [])),
    'END:VTIMEZONE',
  ]
}

/**
 * A weekly recurring VEVENT from the meeting's next start, one hour long. Its time is the wall time where the meeting is,
 * so the weekday is right and the hour stays right when clocks change.
 */
export function meetingToICS(meeting: MeetingRecord, now: Date = new Date()): string | null {
  const start = nextOccurrence(meeting, now)
  if (!start) return null
  const zone = zoneOf(meeting.timeZone) ?? detectTimezone()
  const uid = `meeting-${meeting.id}-${Date.now()}@recovery-companion.app`
  const summary = escapeICS(meeting.name)

  let location = ''
  if (hasOpenVenue(meeting) && meeting.location && typeof meeting.location !== 'string') {
    const parts: string[] = []
    if (meeting.location.name) parts.push(meeting.location.name)
    if (meeting.location.address) parts.push(meeting.location.address)
    if (meeting.location.city) parts.push(meeting.location.city)
    if (meeting.location.state) parts.push(meeting.location.state)
    location = escapeICS(parts.join(', '))
  } else if (meeting.onlineDetails?.link) {
    location = escapeICS(meeting.onlineDetails.link)
  }

  const lines: string[] = [meeting.program ? `${meeting.program} Meeting` : 'Meeting', `Format: ${meeting.format}`, ...meetingWarnings(meeting, now)]
  const kinds = kindsOf(meeting).join(', ')
  if (kinds) lines.push(`Type: ${kinds}`)
  if (meeting.onlineDetails) {
    if (meeting.onlineDetails.link) lines.push(`Online Link: ${meeting.onlineDetails.link}`)
    if (meeting.onlineDetails.phone) lines.push(`Phone: ${meeting.onlineDetails.phone}`)
    if (meeting.onlineDetails.accessCode) lines.push(`Access Code: ${meeting.onlineDetails.accessCode}`)
  }
  if (meeting.notes) lines.push(`Notes: ${meeting.notes}`)
  const description = escapeICS(lines.join('\n'))

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Recovery Companion//Meeting Export//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...toICSZone(zone, start),
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toICSDate(new Date())}Z`,
    `DTSTART;TZID=${zone}:${toICSDate(new Date(zonedClockMs(start.getTime(), zone)))}`,
    'DURATION:PT1H',
    `SUMMARY:${summary}`,
    location ? `LOCATION:${location}` : '',
    `DESCRIPTION:${description}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${ICS_DAYS[meeting.dayOfWeek]}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter((line) => line !== '')
    .join('\r\n')
}

/**
 * Today's date as YYYY-MM-DD, in the member's own time zone. The log used toISOString(), which is UTC: before 10 or 11
 * in the morning in Australia that gave yesterday's date.
 */
export function todayISODate(now: Date = new Date()): string {
  return `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`
}

/**
 * Reads a logged meeting's date. A bare YYYY-MM-DD is a calendar day where the member is, so it is read as local
 * midnight; new Date() would read it as UTC and show the day before anywhere west of Greenwich.
 */
export function parseMeetingDate(value: string | undefined): Date | null {
  if (!value) return null
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const date = day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])) : new Date(value)
  return isNaN(date.getTime()) ? null : date
}

export function createLoggedMeetingId(): string {
  return `meeting_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/** The text the meeting log shows for a location (old entries stored a plain string). */
export function describeLocation(location: MeetingRecord['location']): string {
  if (!location) return ''
  if (typeof location === 'string') return location
  return [location.name, location.address, location.city].map((part) => part?.trim()).filter(Boolean).join(', ')
}