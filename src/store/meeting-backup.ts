import { meetingIdOnList } from '@/components/meetings/meeting-utils'
import { toMeetingRecord } from '@/components/meetings/types'
import type { RecoveryData } from './state'
import type { Meeting } from './types'

// A saved listing is not a search. Carry the venue, never the search point, distances, filters or credentials.
// Older files contain the whole cache and the originating list. New ones qualify foreign ids instead.
function savedListings(data: Partial<RecoveryData>, active?: string): Meeting[] {
  return (data.meetingCache?.meetings ?? []).filter((row) => row.isFavorite === true && !row.date).map((row) => {
    const m = toMeetingRecord(row)
    return {
      id: meetingIdOnList(m.id, data.bmltApiRoot, active), date: '', isFavorite: true,
      isHomeGroup: m.isHomeGroup === true || undefined, reminderEnabled: false, keptAfterSearch: true,
      name: m.name, dayOfWeek: m.dayOfWeek < 0 ? undefined : m.dayOfWeek, time: m.time || undefined, timeZone: m.timeZone, durationMinutes: m.durationMinutes,
      program: m.program, type: m.type, format: m.format, formatKeys: m.formatKeys, notes: m.notes,
      location: m.location, onlineDetails: m.onlineDetails, area: m.area, listedBy: m.listedBy,
      source: m.source, sourceId: m.sourceId, createdAtISO: m.createdAtISO, updatedAtISO: m.updatedAtISO,
    }
  })
}

const expired = '1970-01-01T00:00:00.000Z'

export function backupMeetings<T extends RecoveryData>(state: T) {
  // The last search is dropped whole, even with nothing starred: it holds where the member looked from.
  const { meetingCache: _search, ...rest } = state
  // Older readers require a complete schedule in the cache. Their saved meetings list permits missing fields.
  const saved = state.meetings.map(({ distanceKm: _far, ...row }) => {
    if (!row.date) {
      const record = toMeetingRecord(row)
      if (record.dayOfWeek < 0) delete row.dayOfWeek
      if (!record.time) delete row.time
    }
    return row
  })
  const meetings: Meeting[] = []
  for (const star of savedListings(state)) {
    if (star.dayOfWeek === undefined || !star.time) saved.push(star)
    else meetings.push(star)
  }
  return {
    ...(rest as T),
    meetings: saved,
    ...(meetings.length ? { meetingCache: { meetings, expiresAtISO: expired } } : {}),
    settings: { ...state.settings, meetingPlace: undefined, meetingPlan: undefined },
    meetingSearchFilters: {}, bmltApiRoot: undefined, bmltApiKey: undefined,
  }
}

function stamp(row: Meeting): number {
  return Date.parse(typeof row.updatedAtISO === 'string' ? row.updatedAtISO : row.date) || 0
}

/** Keep the two existing stores: attendance and older saved rows in meetings; finder stars in the cache. */
export function restoreMeetings(state: RecoveryData, data: Partial<RecoveryData>) {
  const stars = savedListings(data, state.bmltApiRoot)
  if (!data.meetings?.length && !stars.length) return {}
  const meetings = [...state.meetings]
  const cached = [...(state.meetingCache?.meetings ?? [])]
  const isHome = (m: Meeting) => !m.date && m.isFavorite && m.isHomeGroup === true
  let home = meetings.find(isHome)?.id ?? cached.find(isHome)?.id
  const slots = new Map<string, { list: Meeting[]; index: number }>()
  for (const list of [cached, meetings]) list.forEach(({ id }, index) => slots.set(id, { list, index }))
  const merge = (row: Meeting, target: Meeting[]) => {
    const slot = slots.get(row.id) ?? { list: target, index: target.length }
    const { list, index } = slot
    const existing = list[index]
    // Never let a file turn an attendance into a listing or change a local alert.
    if (existing && Boolean(existing.date) !== Boolean(row.date)) return
    if (isHome(row)) home ??= row.id
    // A matching live result keeps its current facts and place in the search. Add the star there, not a duplicate.
    const replace = !existing || (list === meetings && target === meetings && stamp(row) > stamp(existing))
    const merged = replace ? { ...row, reminderEnabled: existing?.reminderEnabled ?? false } : { ...existing }
    if (existing?.reminderEnabled) merged.reminderMinutesBefore = existing.reminderMinutesBefore
    if (!row.date && (existing?.isFavorite || row.isFavorite)) merged.isFavorite = true
    if (!row.date && row.id === home) merged.isHomeGroup = true
    else delete merged.isHomeGroup
    list[index] = merged
    slots.set(row.id, slot)
  }
  for (const row of data.meetings ?? []) {
    if (row.keptAfterSearch === true && row.isFavorite && !row.date && (row.dayOfWeek === undefined || !row.time)) {
      merge({ ...row, id: meetingIdOnList(row.id, data.bmltApiRoot, state.bmltApiRoot) }, cached)
    } else merge(row, meetings)
  }
  for (const star of stars) merge(star, cached)
  return {
    meetings,
    meetingCache: cached.length ? { expiresAtISO: expired, ...state.meetingCache, meetings: cached } : state.meetingCache,
  }
}
