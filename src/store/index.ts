import { create } from 'zustand'
import { persist, type PersistStorage } from 'zustand/middleware'
import { storageManager } from '@/lib/storage'
import { migrateState, type PersistedRecoveryState } from './migrations'
import { STORE_NAME, STORE_VERSION, initialRecoveryData, type RecoveryStore } from './state'
import { createAccountSlice } from './slices/account'
import { createConnectionSlice } from './slices/connection'
import { createDailyPracticeSlice } from './slices/daily-practice'
import { createEngagementSlice } from './slices/engagement'
import { createSupportSlice } from './slices/support'

/** JSON wrapper over the storage manager (localStorage, IndexedDB fallback). */
const recoveryStorage: PersistStorage<PersistedRecoveryState> = {
  getItem: async (name) => {
    const value = await storageManager.getItem(name)
    return value ? JSON.parse(value) : null
  },
  setItem: async (name, value) => {
    await storageManager.setItem(name, JSON.stringify(value))
  },
  removeItem: async (name) => {
    await storageManager.removeItem(name)
  },
}

function isPersistedState(value: unknown): value is PersistedRecoveryState {
  return typeof value === 'object' && value !== null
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
    }),
    {
      name: STORE_NAME,
      version: STORE_VERSION,
      storage: recoveryStorage,
      migrate: (persistedState) => migrateState(isPersistedState(persistedState) ? persistedState : {}),
    },
  ),
)

export type { RecoveryStore, RecoveryData, RecoveryActions } from './state'
export * from './types'
