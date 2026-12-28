import type { Meeting, MeetingCache, MeetingSearchFilters } from '@/store/types'
import type { Coordinates } from '@/lib/location'
import { withoutSeconds } from './meeting-utils'

export const FELLOWSHIPS = ['NA', 'AA', 'CA', 'SMART', 'Other']

export interface MeetingLocation {
  name: string
  address: string
  city: string
  state?: string
  zip?: string
  country: string
  lat?: number
  lng?: number
}

export interface OnlineDetails {
  platform: string
  link?: string
  phone?: string
  accessCode?: string
}

/** A meeting as the meetings screens use it: BMLT results, favourites and logged attendance. */
export interface MeetingRecord extends Meeting {
  name: string
  dayOfWeek: number
  time: string
  format: string
  /** Meeting type (open, closed, speaker...). Old logged meetings may lack it. */
  type?: string
  program: string
  source?: string
  sourceId?: string
  isFavorite: boolean
  reminderEnabled: boolean
  reminderMinutesBefore: number
  createdAtISO?: string
  updatedAtISO?: string
  /** Old logged meetings stored the location as a plain string. */
  location?: MeetingLocation | string
  distanceKm?: number
  onlineDetails?: OnlineDetails
  /** The list's own format keys, such as "O" or "St". Read them through kindsOf and isVenueClosed. */
  formatKeys?: string[]
  /** Where the start time is a wall time, such as "Australia/Perth", when the list says. */
  timeZone?: string
  /** How long it runs, when the list says. */
  durationMinutes?: number
  notes?: string
  /** The country or state it is in, by code, for meetings outside Australia. */
  area?: string
  /** The NA service body that publishes it, when the list says. */
  listedBy?: string
  /**
   * Starred or reminded, and missing from the latest search. Kept in the cache so the star outlives that search; never
   * listed as a search result.
   */
  keptAfterSearch?: boolean
}

export interface MeetingSearchCache extends MeetingCache {
  cachedAtISO?: string
  location?: Coordinates
  radiusKm?: number
  /** The reply was full, so some meetings on the list are missing from these. */
  more?: boolean
  /** No result had all the words in its name or place; these are what the list matched instead. */
  inexact?: boolean
}

export type SearchFilters = {
  program?: string
  startsSoon?: boolean
  dayOfWeek?: number[]
  timeRange?: { start: string; end: string }
  /** Kinds in the words the screen shows, from kindsOf. */
  type?: string[]
  maxDistanceKm?: number
  format?: string[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined
}

function readNumber(value: unknown): number | undefined {
  return typeof value === 'number' && !isNaN(value) ? value : undefined
}

function readStringArray(value: unknown): string[] | undefined {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : undefined
}

function readLocation(value: unknown): MeetingLocation | string | undefined {
  if (typeof value === 'string') return value
  if (!isRecord(value)) return undefined
  return {
    name: readString(value.name) ?? '',
    address: readString(value.address) ?? '',
    city: readString(value.city) ?? '',
    state: readString(value.state),
    zip: readString(value.zip),
    country: readString(value.country) ?? '',
    lat: readNumber(value.lat),
    lng: readNumber(value.lng),
  }
}

/** Lists are typed in by hand. Only a web address is ever offered as a link, and always over https. */
function readWebLink(value: unknown): string | undefined {
  const text = readString(value)?.trim() ?? ''
  try {
    // Often typed as "zoom.us/j/123". An address starts with a dotted name, so "Nil" and other words are not one.
    const url = new URL(/^([\w-]+\.)+[a-z]{2,}(?=[/?#:]|$)/i.test(text) ? `https://${text}` : text)
    if (url.protocol === 'http:') url.protocol = 'https:'
    return url.protocol === 'https:' ? url.href : undefined
  } catch {
    return undefined
  }
}

function readOnlineDetails(value: unknown): OnlineDetails | undefined {
  if (!isRecord(value)) return undefined
  return {
    platform: readString(value.platform) ?? 'other',
    link: readWebLink(value.link),
    phone: readString(value.phone),
    accessCode: readString(value.accessCode),
  }
}

/** Reads a loosely typed store meeting into the shape the screens render. */
export function toMeetingRecord(meeting: Meeting): MeetingRecord {
  const day = readNumber(meeting.dayOfWeek) ?? -1
  // Older logs kept the fellowship in type. Newer meetings use type for open, closed and similar labels.
  const type = readString(meeting.type)
  return {
    ...meeting,
    name: readString(meeting.name) ?? '',
    date: readString(meeting.date) ?? '',
    dayOfWeek: Number.isInteger(day) && day >= 0 && day <= 6 ? day : -1,
    time: withoutSeconds(readString(meeting.time) ?? ''),
    format: readString(meeting.format) ?? 'in-person',
    type,
    program: type && FELLOWSHIPS.includes(type) ? type : readString(meeting.program)?.trim() ?? '',
    source: readString(meeting.source),
    sourceId: readString(meeting.sourceId),
    isFavorite: meeting.isFavorite ?? false,
    reminderEnabled: meeting.reminderEnabled ?? false,
    reminderMinutesBefore: meeting.reminderMinutesBefore ?? 30,
    createdAtISO: readString(meeting.createdAtISO),
    updatedAtISO: readString(meeting.updatedAtISO),
    location: readLocation(meeting.location),
    distanceKm: readNumber(meeting.distanceKm),
    onlineDetails: readOnlineDetails(meeting.onlineDetails),
    formatKeys: readStringArray(meeting.formatKeys),
    timeZone: readString(meeting.timeZone),
    durationMinutes: readNumber(meeting.durationMinutes),
    notes: readString(meeting.notes),
    area: readString(meeting.area),
    listedBy: readString(meeting.listedBy),
    keptAfterSearch: meeting.keptAfterSearch === true,
  }
}

export function toSearchCache(cache: MeetingCache | undefined): MeetingSearchCache | undefined {
  if (!cache) return undefined
  const location = isRecord(cache.location) ? cache.location : undefined
  const lat = readNumber(location?.lat)
  const lng = readNumber(location?.lng)
  return {
    ...cache,
    cachedAtISO: readString(cache.cachedAtISO),
    location: lat !== undefined && lng !== undefined ? { lat, lng } : undefined,
    radiusKm: readNumber(cache.radiusKm),
    more: cache.more === true,
    inexact: cache.inexact === true,
  }
}

export function toSearchFilters(filters: MeetingSearchFilters): SearchFilters {
  const timeRange = isRecord(filters.timeRange) ? filters.timeRange : undefined
  const start = readString(timeRange?.start)
  const end = readString(timeRange?.end)
  return {
    program: readString(filters.program),
    startsSoon: typeof filters.startsSoon === 'boolean' ? filters.startsSoon : undefined,
    dayOfWeek: Array.isArray(filters.dayOfWeek)
      ? filters.dayOfWeek.filter((day): day is number => typeof day === 'number')
      : undefined,
    timeRange: start !== undefined && end !== undefined ? { start, end } : undefined,
    type: readStringArray(filters.type),
    maxDistanceKm: readNumber(filters.maxDistanceKm),
    format: readStringArray(filters.format),
  }
}
