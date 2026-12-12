import type { Meeting, MeetingCache } from '@/store/types'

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
    time: text(meeting.time) ?? '00:00',
    location: text(meeting.location),
    distanceKm: number(meeting.distanceKm),
    reminderEnabled: meeting.reminderEnabled ?? false,
    reminderMinutesBefore: meeting.reminderMinutesBefore ?? 0,
  }
}

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

/** Cached and favourite meetings starting within the next hour, soonest first. */
export function getMeetingsStartingSoon(cache: MeetingCache | undefined, favorites: Meeting[]): MeetingView[] {
  const now = new Date()
  const today = now.getDay()
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const all: Meeting[] = cache ? [...cache.meetings] : []
  favorites.forEach((favorite) => {
    if (!all.find((meeting) => meeting.id === favorite.id)) all.push(favorite)
  })
  return all
    .map(toMeetingView)
    .filter((meeting) => {
      if (meeting.dayOfWeek !== today) return false
      const start = toMinutes(meeting.time)
      return start >= nowMinutes && start <= nowMinutes + 60
    })
    .sort((a, b) => toMinutes(a.time) - toMinutes(b.time))
}

/** The next reminder to fire across all meetings with reminders, if any. */
export function getNextReminder(meetings: Meeting[]): { meeting: MeetingView; minutesUntil: number } | null {
  if (meetings.length === 0) return null
  const now = new Date()
  const today = now.getDay()
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  let next: MeetingView | null = null
  let soonest = Infinity
  for (const meeting of meetings.map(toMeetingView)) {
    if (!meeting.reminderEnabled) continue
    const reminderMinutes = toMinutes(meeting.time) - meeting.reminderMinutesBefore
    let daysAhead = (meeting.dayOfWeek - today + 7) % 7
    if (daysAhead === 0 && reminderMinutes <= nowMinutes) daysAhead = 7
    const minutesUntil = daysAhead * 24 * 60 + reminderMinutes - nowMinutes
    if (minutesUntil >= 0 && minutesUntil < soonest) {
      soonest = minutesUntil
      next = meeting
    }
  }
  return next ? { meeting: next, minutesUntil: soonest } : null
}

export function formatMeetingTime(meeting: MeetingView): string {
  const [hourText, minutes] = meeting.time.split(':')
  const hour = parseInt(hourText, 10)
  return `${hour % 12 || 12}:${minutes} ${hour >= 12 ? 'PM' : 'AM'}`
}

export function minutesUntilStart(meeting: MeetingView): number {
  const [hours, minutes] = meeting.time.split(':').map(Number)
  const now = new Date()
  const start = new Date(now)
  start.setHours(hours, minutes, 0, 0)
  return Math.max(0, Math.floor((start.getTime() - now.getTime()) / 60_000))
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
