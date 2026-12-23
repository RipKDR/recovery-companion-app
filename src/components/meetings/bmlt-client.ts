import { calculateDistance, type Coordinates } from '@/lib/location'
import type { Meeting } from '@/store/types'
import { weeklyMinutes } from './meeting-utils'
import { toMeetingRecord as readStoredMeeting, type MeetingLocation, type MeetingRecord, type MeetingSearchCache, type SearchFilters } from './types'

const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const MAX_RETRIES = 3
const BASE_RETRY_DELAY_MS = 1000

export interface BmltConfig {
  apiRoot?: string
  apiKey?: string
}

/** One row of a BMLT `GetSearchResults` response (client_interface/json). */
interface BmltMeetingRow {
  id_bigint: string
  meeting_name?: string
  weekday_tinyint: string
  start_time?: string
  latitude: string
  longitude: string
  format_shared_id_list?: string
  location_text?: string
  location_street?: string
  location_municipality?: string
  location_province?: string
  location_postal_code_1?: string
  location_nation?: string
  virtual_meeting_link?: string
  phone_meeting_number?: string
  virtual_meeting_additional_info?: string
  comments?: string
}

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
  return {
    id_bigint: field(source, 'id_bigint') ?? '',
    meeting_name: field(source, 'meeting_name'),
    weekday_tinyint: field(source, 'weekday_tinyint') ?? '',
    start_time: field(source, 'start_time'),
    latitude: field(source, 'latitude') ?? '',
    longitude: field(source, 'longitude') ?? '',
    format_shared_id_list: field(source, 'format_shared_id_list'),
    location_text: field(source, 'location_text'),
    location_street: field(source, 'location_street'),
    location_municipality: field(source, 'location_municipality'),
    location_province: field(source, 'location_province'),
    location_postal_code_1: field(source, 'location_postal_code_1'),
    location_nation: field(source, 'location_nation'),
    virtual_meeting_link: field(source, 'virtual_meeting_link'),
    phone_meeting_number: field(source, 'phone_meeting_number'),
    virtual_meeting_additional_info: field(source, 'virtual_meeting_additional_info'),
    comments: field(source, 'comments'),
  }
}

/** Retries with exponential backoff; auth and not-found errors fail at once. */
async function withRetry<T>(operation: () => Promise<T>, retries = MAX_RETRIES, baseDelay = BASE_RETRY_DELAY_MS) {
  let lastError: Error | null = null
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await operation()
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      if (
        error instanceof Error &&
        (error.message.includes('authentication') ||
          error.message.includes('401') ||
          error.message.includes('403') ||
          error.message.includes('404'))
      )
        throw error
      if (attempt === retries) throw lastError
      const delay = baseDelay * Math.pow(2, attempt)
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }
  throw lastError || new Error('Failed after retries')
}

/** BMLT format ids: 21 step study, 19 speaker, 20 discussion, 18 closed, 17 open. */
function meetingTypeFromFormats(formatIds: string): string {
  const ids = formatIds.split(',').map((id) => parseInt(id.trim(), 10))
  if (ids.includes(21)) return 'step-study'
  if (ids.includes(19)) return 'speaker'
  if (ids.includes(20)) return 'discussion'
  if (ids.includes(18)) return 'closed'
  if (ids.includes(17)) return 'open'
  return 'other'
}

/**
 * BMLT weekdays run 1 (Sunday) to 7 (Saturday); JavaScript's run 0 (Sunday) to 6. The original mapped 7 to 0 and kept
 * the rest, which put every meeting a day late (Sunday's on Monday) and Saturday's on Sunday.
 */
