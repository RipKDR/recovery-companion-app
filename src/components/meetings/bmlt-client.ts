import { calculateDistance, coarse, type Coordinates } from '@/lib/location'
import type { Meeting } from '@/store/types'
import { kindsOf, localStart, weeklyMinutes } from './meeting-utils'
import { toMeetingRecord as readStoredMeeting, type MeetingLocation, type MeetingRecord, type MeetingSearchCache, type SearchFilters } from './types'

const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const TIMEOUT_MS = 10_000
/** A whole region's list is a few hundred kilobytes, loaded behind whatever is already on the screen. */
const WHOLE_LIST_TIMEOUT_MS = 45_000
const RETRY_DELAY_MS = 1000
/** The most rows asked for at once. Keeps a search for a whole state small on a slow phone. */
const PAGE_SIZE = 300

export interface BmltConfig {
  apiRoot?: string
  apiKey?: string
}

/** What one search asks the server for. Only "near" carries a position. */
export type MeetingSearch = { near: Coordinates; radiusKm: number } | { words: string } | { online: true } | { everything: true }

/** The only fields asked for, so replies stay small. All of them are text in a BMLT `GetSearchResults` row. */
const FIELDS = [
  'id_bigint',
  'meeting_name',
  'weekday_tinyint',
  'start_time',
  'duration_time',
  'time_zone',
  'venue_type',
  'formats',
  'latitude',
  'longitude',
  'location_text',
  'location_info',
  'location_street',
  'location_municipality',
  'location_province',
  'location_postal_code_1',
  'location_nation',
  'virtual_meeting_link',
  'phone_meeting_number',
  'virtual_meeting_additional_info',
  'comments',
] as const

type BmltMeetingRow = Partial<Record<(typeof FIELDS)[number], string>>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function field(row: Record<string, unknown>, key: string): string | undefined {
  const value = row[key]
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return undefined
}

function toBmltRow(row: unknown): BmltMeetingRow {
  const source = isRecord(row) ? row : {}
  return Object.fromEntries(FIELDS.map((key) => [key, field(source, key)]))
}

/**
 * One more try when the connection drops. A server that answered, or took ten seconds, is not asked again: the member
 * is waiting, and the saved results are on the screen.
 */
