import type { MeetingRecord } from './types'

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MS_DAY = 86_400_000

/** Earlier versions saved the meeting list's own "19:30:00"; every reader here expects "19:30". */
export function withoutSeconds(time: string): string {
  return time.replace(/^(\d{2}:\d{2}):\d{2}$/, '$1')
}

function clockOf(time: string): [number, number] | null {
  const match = /^(\d{2}):(\d{2})$/.exec(time)
  if (!match) return null
  const hours = Number(match[1]), minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return null
  return [hours, minutes]
}

/** Line-by-line local wall time; skip a spring-forward gap rather than silently change the hour. */
function wallTime(year: number, month: number, day: number, hours: number, minutes: number): Date | null {
  const date = new Date(year, month, day, hours, minutes, 0, 0)
  return date.getHours() === hours && date.getMinutes() === minutes ? date : null
}

export function nextWeeklyStart(dayOfWeek: number, time: string, now: Date = new Date()): Date | null {
  const clock = clockOf(time)
  if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6 || !clock) return null
  const [hours, minutes] = clock
  // Start with local calendar date; offsets handle transitions and don't rely on a 24-hour day.
  for (let days = 0; days < 15; days++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 12, 0, 0, 0)
    if (day.getDay() !== dayOfWeek) continue
    const start = wallTime(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes)
    if (start && start.getTime() >= now.getTime()) return start
    if (!start) continue
  }
  return null
}

export function weeklyMinutes(dayOfWeek: number, time: string, now: Date = new Date()): number | null {
  const next = nextWeeklyStart(dayOfWeek, time, now)
  return next ? Math.floor((next.getTime() - now.getTime()) / 60_000) : null
}

/** "19:30" to "7:30 PM". */
export function formatMeetingTime(meeting: MeetingRecord): string {
  const clock = clockOf(meeting.time)
  if (!clock) return meeting.time
  const [hour, minutes] = clock
  return `${hour % 12 || 12}:${String(minutes).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`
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

/**
 * "Perth time", when an online meeting's clock differs from this phone's right now; otherwise empty.
 * ponytail: the time is labelled, not converted, so order, "Starting soon" and reminders still read it as local. Convert
 * when the list is read if members join across time zones often.
 */
export function zoneNote(meeting: MeetingRecord, now: Date = new Date()): string {
  if (meeting.format === 'in-person' || !meeting.timeZone) return ''
  const clock = (timeZone?: string) => now.toLocaleString('en-AU', { timeZone, dateStyle: 'short', timeStyle: 'short' })
  try {
    if (clock(meeting.timeZone) === clock()) return ''
  } catch {
    return ''
  }
  return `${meeting.timeZone.split('/').pop()?.replaceAll('_', ' ')} time`
}

/** When the weekly meeting next starts. A meeting already under way today counts from next week. */
export function nextOccurrence(meeting: MeetingRecord, now: Date = new Date()): Date {
  return nextWeeklyStart(meeting.dayOfWeek, meeting.time, now) ?? new Date(now.getTime() + 7 * MS_DAY)
}

/** "Today", "Tomorrow", or the weekday, comparing local calendar dates rather than elapsed hours. */
export function dayLabel(date: Date, now: Date = new Date()): string {
  const localDay = (value: Date) => Date.UTC(value.getFullYear(), value.getMonth(), value.getDate())
  const days = Math.round((localDay(date) - localDay(now)) / MS_DAY)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return DAY_NAMES[date.getDay()]
}

/** An explicit link. Never infer a country, launch an app automatically, or replace the current page. */
export const AA_FINDER_URL = 'https://www.aa.org/find-aa'

/** Checked 2026-12-12: the searchable map lives at /meeting-search/, and the old na.org PDF path was a 404. */
export const NA_AUSTRALIA_MEETINGS = {
  title: 'NA meeting map',
  detail: 'Every NA meeting in Australia, by place',
  url: 'https://www.na.org.au/multi/meeting-search/',
} as const

/** NA Australia's own meeting list, the one behind that map. Only ever used after the member picks it. */
export const NA_AUSTRALIA_LIST = 'https://www.na.org.au/main_server'

/** The host, for showing which list is in use without the whole URL. */
export function hostOf(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

function escapeICS(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

function toICSDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
}

/** A weekly recurring VEVENT for the meeting's next occurrence, one hour long. */
export function meetingToICS(meeting: MeetingRecord): string {
  const start = nextOccurrence(meeting)
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  const uid = `meeting-${meeting.id}-${Date.now()}@recovery-companion.app`
  const summary = escapeICS(meeting.name)

  let location = ''
  if (meeting.format !== 'online' && meeting.location && typeof meeting.location !== 'string') {
    const parts: string[] = []
    if (meeting.location.name) parts.push(meeting.location.name)
    if (meeting.location.address) parts.push(meeting.location.address)
    if (meeting.location.city) parts.push(meeting.location.city)
    if (meeting.location.state) parts.push(meeting.location.state)
    location = escapeICS(parts.join(', '))
  } else if (meeting.onlineDetails?.link) {
    location = escapeICS(meeting.onlineDetails.link)
  }

  const lines: string[] = [`${meeting.program} Meeting`, `Format: ${meeting.format}`]
  const kinds = kindsOf(meeting).join(', ')
  if (kinds) lines.push(`Type: ${kinds}`)
  const zone = zoneNote(meeting, start)
  if (zone) lines.push(`The start time is ${zone}`)
  if (meeting.onlineDetails) {
    if (meeting.onlineDetails.link) lines.push(`Online Link: ${meeting.onlineDetails.link}`)
    if (meeting.onlineDetails.phone) lines.push(`Phone: ${meeting.onlineDetails.phone}`)
    if (meeting.onlineDetails.accessCode) lines.push(`Access Code: ${meeting.onlineDetails.accessCode}`)
  }
  if (meeting.notes) lines.push(`Notes: ${meeting.notes}`)
  const description = escapeICS(lines.join('\\n'))
  const rrule = `RRULE:FREQ=WEEKLY;BYDAY=${['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][meeting.dayOfWeek]}`

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Recovery Companion//Meeting Export//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toICSDate(new Date())}`,
    `DTSTART:${toICSDate(start)}`,
    `DTEND:${toICSDate(end)}`,
    `SUMMARY:${summary}`,
    location ? `LOCATION:${location}` : '',
    `DESCRIPTION:${description}`,
    rrule,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter((line) => line !== '')
    .join('\r\n')
}

export function downloadICS(content: string, filename = 'meetings.ics') {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const twoDigits = (value: number) => String(value).padStart(2, '0')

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