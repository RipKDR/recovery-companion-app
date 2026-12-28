import { create } from 'zustand'
import { recordStreakActivity } from '@/lib/streaks'
import type { NewJournalEntry } from './types'
import { persist, type PersistStorage } from 'zustand/middleware'
import { storageManager } from '@/lib/storage'
import { migrateState, savedVersion, type PersistedRecoveryState } from './migrations'
import { STORE_NAME, STORE_VERSION, initialRecoveryData, longIdSuffix, type RecoveryStore } from './state'
import { createAccountSlice } from './slices/account'
import { createBooksAndVoicesSlice } from './slices/books-and-voices'
import { createConnectionSlice } from './slices/connection'
import { createDailyPracticeSlice } from './slices/daily-practice'
import { createEngagementSlice } from './slices/engagement'
import { createKeepingSlice } from './slices/keeping'
import { createSupportSlice } from './slices/support'

// The store updates synchronously. Only a completed storage transaction means saved.
export const useStorageStatus = create<'loading' | 'unreadable' | 'saving' | 'saved' | 'failed'>(() => 'loading')
let revision = 0
let latestWrite = Promise.resolve(true)

function write(value: { state: PersistedRecoveryState; version?: number }) {
  const current = ++revision
  // An older record is written back while the app is still opening. Saying "saved" then would be heard before the store
  // counts as open, and never again: the app would wait on its opening screen. onRehydrateStorage speaks for that write.
  const report = (status: 'saving' | 'saved' | 'failed') => {
    if (useRecoveryStore.persist.hasHydrated()) useStorageStatus.setState(status)
  }
  report('saving')
  const save = async () => {
    try {
      await storageManager.setItem(STORE_NAME, JSON.stringify(value))
      if (current === revision) report('saved')
      return true
    } catch {
      if (current === revision) report('failed')
      return false
    }
  }
  latestWrite = save()
  return latestWrite
}

export function waitForSave() {
  return latestWrite
}

export function retrySave() {
  if (useRecoveryStore.persist.hasHydrated()) useRecoveryStore.setState({})
}

/** Makes a change and waits for storage. When it does not get there, what it changed goes back, so the screen shows what is kept. */
export async function saveOrRevert(change: () => void): Promise<boolean> {
  const before = useRecoveryStore.getState()
  change()
  const after = useRecoveryStore.getState()
  if (await waitForSave()) return true
  // A part that changed again in the meantime holds newer words, and stays.
  useRecoveryStore.setState((now) => {
    const reverted: Partial<RecoveryStore> = Object.fromEntries(Object.entries(before).filter(([key, value]) => {
      const part = key as keyof RecoveryStore
      return after[part] !== value && now[part] === after[part]
    }))
    // A date change can trigger other scene and seed writes before storage reports a failure.
    if (before.profile !== after.profile && now.profile === after.profile) {
      if (now.garden.standing === after.garden.standing && before.garden.standing !== after.garden.standing) {
        reverted.garden = { ...now.garden, standing: before.garden.standing }
      }
      const prior = before.celebratedMilestones
      const changed = after.celebratedMilestones
      if (prior !== changed && now.celebratedMilestones !== changed) {
        const records = { ...now.celebratedMilestones }
        for (const id of new Set([...Object.keys(prior), ...Object.keys(changed)])) {
          if (prior[id] === changed[id] || records[id] !== changed[id]) continue
          if (prior[id]) records[id] = prior[id]
          else delete records[id]
        }
        reverted.celebratedMilestones = records
      }
    }
    return reverted
  })
  return false
}

