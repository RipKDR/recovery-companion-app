import { del, get, set } from 'idb-keyval'

/** NA's public meeting lists, kept apart from the member's own store. */
export const NA_LIST_KEY = 'recovery-companion-na-list'
export const ONLINE_LIST_KEY = 'recovery-companion-online-list'

interface StorageAdapter {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
  removeItem(key: string): Promise<void>
}

// A failed read is not an empty account. Let hydration fail rather than overwrite existing work.
const webStorage: StorageAdapter = {
  getItem: async (key) => localStorage.getItem(key),
  setItem: async (key, value) => localStorage.setItem(key, value),
  removeItem: async (key) => localStorage.removeItem(key),
}

const database: StorageAdapter = {
  getItem: async (key) => (await get<string>(key)) ?? null,
  setItem: (key, value) => set(key, value),
  removeItem: (key) => del(key),
}

class StorageManager {
  private adapter = typeof indexedDB !== 'undefined' ? database : webStorage

  getItem(key: string) {
    return this.adapter.getItem(key)
  }

  setItem(key: string, value: string) {
    return this.adapter.setItem(key, value)
  }

  removeItem(key: string) {
    return this.adapter.removeItem(key)
  }

  isPrivateMode(): boolean {
    try {
      const testKey = '__private_test__'
      localStorage.setItem(testKey, '1')
      localStorage.removeItem(testKey)
      return false
    } catch {
      return true
    }
  }

  async estimateQuota(): Promise<{ usage: number; quota: number } | null> {
    if ('storage' in navigator && 'estimate' in navigator.storage) {
      try {
        const estimate = await navigator.storage.estimate()
        return { usage: estimate.usage || 0, quota: estimate.quota || 0 }
      } catch {
        return null
      }
    }
    return null
  }
}

export const storageManager = new StorageManager()
