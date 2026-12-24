import type { Meeting, MeetingCache } from '@/store/types'
import { nextWeeklyStart, withoutSeconds } from '@/components/meetings/meeting-utils'

/** The store's Meeting type only declares id/date; these fields come from the BMLT cache and favourites. */
export interface MeetingView {
  id: string
  name: string
  program: string
  dayOfWeek: number
  time: string
  location?: string
  distanceKm?: number
  reminderEnabled: boolean
  reminderMinutesBefore: number
}

export function toMeetingView(meeting: Meeting): MeetingView {
  const text = (value: unknown) => (typeof value === 'string' ? value : undefined)
  const number = (value: unknown) => (typeof value === 'number' ? value : undefined)
  return {
    id: meeting.id,
    name: meeting.name ?? '',
    program: text(meeting.program) ?? '',
    dayOfWeek: number(meeting.dayOfWeek) ?? -1,
    time: withoutSeconds(text(meeting.time) ?? ''),
    location: text(meeting.location),
    distanceKm: number(meeting.distanceKm),
    reminderEnabled: meeting.reminderEnabled ?? false,
    reminderMinutesBefore: meeting.reminderMinutesBefore ?? 0,
  }
}

function startOf(meeting: MeetingView, now: Date): Date | null {
  return nextWeeklyStart(meeting.dayOfWeek, meeting.time, now)
}

function nextStartForDisplay(meeting: MeetingView, now: Date): Date | null {
  return Number.isInteger(meeting.dayOfWeek) && meeting.dayOfWeek >= 0 && meeting.dayOfWeek <= 6 ? startOf(meeting, now) : null
}

/** Cached and favourite meetings starting within the next hour, soonest first. Uses local wall time. */
export function getMeetingsStartingSoon(cache: MeetingCache | undefined, favorites: Meeting[], now: Date = new Date()): MeetingView[] {
  const all: Meeting[] = cache ? [...cache.meetings] : []
  favorites.forEach((favorite) => {
    if (!all.some((meeting) => meeting.id === favorite.id)) all.push(favorite)
  })
  return all
    .map(toMeetingView)
    .map((meeting) => {
      const start = nextStartForDisplay(meeting, now)
      return start ? { meeting, minutes: Math.floor((start.getTime() - now.getTime()) / 60_000) } : null
    })
    .filter((entry): entry is { meeting: MeetingView; minutes: number } => !!entry && entry.minutes >= 0 && entry.minutes <= 60)
    .sort((a, b) => a.minutes - b.minutes)
    .map(({ meeting }) => meeting)
}

/** The next future reminder across saved meetings, if any. Counts calendar days explicitly. */
export function getNextReminder(meetings: Meeting[], now: Date = new Date()): { meeting: MeetingView; minutesUntil: number } | null {
  let next: MeetingView | null = null
  let soonest = Infinity
  for (const meeting of meetings.map(toMeetingView)) {
    if (!meeting.reminderEnabled || !Number.isFinite(meeting.reminderMinutesBefore)) continue
    const before = Math.max(0, meeting.reminderMinutesBefore)
    const start = nextWeeklyStart(meeting.dayOfWeek, meeting.time, new Date(now.getTime() + before * 60_000))
    if (!start) continue
    const minutes = Math.max(0, Math.ceil((start.getTime() - before * 60_000 - now.getTime()) / 60_000))
    if (minutes < soonest) {
      soonest = minutes
      next = meeting
    }
  }
  return next ? { meeting: next, minutesUntil: soonest } : null
}

export function formatMeetingTime(meeting: MeetingView): string {
  const match = /^(\d{2}):(\d{2})$/.exec(meeting.time)
  if (!match) return meeting.time
  const hour = Number(match[1])
  return `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? 'PM' : 'AM'}`
}

export function minutesUntilStart(meeting: MeetingView, now: Date = new Date()): number {
  const start = nextStartForDisplay(meeting, now)
  return start ? Math.max(0, Math.floor((start.getTime() - now.getTime()) / 60_000)) : 0
}

/** "Reminder in 3h 20m", for the next reminder across saved meetings. */
export function untilReminder(minutes: number): string {
  if (minutes < 60) return `Reminder in ${minutes} min`
  if (minutes < 24 * 60) {
    const hours = Math.floor(minutes / 60)
    const rest = minutes % 60
    return rest === 0 ? `Reminder in ${hours}h` : `Reminder in ${hours}h ${rest}m`
  }
  const days = Math.floor(minutes / (24 * 60))
  return `Reminder in ${days} ${days === 1 ? 'day' : 'days'}`
}