function toDayOfWeek(weekday: string): number | null {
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

function toMeetingRecord(row: BmltMeetingRow, userLocation: Coordinates | null): MeetingRecord | null {
  const dayOfWeek = toDayOfWeek(row.weekday_tinyint)
  const time = cleanTime(row.start_time)
  if (!row.id_bigint.trim() || dayOfWeek === null || time === null) return null
  const lat = Number(row.latitude), lng = Number(row.longitude)
  const formatIds = row.format_shared_id_list || ''
  const formatList = formatIds.split(',').map((id) => id.trim())
  let format = 'in-person'
  if (formatList.includes('8')) format = 'hybrid'
  else if (formatList.includes('7')) format = 'online'

  const nowISO = new Date().toISOString()
  const meeting: MeetingRecord = {
    id: `bmlt_${row.id_bigint}`,
    // ponytail: BMLT results have no attendance date; the store's Meeting type requires one, so it stays empty.
    date: '',
    name: row.meeting_name || 'NA Meeting',
    dayOfWeek,
    time,
    format,
    type: meetingTypeFromFormats(formatIds),
    program: 'NA',
    source: 'bmlt',
    sourceId: row.id_bigint,
    isFavorite: false,
    reminderEnabled: false,
    reminderMinutesBefore: 30,
    createdAtISO: nowISO,
    updatedAtISO: nowISO,
  }

  if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    const location: MeetingLocation = {
      name: row.location_text || '',
      address: row.location_street || '',
      city: row.location_municipality || '',
      state: row.location_province,
      zip: row.location_postal_code_1,
      country: row.location_nation || 'US',
      lat,
      lng,
    }
    meeting.location = location
    if (userLocation) meeting.distanceKm = calculateDistance(userLocation, { lat, lng })
  }
  if (format === 'online' || format === 'hybrid') {
    meeting.onlineDetails = {
      platform: 'other',
      link: row.virtual_meeting_link,
      phone: row.phone_meeting_number,
      accessCode: row.virtual_meeting_additional_info,
    }
  }
  if (row.comments) meeting.notes = row.comments
  return meeting
}


export function applyFilters(meetings: MeetingRecord[], filters: SearchFilters, now: Date = new Date()): MeetingRecord[] {
  let results = meetings
  const { dayOfWeek, timeRange, type, maxDistanceKm, format } = filters
  if (format && format.length > 0) results = results.filter((meeting) => format.includes(meeting.format))
  if (dayOfWeek && dayOfWeek.length > 0) results = results.filter((meeting) => dayOfWeek.includes(meeting.dayOfWeek))
  if (timeRange) results = results.filter((meeting) => meeting.time >= timeRange.start && meeting.time <= timeRange.end)
  if (type && type.length > 0) results = results.filter((meeting) => meeting.type !== undefined && type.includes(meeting.type))
  if (maxDistanceKm)
    results = results.filter((meeting) => !meeting.distanceKm || meeting.distanceKm <= maxDistanceKm)
  if (filters.startsSoon) {
    results = results.filter((meeting) => {
      const delta = weeklyMinutes(meeting.dayOfWeek, meeting.time, now)
      return delta !== null && delta >= 0 && delta <= 60
    })
  }
  return results
}

