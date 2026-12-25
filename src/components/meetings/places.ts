import type { Coordinates } from '@/lib/location'
import { detectTimezone } from '@/lib/time'
import type { MeetingLocation, MeetingRecord } from './types'
import world from './world/places.json'

export type StateCode = 'VIC' | 'NSW' | 'QLD' | 'WA' | 'SA' | 'TAS' | 'ACT' | 'NT'

export const STATES: Record<StateCode, { name: string; zone: string }> = {
  VIC: { name: 'Victoria', zone: 'Australia/Melbourne' },
  NSW: { name: 'New South Wales', zone: 'Australia/Sydney' },
  QLD: { name: 'Queensland', zone: 'Australia/Brisbane' },
  WA: { name: 'Western Australia', zone: 'Australia/Perth' },
  SA: { name: 'South Australia', zone: 'Australia/Adelaide' },
  TAS: { name: 'Tasmania', zone: 'Australia/Hobart' },
  ACT: { name: 'Canberra and the ACT', zone: 'Australia/Sydney' },
  NT: { name: 'Northern Territory', zone: 'Australia/Darwin' },
}
export const STATE_CODES = Object.keys(STATES) as StateCode[]

/** A region's number in the BMLT aggregator's export. */
export type RegionId = number

/** A country or state outside Australia with a list, by code: "NZ", "US-TX". Made by scripts/make-places.mjs. */
interface Area {
  name: string
  /** Absent where meetings there keep more than one time. */
  zone?: string
  lists: RegionId[]
}
export const AREAS: Record<string, Area> = world.places
const AREA_ZONES: Record<string, string> = world.zones

/** Countries whose meetings are chosen by state, and what they call one. */
export const STATE_WORDS: Record<string, string> = { AU: 'state', US: 'state', CA: 'province', BR: 'state' }

/** Somewhere that is not in any list. */
export const ELSEWHERE = 'XX'

/**
 * Where the member looks for meetings: an Australian state, another country or state by its code, or around a point
 * rounded to about a kilometre. The point carries the regions that cover it; without any it is in Australia.
 */
export type MeetingPlace = { state: StateCode } | { area: string } | { near: Coordinates; lists?: RegionId[] }

export const isArea = (code: string | undefined): Area | undefined => (code && Object.hasOwn(AREAS, code) ? AREAS[code] : undefined)