const recoveryStorage: PersistStorage<PersistedRecoveryState> = {
  getItem: async (name) => {
    const value = await storageManager.getItem(name)
    if (value === null) return null
    const record: unknown = JSON.parse(value)
    if (!record || typeof record !== 'object' || !('state' in record) || !isPersistedState(record.state)) {
      throw new Error('Unreadable local data')
    }
    // Zustand only calls migrate when the wrapper looks old. Either version can require
    // a write-back, but the state's own version decides which migrations to run.
    const version = Math.min(savedVersion(record), savedVersion(record.state))
    return { state: withoutExactDistances(record.state), version }
  },
  setItem: async (_name, value) => {
    const migrating = !useRecoveryStore.persist.hasHydrated()
    if (!(await write(value)) && migrating) throw new Error('Could not save updated data')
  },
  removeItem: async (name) => {
    await storageManager.removeItem(name)
  },
}

/**
 * Earlier versions measured distances from the member's exact position, to 0.1 km, which gives that position away. Whole
 * kilometres are measured from a rounded one. Not a migration: the same store version wrote both.
 */
function withoutExactDistances(state: PersistedRecoveryState): PersistedRecoveryState {
  const cache = state.meetingCache
  if (!Array.isArray(cache?.meetings)) return state
  if (cache.meetings.every((meeting) => meeting.distanceKm === undefined || Number.isInteger(meeting.distanceKm))) return state
  return { ...state, meetingCache: { ...cache, meetings: cache.meetings.map((meeting) => ({ ...meeting, distanceKm: undefined })) } }
}

function isPersistedState(value: unknown): value is PersistedRecoveryState {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && Object.keys(value).length > 0
}

export const useRecoveryStore = create<RecoveryStore>()(
  persist<RecoveryStore, [], [], PersistedRecoveryState>(
    (set, get) => ({
      ...initialRecoveryData,
      ...createDailyPracticeSlice(set, get),
      ...createAccountSlice(set, get),
      ...createEngagementSlice(set, get),
      ...createConnectionSlice(set, get),
      ...createSupportSlice(set, get),
      ...createKeepingSlice(set, get),
      ...createBooksAndVoicesSlice(set, get),
    }),
    {
      name: STORE_NAME,
      version: STORE_VERSION,
      storage: recoveryStorage,
      // A sponsor or voice-link visitor shares the device but not the member's record. MemberShell starts it.
      skipHydration: true,
      onRehydrateStorage: () => (state) => useStorageStatus.setState(state ? 'saved' : 'unreadable'),
      migrate: (persistedState) => migrateState(isPersistedState(persistedState) ? persistedState : {}),
    },
  ),
)

let memberStoreStarted = false

/** Opens the saved member record once the member's own shell is on screen, never for a visitor link. */
export function startMemberStore() {
  if (memberStoreStarted) return
  memberStoreStarted = true
  Promise.resolve(useRecoveryStore.persist.rehydrate()).catch(() => useStorageStatus.setState('unreadable'))
}

export type { RecoveryStore, RecoveryData, RecoveryActions } from './state'
export * from './types'

// Keep the original and its draft visible until the replacement and draft removal commit together.
export async function finishJournalEntry(entry: NewJournalEntry, editingId?: string) {
  const before = useRecoveryStore.getState()
  const key = editingId ? `edit:${editingId}` : 'new'
  const id = editingId ?? `journal_${Date.now()}_${longIdSuffix()}`
  const updatedAtISO = new Date().toISOString()
  const saved = { ...entry, id, updatedAtISO }
  const apply = (state: RecoveryStore) => {
    const journalDrafts = { ...state.journalDrafts }
    if (journalDrafts[key] === before.journalDrafts[key]) delete journalDrafts[key]
    return {
      journalEntries: { ...state.journalEntries, [id]: saved },
      journalDrafts,
      streaks: editingId ? state.streaks : {
        ...state.streaks, journaling: recordStreakActivity(state.streaks.journaling, updatedAtISO),
      },
    }
  }
  if (!(await write({ state: { ...before, ...apply(before) }, version: STORE_VERSION }))) return false
  // Merge with any unrelated edits made during the transaction. Never revive a deleted profile or entry.
  const current = useRecoveryStore.getState()
  if (current.profile?.id !== before.profile?.id || current.journalEntries[id] !== before.journalEntries[id]) return false
  useRecoveryStore.setState(apply)
  return true
}