/** Searches a BMLT server around a point. Radius is in km (1-100). Results are sorted by distance. */
export async function searchMeetings(
  config: BmltConfig,
  location: Coordinates,
  radiusKm = 25,
  filters?: SearchFilters,
): Promise<MeetingRecord[]> {
  if (!config.apiRoot) throw new Error('BMLT API root not configured. Please set up your BMLT API root in Settings.')
  if (!location || typeof location.lat !== 'number' || typeof location.lng !== 'number' || isNaN(location.lat) || isNaN(location.lng))
    throw new Error('Invalid location coordinates')
  if (radiusKm <= 0 || radiusKm > 100) throw new Error('Search radius must be between 1 and 100 km')

  try {
    const root = new URL(config.apiRoot.trim())
    const loopback = root.hostname === 'localhost' || root.hostname === '127.0.0.1' || root.hostname === '[::1]'
    if ((root.protocol !== 'https:' && !(root.protocol === 'http:' && loopback)) || root.username || root.password) {
      throw new Error('Use an HTTPS meeting list address (no embedded sign-in details).')
    }
    const url = new URL(`${root.toString().replace(/\/+$/, '')}/client_interface/json/`)
    url.searchParams.set('switcher', 'GetSearchResults')
    url.searchParams.set('geo_width', radiusKm.toString())
    url.searchParams.set('geo_lat', location.lat.toString())
    url.searchParams.set('geo_lng', location.lng.toString())
    filters?.format?.forEach((format) => {
      if (format === 'online') url.searchParams.append('formats[]', '7')
      if (format === 'hybrid') url.searchParams.append('formats[]', '8')
      if (format === 'in-person') url.searchParams.append('formats[]', '4')
    })

    const headers: Record<string, string> = {}
    if (config.apiKey) {
      headers.Authorization = `Bearer ${config.apiKey}`
    }

    const response = await withRetry(async () => {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 10000)
      try {
        const result = await fetch(url.toString(), { method: 'GET', headers, signal: controller.signal })
        clearTimeout(timeout)
        return result
      } catch (error) {
        clearTimeout(timeout)
        if (!(error instanceof Error)) throw new Error('Failed to connect to BMLT API')
        if (error.name === 'AbortError') throw new Error('BMLT API request timed out. Please try again.')
        throw new Error(`Network error: ${error.message}`)
      }
    })

    if (!response.ok) {
      if (response.status === 401 || response.status === 403)
        throw new Error('BMLT API authentication failed. Please check your API key in Settings.')
      if (response.status === 404) throw new Error('BMLT API endpoint not found. Please verify your API root URL.')
      throw new Error(`BMLT API error: ${response.status} ${response.statusText}`)
    }

    let body: unknown
    try {
      body = await response.json()
    } catch {
      throw new Error('Invalid JSON response from BMLT API')
    }
    if (!Array.isArray(body)) throw new Error('Invalid BMLT API response format')

    const converted = body.map((row: unknown) => toMeetingRecord(toBmltRow(row), location))
    if (body.length > 0 && !converted.some((meeting) => meeting !== null)) {
      throw new Error('The meeting list sent unusable meeting data. Check the address or try again later.')
    }
    let meetings = converted.filter((meeting): meeting is MeetingRecord => meeting !== null)
    if (filters) {
      // BMLT only lists NA meetings.
      if (filters.program === 'AA') return []
      meetings = applyFilters(meetings, filters)
    }
    meetings.sort((a, b) => {
      if (a.distanceKm && b.distanceKm) return a.distanceKm - b.distanceKm
      if (a.distanceKm) return -1
      if (b.distanceKm) return 1
      return 0
    })
    return meetings
  } catch (error) {
    if (error instanceof Error) throw error
    console.error('Error searching BMLT meetings:', error)
    throw new Error('An unexpected error occurred while searching for meetings')
  }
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
 */
export function withSavedChoices(results: MeetingRecord[], previous: readonly Meeting[] = []): MeetingRecord[] {
  const saved = new Map(previous.filter((meeting) => meeting.isFavorite || meeting.reminderEnabled).map((meeting) => [meeting.id, meeting]))
  const merged = results.map((result) => {
    const before = saved.get(result.id)
    if (!before) return result
    saved.delete(result.id)
    return {
      ...result,
      isFavorite: before.isFavorite ?? false,
      reminderEnabled: before.reminderEnabled ?? false,
      reminderMinutesBefore: before.reminderMinutesBefore ?? result.reminderMinutesBefore,
    }
  })
  const kept = Array.from(saved.values(), (meeting) => ({ ...readStoredMeeting(meeting), keptAfterSearch: true }))
  return [...merged, ...kept]
}

export function createMeetingCache(
  meetings: MeetingRecord[],
  location: Coordinates,
  radiusKm: number,
): MeetingSearchCache {
  const now = new Date()
  return {
    meetings,
    cachedAtISO: now.toISOString(),
    expiresAtISO: new Date(now.getTime() + CACHE_TTL_MS).toISOString(),
    location: { lat: Math.round(location.lat * 100) / 100, lng: Math.round(location.lng * 100) / 100 },
    radiusKm,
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