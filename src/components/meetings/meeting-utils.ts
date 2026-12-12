import type { MeetingRecord } from './types'

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** "19:30" to "7:30 PM". */
export function formatMeetingTime(meeting: MeetingRecord): string {
  const [hours, minutes] = meeting.time.split(':')
  const hour = parseInt(hours, 10)
  const period = hour >= 12 ? 'PM' : 'AM'
  return `${hour % 12 || 12}:${minutes} ${period}`
}

/** "in-person" as "In person", for detail lines. */
export function formatLabel(format: string): string {
  if (format === 'online') return 'Online'
  if (format === 'hybrid') return 'Hybrid'
  return 'In person'
}

type Region = 'US' | 'CA' | 'UK' | 'AU'

function detectRegion(profileTimeZone?: string): Region {
  try {
    const timeZone = profileTimeZone || Intl.DateTimeFormat().resolvedOptions().timeZone
    if (
      timeZone.includes('America/New_York') ||
      timeZone.includes('America/Chicago') ||
      timeZone.includes('America/Denver') ||
      timeZone.includes('America/Los_Angeles')
    )
      return 'US'
    if (timeZone.includes('America/Toronto') || timeZone.includes('America/Vancouver')) return 'CA'
    if (timeZone.includes('Europe/London')) return 'UK'
    if (timeZone.includes('Australia')) return 'AU'
  } catch {
    // Fall through to the default region.
  }
  return 'US'
}

const MEETING_GUIDE_WEBSITES: Record<string, string> = {
  US: 'https://www.aa.org/find-aa/meetings',
  CA: 'https://www.aa.org/find-aa/meetings',
  UK: 'https://www.alcoholics-anonymous.org.uk/find-a-meeting',
  AU: 'https://www.aa.org.au/find-a-meeting',
}

function meetingGuideWebsite(region: string = 'US'): string {
  return MEETING_GUIDE_WEBSITES[region] || MEETING_GUIDE_WEBSITES.US
}

/**
 * Tries the meetingguide:// app link, falling back to the regional AA website after 2 s.
 * The original passed the profile timezone straight in as a region code, so it always fell back to the US site.
 */
export function openMeetingGuide(meetingId?: string, timeZone?: string) {
  const resolvedRegion = detectRegion(timeZone)
  const href = meetingId ? `meetingguide://meeting/${meetingId}` : 'meetingguide://'
  const link = document.createElement('a')
  link.href = href
  link.style.display = 'none'
  document.body.appendChild(link)
  let opened = false
  const fallback = setTimeout(() => {
    if (!opened) window.open(meetingGuideWebsite(resolvedRegion), '_blank')
    document.body.removeChild(link)
  }, 2000)
  try {
    link.click()
    opened = true
    clearTimeout(fallback)
    document.body.removeChild(link)
  } catch {
    clearTimeout(fallback)
    document.body.removeChild(link)
    window.open(meetingGuideWebsite(resolvedRegion), '_blank')
  }
}

function escapeICS(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
}

function toICSDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
}

/** When the weekly meeting next starts. A meeting that started earlier today counts from next week. */
export function nextOccurrence(meeting: MeetingRecord, now: Date = new Date()): Date {
  const today = now.getDay()
  const [hours = 0, minutes = 0] = meeting.time.split(':').map(Number)
  const next = new Date(now)
  next.setDate(now.getDate() + ((meeting.dayOfWeek - today + 7) % 7))
  next.setHours(hours, minutes, 0, 0)
  if (meeting.dayOfWeek === today && next <= now) next.setDate(next.getDate() + 7)
  return next
}

/** "Today", "Tomorrow", or the weekday, for when a meeting next starts. */
export function dayLabel(date: Date, now: Date = new Date()): string {
  const startOfDay = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  const days = Math.round((startOfDay(date) - startOfDay(now)) / 86_400_000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return DAY_NAMES[date.getDay()]
}

/** A weekly recurring VEVENT for the meeting's next occurrence, one hour long. */
export function meetingToICS(meeting: MeetingRecord): string {
  const start = nextOccurrence(meeting)
  const end = new Date(start.getTime() + 60 * 60 * 1000)
  const uid = `meeting-${meeting.id}-${Date.now()}@recovery-companion.app`
  const summary = escapeICS(meeting.name)

  let location = ''
  if (meeting.location && typeof meeting.location !== 'string') {
    const parts: string[] = []
    if (meeting.location.name) parts.push(meeting.location.name)
    if (meeting.location.address) parts.push(meeting.location.address)
    if (meeting.location.city) parts.push(meeting.location.city)
    if (meeting.location.state) parts.push(meeting.location.state)
    location = escapeICS(parts.join(', '))
  } else if (meeting.onlineDetails?.link) {
    location = escapeICS(meeting.onlineDetails.link)
  }

  const lines: string[] = [`${meeting.program} Meeting`, `Format: ${meeting.format}`, `Type: ${meeting.type}`]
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
