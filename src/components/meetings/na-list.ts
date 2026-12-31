import { useEffect, useMemo } from 'react'
import { create, type StoreApi, type UseBoundStore } from 'zustand'
import { get, set } from 'idb-keyval'
import { NA_LIST_KEY, ONLINE_LIST_KEY } from '@/lib/storage'
import { detectTimezone } from '@/lib/time'
import { useRecoveryStore } from '@/store'
import { searchMeetings } from './bmlt-client'
import { NA_AUSTRALIA_LIST } from './meeting-utils'
import { STATES, listsOf, meetingPlace, stateOf, type MeetingPlace } from './places'
import { toMeetingRecord, type MeetingRecord } from './types'

/*
 * NA's public meeting lists, kept whole on this phone. They load by themselves: NA Australia's in Australia, the
 * member's region elsewhere, and Virtual NA's for meetings to join from anywhere. A request says nothing about who is
 * asking or what they look for. Place, day and words are matched here.
 *
 * Kept out of the member's own store, which is written out in full on every change.
 */
const REFRESH_AFTER_MS = 12 * 60 * 60 * 1000
/** Meetings by phone and video from all over the world. Checked 2026-12-25: https://virtual-na.org/ */
const VIRTUAL_NA_LIST = 'https://bmlt.virtual-na.org/main_server'

interface NaList {
  status: 'idle' | 'loading' | 'ready' | 'failed'
  meetings: MeetingRecord[]
  /** When the list last answered. */
  checkedAt: number | null
  /** Which list this is: "au", regions such as "10+38", or "online". */
  list: string
}
type ListStore = UseBoundStore<StoreApi<NaList>>

const emptyList = (list: string): NaList => ({ status: 'idle', meetings: [], checkedAt: null, list })
const useNaListStore: ListStore = create<NaList>(() => emptyList(''))
const useOnlineStore: ListStore = create<NaList>(() => emptyList('online'))

/** A list set in Settings other than NA Australia's keeps its own search. */
export const usesNaList = (apiRoot: string | undefined) => !apiRoot || apiRoot === NA_AUSTRALIA_LIST

/** Over half the rows give no time zone. Someone in a room keeps its state's time; an online one is left as unknown. */
function withZone(meeting: MeetingRecord): MeetingRecord {
  const state = stateOf(meeting)
  if (!state || meeting.timeZone?.startsWith('Australia/') || (meeting.format === 'online' && !meeting.timeZone)) return meeting
  return { ...meeting, timeZone: STATES[state].zone }
}

async function fetchList(list: string): Promise<MeetingRecord[]> {
  if (list === 'au') {
    const { meetings } = await searchMeetings({ apiRoot: NA_AUSTRALIA_LIST }, { everything: true })
    return meetings.map(toMeetingRecord).map(withZone)
  }
  if (list === 'online') {
    const { meetings } = await searchMeetings({ apiRoot: VIRTUAL_NA_LIST }, { everything: true })
    // Every server counts its meetings from one, so each list's ids carry a letter of its own.
    return meetings.map((meeting) => toMeetingRecord({ ...meeting, id: `bmlt_v${meeting.sourceId}` })).filter(({ format }) => format !== 'in-person')
  }
  const { loadRegions } = await import('./world')
  return (await loadRegions(list.split('+').map(Number))).map(toMeetingRecord)
}

const isSaved = (value: unknown): value is { meetings: MeetingRecord[]; checkedAt: number; list?: string } =>
  typeof value === 'object' && value !== null && 'meetings' in value && Array.isArray(value.meetings) && 'checkedAt' in value && typeof value.checkedAt === 'number'

async function load(store: ListStore, key: string, list: string, force: boolean): Promise<void> {
  // The member may choose somewhere else while this is on its way.
  const show = (next: Partial<NaList>) => { if (store.getState().list === list) store.setState(next) }
  if (store.getState().meetings.length === 0) {
    show({ status: 'loading' })
    const saved: unknown = await get(key).catch(() => null)
    // Copies saved before there were other lists don't name theirs.
    if (isSaved(saved) && saved.meetings.length > 0 && (saved.list ?? 'au') === list) show({ status: 'ready', meetings: saved.meetings, checkedAt: saved.checkedAt })
  }
  const { checkedAt, meetings } = store.getState()
  // A saved time in the future (clock set back, zone change) must not pin a stale list forever.
  const age = checkedAt === null ? null : Date.now() - checkedAt
  if (store.getState().list !== list || (!force && age !== null && age >= 0 && age < REFRESH_AFTER_MS)) return
  if (!navigator.onLine) {
    show({ status: meetings.length > 0 ? 'ready' : 'failed' })
    return
  }
  show({ status: 'loading' })
  try {
    const fresh = { meetings: await fetchList(list), checkedAt: Date.now(), list }
    if (fresh.meetings.length === 0) throw new Error('The meeting list came back empty.')
    if (store.getState().list !== list) return
    show({ status: 'ready', ...fresh })
    if (usesNaList(useRecoveryStore.getState().bmltApiRoot)) useRecoveryStore.getState().refreshKeptMeetings(fresh.meetings)
    // Full storage only means the list is asked for again next time.
    await set(key, fresh).catch(() => undefined)
  } catch {
    show({ status: 'failed' })
  }
}

const running = new Map<string, Promise<void>>()

function loadOnce(store: ListStore, key: string, list: string, force = false): Promise<void> {
  if (store.getState().list !== list) store.setState({ ...emptyList(list), status: 'loading' }, true)
  const already = running.get(list)
  if (already) return already
  const run = load(store, key, list, force).finally(() => { running.delete(list) })
  running.set(list, run)
  return run
}

export const retryNaList = () => {
  const { list } = useNaListStore.getState()
  return list ? loadOnce(useNaListStore, NA_LIST_KEY, list, true) : Promise.resolve()
}
export const retryOnlineList = () => loadOnce(useOnlineStore, ONLINE_LIST_KEY, 'online', true)

/** Loads or refreshes a list when a screen that shows it opens, and again when the phone is back online. */
function useList(store: ListStore, key: string, list: string, wanted: boolean): NaList {
  useEffect(() => {
    if (!wanted || !list) return undefined
    const again = () => void loadOnce(store, key, list)
    again()
    window.addEventListener('online', again)
    return () => window.removeEventListener('online', again)
  }, [store, key, list, wanted])
  return store()
}

/** Where the member looks for meetings. */
export function useMeetingPlace(): MeetingPlace {
  const saved = useRecoveryStore((state) => state.settings.meetingPlace)
  return useMemo(() => meetingPlace(saved, detectTimezone()), [saved])
}

/** The list for the member's place. Empty, and never loading, where no list can be read. */
export function useNaList(wanted = true): NaList {
  const lists = listsOf(useMeetingPlace())
  const list = lists === 'au' ? 'au' : (lists ?? []).join('+')
  const held = useList(useNaListStore, NA_LIST_KEY, list, wanted)
  // For the moment between choosing somewhere else and its list starting to load.
  return useMemo(() => (held.list === list ? held : { ...emptyList(list), status: list && wanted ? 'loading' : 'idle' }), [held, list, wanted])
}

/** Virtual NA's meetings, for when someone wants one online. */
export function useOnlineList(wanted: boolean): NaList {
  return useList(useOnlineStore, ONLINE_LIST_KEY, 'online', wanted)
}