/** For comparing what people typed: "São Paulo", "Sao Paulo " and "SAO PAULO" are one place. */
export const plainText = (value: unknown): string =>
  (typeof value === 'string' ? value : '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L} ]/gu, '').trim().toLowerCase()

const byName = new Map(Object.entries(AREAS).flatMap(([code, { name }]) => {
  const [country, state] = code.split('-')
  return state ? [[`${country} ${state.toLowerCase()}`, code], [`${country} ${plainText(name)}`, code]] : []
}))
/** "ON" or "Ontario" in Canada as "CA-ON". */
export const stateNamed = (country: string, text: unknown): string | undefined => byName.get(`${country} ${plainText(text)}`)

/** Whose lists hold a place's meetings: NA Australia's own, some regions', or nobody's that an app can read. */
export function listsOf(place: MeetingPlace): 'au' | RegionId[] | null {
  if ('state' in place) return 'au'
  if ('near' in place) return place.lists ? (place.lists.length > 0 ? place.lists : null) : 'au'
  return isArea(place.area)?.lists ?? null
}
export const inAustralia = (place: MeetingPlace): boolean => listsOf(place) === 'au'

/** A country known to have lists, before the member has said which state. */
export const needsState = (place: MeetingPlace): string | undefined => ('area' in place && Object.hasOwn(STATE_WORDS, place.area) ? STATE_WORDS[place.area] : undefined)

const isState = (value: unknown): value is StateCode => typeof value === 'string' && Object.hasOwn(STATES, value)

/** The list is typed by hand: "VIC", "Vic", "Victoria", "S.A.". */
export function stateFrom(text: string | undefined): StateCode | undefined {
  const plain = (text ?? '').replace(/[^a-z ]/gi, '').trim().toLowerCase()
  if (plain === 'australian capital territory') return 'ACT'
  return STATE_CODES.find((code) => plain === code.toLowerCase() || plain === STATES[code].name.toLowerCase())
}

/** Australia Post's ranges, for the rows with no state. */
export function stateFromPostcode(postcode: string | undefined): StateCode | undefined {
  const digits = /\d{4}/.exec(postcode ?? '')?.[0]
  if (!digits) return undefined
  const code = Number(digits)
  if ((code >= 2600 && code <= 2618) || (code >= 2900 && code <= 2920)) return 'ACT'
  if (code >= 800 && code <= 899) return 'NT'
  return ({ 2: 'NSW', 3: 'VIC', 4: 'QLD', 5: 'SA', 6: 'WA', 7: 'TAS' } as const)[Math.floor(code / 1000) as 2 | 3 | 4 | 5 | 6 | 7]
}

const locationOf = (meeting: MeetingRecord): MeetingLocation | undefined =>
  typeof meeting.location === 'object' ? meeting.location : undefined

export function stateOf(meeting: MeetingRecord): StateCode | undefined {
  const location = locationOf(meeting)
  return stateFrom(location?.state) ?? stateFromPostcode(location?.zip)
}

/** The state a phone is in, from its clock. Sydney's zone covers Canberra too; NSW is the likelier of the two. */
export function stateFromZone(timeZone: string | undefined): StateCode {
  if (timeZone === 'Australia/Broken_Hill') return 'NSW'
  if (timeZone === 'Australia/Lindeman') return 'QLD'
  if (timeZone === 'Australia/Eucla') return 'WA'
  return STATE_CODES.find((code) => STATES[code].zone === timeZone) ?? 'VIC'
}

const zoneAreas = new Map(Object.entries(AREA_ZONES).flatMap(([area, zones]) => zones.split(' ').map((zone) => [zone, area] as const)))

export const countryOfZone = (zone: string): string | undefined => (zone.startsWith('Australia/') ? 'AU' : zoneAreas.get(zone)?.split('-')[0])

/** Where the phone is, from its clock alone: a state where that is enough to tell, otherwise the country. */
export function placeFromZone(timeZone: string | undefined): MeetingPlace {
  const area = zoneAreas.get(timeZone ?? '')
  return area ? { area } : { state: stateFromZone(timeZone) }
}

const isRegions = (value: unknown): value is RegionId[] => Array.isArray(value) && value.every((id) => Number.isInteger(id))

/** The saved place, repaired, or where the phone's clock says it is. */
export function meetingPlace(saved: unknown, timeZone: string | undefined): MeetingPlace {
  if (typeof saved === 'object' && saved !== null) {
    if ('state' in saved && isState(saved.state)) return { state: saved.state }
    if ('area' in saved && typeof saved.area === 'string' && /^[A-Z]{2}(-[A-Z]{2})?$/.test(saved.area)) return { area: saved.area }
    if ('near' in saved && typeof saved.near === 'object' && saved.near !== null && 'lat' in saved.near && 'lng' in saved.near) {
      const { lat, lng } = saved.near
      if (typeof lat === 'number' && typeof lng === 'number' && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
        return { near: { lat, lng }, ...('lists' in saved && isRegions(saved.lists) && { lists: saved.lists }) }
      }
    }
  }
  return placeFromZone(timeZone)
}

export function countryName(code: string): string {
  if (code === ELSEWHERE) return 'Another country'
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code
  } catch {
    return code
  }
}

export function placeName(place: MeetingPlace): string {
  if ('near' in place) return 'Near you'
  return 'state' in place ? STATES[place.state].name : (isArea(place.area)?.name ?? countryName(place.area))
}

/** In miles where the roads are signed in them, going by the phone's clock: plenty of phones elsewhere speak US English. */
export function formatDistance(km: number): string {
  const miles = ['US', 'GB', 'LR'].includes(countryOfZone(detectTimezone()) ?? '')
  return miles ? `${Math.max(1, Math.round(km * 0.6214))} mi` : `${Math.max(1, Math.round(km))} km`
}