async function request(url: URL, headers: Record<string, string>, signal?: AbortSignal, timeoutMs = TIMEOUT_MS): Promise<{ response: Response; text: string }> {
  for (let attempt = 0; ; attempt++) {
    signal?.throwIfAborted()
    const controller = new AbortController()
    const stop = () => controller.abort()
    signal?.addEventListener('abort', stop)
    const timeout = setTimeout(stop, timeoutMs)
    try {
      const response = await fetch(url, { headers, signal: controller.signal, cache: 'no-store' })
      return { response, text: await response.text() }
    } catch (error) {
      if (controller.signal.aborted) throw new Error('BMLT API request timed out. Please try again.')
      if (attempt > 0) throw new Error(`Network error: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      clearTimeout(timeout)
      signal?.removeEventListener('abort', stop)
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS))
  }
}

/**
 * Format ids are numbered differently on every server (7 is "children welcome" on NA Australia's), so only venue_type
 * and the lettered format keys say how a meeting is held.
 */
function venueFormat(row: BmltMeetingRow, formatKeys: string[]): string {
  const byVenue = { '1': 'in-person', '2': 'online', '3': 'hybrid' }[row.venue_type ?? '']
  if (byVenue) return byVenue
  if (formatKeys.includes('HY')) return 'hybrid'
  return formatKeys.includes('VM') ? 'online' : 'in-person'
}

/**
 * BMLT weekdays run 1 (Sunday) to 7 (Saturday); JavaScript's run 0 (Sunday) to 6. The original mapped 7 to 0 and kept
 * the rest, which put every meeting a day late (Sunday's on Monday) and Saturday's on Sunday.
 */
function toDayOfWeek(weekday: string | undefined): number | null {
  const day = Number(weekday)
  if (!Number.isInteger(day) || day < 1 || day > 7) return null
  return day - 1
}

function cleanTime(value: string | undefined): string | null {
  const match = value ? /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(value.trim()) : null
  if (!match) return null
  const hours = Number(match[1]), minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return null
  return `${String(hours).padStart(2, '0')}:${match[2]}`
}

/** "01:30:00" as 90. */
function minutesLong(value: string | undefined): number | undefined {
  const match = /^(\d{1,2}):(\d{2})/.exec(value ?? '')
  return match ? Number(match[1]) * 60 + Number(match[2]) : undefined
}

/** `from` must already be coarse, because the distance is saved. */
function toMeetingRecord(row: BmltMeetingRow, from: Coordinates | null): MeetingRecord | null {
  const dayOfWeek = toDayOfWeek(row.weekday_tinyint)
  const time = cleanTime(row.start_time)
  const id = row.id_bigint?.trim()
  if (!id || dayOfWeek === null || time === null) return null
  const formatKeys = (row.formats ?? '').split(',').map((key) => key.trim()).filter(Boolean)
  const format = venueFormat(row, formatKeys)

  const nowISO = new Date().toISOString()
  const meeting: MeetingRecord = {
    id: `bmlt_${id}`,
    // ponytail: BMLT results have no attendance date; the store's Meeting type requires one, so it stays empty.
    date: '',
    name: row.meeting_name || 'NA Meeting',
    dayOfWeek,
    time,
    durationMinutes: minutesLong(row.duration_time),
    timeZone: row.time_zone || undefined,
    format,
    formatKeys,
    program: 'NA',
    source: 'bmlt',
    sourceId: id,
    isFavorite: false,
    reminderEnabled: false,
    reminderMinutesBefore: 30,
    createdAtISO: nowISO,
    updatedAtISO: nowISO,
  }

  // An online meeting keeps its town so it can be found by name, but no street or point: nobody should travel there.
  const online = format === 'online'
  const location: MeetingLocation = {
    name: (!online && row.location_text) || '',
    address: (!online && row.location_street) || '',
    city: row.location_municipality || '',
    state: row.location_province,
    zip: row.location_postal_code_1,
    country: row.location_nation || '',
  }
  const lat = Number(row.latitude), lng = Number(row.longitude)
  if (!online && lat && lng && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    location.lat = lat
    location.lng = lng
    if (from) meeting.distanceKm = calculateDistance(from, { lat, lng })
  }
  meeting.location = location
  // In-person rows can carry an old video link too. It is only offered where the meeting really is online.
  if (format !== 'in-person') {
    meeting.onlineDetails = {
      platform: 'other',
      link: row.virtual_meeting_link,
      phone: row.phone_meeting_number,
      accessCode: row.virtual_meeting_additional_info,
    }
  }
  meeting.notes = [online ? '' : row.location_info, row.comments].filter(Boolean).join('\n') || undefined
  return meeting
}

/** One row of a `GetSearchResults` reply, however it got here. Null when it has no day or time to go by. */
export const readRow = (row: unknown): MeetingRecord | null => toMeetingRecord(toBmltRow(row), null)

/** Without accents, so "sao" finds São Paulo and "lodz" finds Łódź. */
const folded = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('ł', 'l').replaceAll('ø', 'o')

/** Whether every word is somewhere in the meeting's name, venue, suburb, state or postcode. */
export function matchesWords(meeting: MeetingRecord, words: string): boolean {
  const { location } = meeting
  const place = typeof location === 'string' ? [location] : [location?.name, location?.city, location?.state, location?.zip]
  const text = folded([meeting.name, ...place].join(' '))
  return folded(words).split(/[\s,]+/).every((word) => text.includes(word))
}

export function applyFilters(meetings: MeetingRecord[], filters: SearchFilters, now: Date = new Date()): MeetingRecord[] {
  let results = meetings
  const { program, dayOfWeek, timeRange, type, maxDistanceKm, format } = filters
  if (program) results = results.filter((meeting) => meeting.program === program)
  if (format && format.length > 0) results = results.filter((meeting) => format.includes(meeting.format))
  // The day and time on the member's own clock, as the rows show them.
  if (dayOfWeek && dayOfWeek.length > 0) results = results.filter((meeting) => dayOfWeek.includes(localStart(meeting, now).dayOfWeek))
  if (timeRange) {
    results = results.filter((meeting) => {
      const { time } = localStart(meeting, now)
      return time >= timeRange.start && time <= timeRange.end
    })
  }
  if (type && type.length > 0) results = results.filter((meeting) => kindsOf(meeting).some((kind) => type.includes(kind)))
  if (maxDistanceKm)
    results = results.filter((meeting) => !meeting.distanceKm || meeting.distanceKm <= maxDistanceKm)
  if (filters.startsSoon) {
    results = results.filter((meeting) => {
      const delta = weeklyMinutes(meeting.dayOfWeek, meeting.time, now, meeting.timeZone)
      return delta !== null && delta >= 0 && delta <= 60
    })
  }
  return results
}

/** What a search found. "more" and "inexact" are kept with the results: see MeetingSearchCache. */
export type FoundMeetings = { meetings: MeetingRecord[]; more: boolean; inexact: boolean }

/** Asks a BMLT server once. */
export async function searchMeetings(config: BmltConfig, search: MeetingSearch, signal?: AbortSignal): Promise<FoundMeetings> {
  if (!config.apiRoot) throw new Error('BMLT API root not configured. Please set up your BMLT API root in Settings.')
  const root = new URL(config.apiRoot.trim())
  const loopback = root.hostname === 'localhost' || root.hostname === '127.0.0.1' || root.hostname === '[::1]'
  if ((root.protocol !== 'https:' && !(root.protocol === 'http:' && loopback)) || root.username || root.password) {
    throw new Error('Use an HTTPS meeting list address (no embedded sign-in details).')
  }
  const url = new URL(`${root.toString().replace(/\/+$/, '')}/client_interface/json/`)
  url.searchParams.set('switcher', 'GetSearchResults')
  url.searchParams.set('data_field_key', FIELDS.join(','))
  const everything = 'everything' in search
  if (!everything) {
    url.searchParams.set('page_size', String(PAGE_SIZE))
    url.searchParams.set('page_num', '1')
  }
  if (everything) {
    // Nothing to add: with no question the server answers with every meeting.
  } else if ('near' in search) {
    // geo_width is in miles; unknown names are ignored and bring back every meeting on the server.
    url.searchParams.set('lat_val', String(search.near.lat))
    url.searchParams.set('long_val', String(search.near.lng))
    url.searchParams.set('geo_width_km', String(search.radiusKm))
  } else if ('online' in search) {
    url.searchParams.append('venue_types[]', '2')
    url.searchParams.append('venue_types[]', '3')
  } else if (/^\d{4,5}$/.test(search.words)) {
    // The text search does not look at postcodes, so a postcode is asked for by its field.
    url.searchParams.set('meeting_key', 'location_postal_code_1')
    url.searchParams.set('meeting_key_value', search.words)
  } else {
    url.searchParams.set('SearchString', search.words)
  }

  const headers: Record<string, string> = {}
  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`
  }

  const { response, text } = await request(url, headers, signal, everything ? WHOLE_LIST_TIMEOUT_MS : TIMEOUT_MS)
  if (!response.ok) {
    if (response.status === 401 || response.status === 403)
      throw new Error('BMLT API authentication failed. Please check your API key in Settings.')
    if (response.status === 404) throw new Error('BMLT API endpoint not found. Please verify your API root URL.')
    throw new Error(`BMLT API error: ${response.status} ${response.statusText}`)
  }

  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    throw new Error('Invalid JSON response from BMLT API')
  }
  if (!Array.isArray(body)) throw new Error('Invalid BMLT API response format')

  const near = 'near' in search ? coarse(search.near) : null
  let meetings = body
    .map((row: unknown) => toMeetingRecord(toBmltRow(row), near))
    .filter((meeting): meeting is MeetingRecord => meeting !== null)
  if (body.length > 0 && meetings.length === 0) {
    throw new Error('The meeting list sent unusable meeting data. Check the address or try again later.')
  }
  let inexact = false
  if ('words' in search) {
    // The server matches any one word, and streets too: "Brunswick" brings Brunswick Street in another state.
    const close = meetings.filter((meeting) => matchesWords(meeting, search.words))
    if (close.length > 0) meetings = close
    else inexact = meetings.length > 0
  }
  return { meetings, more: !everything && body.length >= PAGE_SIZE, inexact }
}

export function latestMeetingCache(cache: MeetingSearchCache | undefined): MeetingRecord[] {
  if (!isCacheValid(cache)) return []
  const seen = new Set<string>()
  return cache.meetings
    .filter((meeting) => !meeting.keptAfterSearch && typeof meeting.id === 'string' && /^bmlt_[A-Za-z0-9_-]+$/.test(meeting.id) && !seen.has(meeting.id) && Boolean(seen.add(meeting.id)))
    .map(readStoredMeeting)
    .filter(isUsableMeeting)
}

export function meetingCacheAge(cache: MeetingSearchCache | undefined, now: Date): string | null {
  if (!cache?.cachedAtISO) return null
  const at = Date.parse(cache.cachedAtISO)
  if (!Number.isFinite(at)) return null
  const mins = Math.max(0, Math.floor((now.getTime() - at) / 60_000))
  if (mins < 1) return 'Checked just now'
  if (mins < 60) return `Checked ${mins} min ago`
  if (mins < 24 * 60) return `Checked ${Math.floor(mins / 60)} h ago`
  return `Checked ${new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`
}

/** Do not send incomplete BMLT rows or unusable times into filters or UI. */
export function isUsableMeeting(m: MeetingRecord): boolean {
  return m.dayOfWeek >= 0 && m.dayOfWeek <= 6 && /^([01]\d|2[0-3]):[0-5]\d$/.test(m.time) && !!m.name?.trim()
}

/**
 * The meetings to cache after a search. The cache is where a starred search result lives and each search replaces it,
 * which used to drop every star and reminder. Each result keeps the star and reminder it had, and starred or reminded
 * meetings the new search did not return stay too, marked so the finder never lists them as results.
 *
 * Lists number their meetings separately, so a star only carries over within `list`, the address searched. A meeting kept
 * from another list has that list's address in its id: see leaveList in the store.
 */
export function withSavedChoices(results: MeetingRecord[], previous: readonly Meeting[] = [], list = ''): MeetingRecord[] {
  const onList = (id: string) => (id.includes('@') ? id : `${id}@${list}`)
  const saved = new Map(previous.filter((meeting) => meeting.isFavorite || meeting.reminderEnabled).map((meeting) => [onList(meeting.id), meeting]))
  const merged = results.map((result) => {
    const before = saved.get(onList(result.id))
    if (!before) return result
    saved.delete(onList(result.id))
    return {
      ...result,
      isFavorite: before.isFavorite ?? false,
      isHomeGroup: before.isFavorite && before.isHomeGroup === true ? true : undefined,
      reminderEnabled: before.reminderEnabled ?? false,
      reminderMinutesBefore: before.reminderMinutesBefore ?? result.reminderMinutesBefore,
    }
  })
  const kept = Array.from(saved.values(), (meeting) => ({ ...readStoredMeeting(meeting), distanceKm: undefined, keptAfterSearch: true }))
  return [...merged, ...kept]
}

export function createMeetingCache(
  meetings: MeetingRecord[],
  search: MeetingSearch,
  { more, inexact }: Omit<FoundMeetings, 'meetings'>,
): MeetingSearchCache {
  const now = new Date()
  return {
    meetings,
    cachedAtISO: now.toISOString(),
    expiresAtISO: new Date(now.getTime() + CACHE_TTL_MS).toISOString(),
    more,
    inexact,
    ...('near' in search && {
      location: coarse(search.near),
      radiusKm: search.radiusKm,
    }),
  }
}

export function isCacheValid(cache: MeetingSearchCache | undefined): cache is MeetingSearchCache {
  if (!cache) return false
  // Offline results outlive their expiry. The screen shows the saved time, never calls them fresh.
  return Array.isArray(cache.meetings) && Number.isFinite(Date.parse(cache.expiresAtISO ?? '')) && Number.isFinite(Date.parse(cache.cachedAtISO ?? ''))
}

/** Cached meetings if the cache is fresh, within ~5 km of the location and within 10 km of the radius. */
export function getCachedMeetingsFor(
  cache: MeetingSearchCache | undefined,
  location: Coordinates,
  radiusKm: number,
  maxDriftKm = 5,
): MeetingSearchCache['meetings'] | null {
  if (!isCacheValid(cache) || !cache.location) return null
  const driftKm = Math.abs(Math.sqrt((cache.location.lat - location.lat) ** 2 + (cache.location.lng - location.lng) ** 2) * 111)
  if (driftKm > maxDriftKm || Math.abs((cache.radiusKm ?? NaN) - radiusKm) > 10) return null
  return cache.meetings
}