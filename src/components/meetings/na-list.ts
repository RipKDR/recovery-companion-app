import { useEffect } from 'react'
import { create } from 'zustand'
import { get, set } from 'idb-keyval'
import { NA_LIST_KEY } from '@/lib/storage'
import { useRecoveryStore } from '@/store'
import { searchMeetings } from './bmlt-client'
import { NA_AUSTRALIA_LIST } from './meeting-utils'
import { STATES, stateOf } from './places'
import { toMeetingRecord, type MeetingRecord } from './types'

/*
 * NA Australia's whole meeting list, kept on this phone. It loads by itself: the request is the same for everyone and
 * says nothing about who is asking, where they are or what they look for. Place, day and words are matched here.
 *
 * Kept out of the member's own store, which is written out in full on every change.
 */
const REFRESH_AFTER_MS = 12 * 60 * 60 * 1000

interface NaList {
  status: 'idle' | 'loading' | 'ready' | 'failed'
  meetings: MeetingRecord[]
  /** When NA Australia last answered. */
  checkedAt: number | null
}

export const useNaListStore = create<NaList>(() => ({ status: 'idle', meetings: [], checkedAt: null }))

/** A list set in Settings other than NA Australia's keeps its own search. */
export const usesNaList = (apiRoot: string | undefined) => !apiRoot || apiRoot === NA_AUSTRALIA_LIST

/** Over half the rows give no time zone. Someone in a room keeps its state's time; an online one is left as unknown. */
function withZone(meeting: MeetingRecord): MeetingRecord {
  const state = stateOf(meeting)
  if (!state || meeting.timeZone?.startsWith('Australia/') || (meeting.format === 'online' && !meeting.timeZone)) return meeting
  return { ...meeting, timeZone: STATES[state].zone }
}

const isSaved = (value: unknown): value is { meetings: MeetingRecord[]; checkedAt: number } =>
  typeof value === 'object' && value !== null && 'meetings' in value && Array.isArray(value.meetings) && 'checkedAt' in value && typeof value.checkedAt === 'number'

let running: Promise<void> | null = null

async function load(force: boolean): Promise<void> {
  const store = useNaListStore
  if (store.getState().meetings.length === 0) {
    store.setState({ status: 'loading' })
    const saved: unknown = await get(NA_LIST_KEY).catch(() => null)
    if (isSaved(saved) && saved.meetings.length > 0) store.setState({ status: 'ready', meetings: saved.meetings, checkedAt: saved.checkedAt })
  }
  const { checkedAt, meetings } = store.getState()
  if (!force && checkedAt && Date.now() - checkedAt < REFRESH_AFTER_MS) return
  if (!navigator.onLine) {
    store.setState({ status: meetings.length > 0 ? 'ready' : 'failed' })
    return
  }
  store.setState({ status: 'loading' })
  try {
    const found = await searchMeetings({ apiRoot: NA_AUSTRALIA_LIST }, { everything: true })
    const fresh = { meetings: found.meetings.map(toMeetingRecord).map(withZone), checkedAt: Date.now() }
    if (fresh.meetings.length === 0) throw new Error('The meeting list came back empty.')
    store.setState({ status: 'ready', ...fresh })
    if (usesNaList(useRecoveryStore.getState().bmltApiRoot)) useRecoveryStore.getState().refreshKeptMeetings(fresh.meetings)
    // Full storage only means the list is asked for again next time.
    await set(NA_LIST_KEY, fresh).catch(() => undefined)
  } catch {
    store.setState({ status: 'failed' })
  }
}

export function loadNaList(force = false): Promise<void> {
  running ??= load(force).finally(() => { running = null })
  return running
}

/** The list, loading or refreshing it when a screen that shows meetings opens, and again when the phone is back online. */
export function useNaList(wanted = true): NaList {
  useEffect(() => {
    if (!wanted) return undefined
    void loadNaList()
    const again = () => void loadNaList()
    window.addEventListener('online', again)
    return () => window.removeEventListener('online', again)
  }, [wanted])
  return useNaListStore()
}
