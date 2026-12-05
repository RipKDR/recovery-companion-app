import type { RecoveryActions, RecoveryStore } from './state'

export type StoreSet = (
  partial: Partial<RecoveryStore> | ((state: RecoveryStore) => Partial<RecoveryStore>),
) => void
export type StoreGet = () => RecoveryStore

/** A slice creates a subset of the store's actions from zustand's set/get. */
export type Slice<K extends keyof RecoveryActions> = (set: StoreSet, get: StoreGet) => Pick<RecoveryActions, K>
