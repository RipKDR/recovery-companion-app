import { calculateDistance } from '@/lib/location'
import { hasOpenVenue, nextWeeklyStart } from './meeting-utils'
import { stateOf, type MeetingPlace } from './places'
import type { MeetingRecord } from './types'

const MINUTE = 60_000
/** How far "near you" reaches. */
export const NEAR_KM = 40

/** A weekly meeting on the day it is being looked at. */
export interface Sitting {
  meeting: MeetingRecord
  start: Date
  end: Date
}

/** A blank or silly length on the list (one says 18 hours) reads as an hour. */
export function lengthOf(meeting: MeetingRecord): number {
  const minutes = meeting.durationMinutes ?? 60
  return minutes >= 15 && minutes <= 180 ? minutes : 60
}

/** The sitting that is on now, or else the next one. */
export function sittingOf(meeting: MeetingRecord, now: Date): Sitting | null {
  const length = lengthOf(meeting) * MINUTE
  const start = nextWeeklyStart(meeting.dayOfWeek, meeting.time, new Date(now.getTime() - length + 1), meeting.timeZone)
  return start && { meeting, start, end: new Date(start.getTime() + length) }
}

/** The start to talk about: the day it was picked for until that has finished, then whatever is on now or next. */
export function startNow(meeting: MeetingRecord, picked: Date | undefined, now: Date): Date | undefined {
  if (meeting.dayOfWeek < 0 || !meeting.time) return undefined
  if (picked && picked.getTime() + lengthOf(meeting) * MINUTE > now.getTime()) return picked
  return sittingOf(meeting, now)?.start
}

export const isOn = ({ start, end }: Sitting, now: Date): boolean => start <= now && end > now

/** The meetings someone could walk into from here, with how far each one is. */
export function inPlace(meetings: readonly MeetingRecord[], place: MeetingPlace): MeetingRecord[] {
  if ('state' in place) return meetings.filter((meeting) => hasOpenVenue(meeting) && stateOf(meeting) === place.state)
  if ('area' in place) return meetings.filter((meeting) => hasOpenVenue(meeting) && meeting.area === place.area)
  return meetings.flatMap((meeting) => {
    const at = typeof meeting.location === 'object' ? meeting.location : undefined
    if (!hasOpenVenue(meeting) || !at?.lat || !at.lng) return []
    const distanceKm = calculateDistance(place.near, { lat: at.lat, lng: at.lng })
    return distanceKm <= NEAR_KM ? [{ ...meeting, distanceKm }] : []
  })
}

/**
 * Meetings to join from anywhere: the place's own, and Virtual NA's. Many are on both, so one with the same link at the
 * same time is shown once. A regional list outside Australia only counts the ones from the member's own place.
 */
export function onlineFrom(meetings: readonly MeetingRecord[], anywhere: readonly MeetingRecord[], place: MeetingPlace): MeetingRecord[] {
  const local = meetings.filter((meeting) => meeting.format !== 'in-person' && (!('area' in place) || meeting.area === place.area))
  const slot = ({ dayOfWeek, time, onlineDetails }: MeetingRecord) => (onlineDetails?.link ? `${dayOfWeek} ${time} ${onlineDetails.link.split('?')[0]}` : '')
  const listed = new Set(local.map(slot).filter(Boolean))
  return [...local, ...anywhere.filter((meeting) => !listed.has(slot(meeting)))]
}

/** Soonest first, and the closer of two that start together. */
export function sittings(meetings: readonly MeetingRecord[], now: Date): Sitting[] {
  return meetings
    .flatMap((meeting) => sittingOf(meeting, now) ?? [])
    .sort((a, b) => a.start.getTime() - b.start.getTime() || (a.meeting.distanceKm ?? 0) - (b.meeting.distanceKm ?? 0) || a.meeting.name.localeCompare(b.meeting.name))
}

/** Midnight at the start of the member's day, some days from now. */
export function dayFrom(now: Date, days: number): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
}

export function onDay(all: readonly Sitting[], day: Date): Sitting[] {
  const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
  return all.filter(({ start }) => start >= day && start < next)
}

/** "Started 10 min ago", "In 25 min", "In 3 h". */
export function startsIn({ start }: Sitting, now: Date): string {
  const minutes = Math.round((start.getTime() - now.getTime()) / MINUTE)
  if (minutes < 0) return `Started ${-minutes} min ago`
  if (minutes === 0) return 'Starting now'
  if (minutes < 60) return `In ${minutes} min`
  const hours = Math.floor(minutes / 60), rest = minutes % 60
  return hours < 4 && rest >= 5 ? `In ${hours} h ${rest} min` : `In ${hours} h`
}
