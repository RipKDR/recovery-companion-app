import type { Coordinates } from '@/lib/location'
import type { MeetingLocation, MeetingRecord } from './types'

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

/** Where the member looks for meetings: a state, or around a point rounded to about a kilometre. */
export type MeetingPlace = { state: StateCode } | { near: Coordinates }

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

/** The saved place, repaired, or the state the phone's clock is in. */
export function meetingPlace(saved: unknown, timeZone: string | undefined): MeetingPlace {
  if (typeof saved === 'object' && saved !== null) {
    if ('state' in saved && isState(saved.state)) return { state: saved.state }
    if ('near' in saved && typeof saved.near === 'object' && saved.near !== null && 'lat' in saved.near && 'lng' in saved.near) {
      const { lat, lng } = saved.near
      if (typeof lat === 'number' && typeof lng === 'number' && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { near: { lat, lng } }
    }
  }
  return { state: stateFromZone(timeZone) }
}

export const placeName = (place: MeetingPlace): string => ('near' in place ? 'Near you' : STATES[place.state].name)
