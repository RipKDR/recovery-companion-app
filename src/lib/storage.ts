import { del, get, set } from 'idb-keyval'

interface StorageAdapter {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
  removeItem(key: string): Promise<void>
}

class LocalStorageAdapter implements StorageAdapter {
  async getItem(key: string) {
    try {
      return localStorage.getItem(key)
    } catch (error) {
      console.error('LocalStorage getItem failed:', error)
      return null
    }
  }
  async setItem(key: string, value: string) {
    try {
      localStorage.setItem(key, value)
    } catch (error) {
      console.error('LocalStorage setItem failed:', error)
      throw error
    }
  }
  async removeItem(key: string) {
    try {
      localStorage.removeItem(key)
    } catch (error) {
      console.error('LocalStorage removeItem failed:', error)
      throw error
    }
  }
}

/** idb-keyval's default store is the same "keyval-store"/"keyval" database the original used. */
class IndexedDbAdapter implements StorageAdapter {
  async getItem(key: string) {
    try {
      return (await get<string>(key)) ?? null
    } catch (error) {
      console.error('IndexedDB getItem failed:', error)
      return null
    }
  }
  async setItem(key: string, value: string) {
    try {
      await set(key, value)
    } catch (error) {
      console.error('IndexedDB setItem failed:', error)
      throw error
    }
  }
  async removeItem(key: string) {
    try {
      await del(key)
    } catch (error) {
      console.error('IndexedDB removeItem failed:', error)
      throw error
    }
  }
}

/**
 * IndexedDB first (no ~5 MB cap, so voice notes fit); localStorage only when IndexedDB is missing.
 * Deliberate change from the web original, which was localStorage-first: the app has no legacy data to migrate.
 */
class StorageManager {
  private adapter: StorageAdapter
  private quotaWarningShown = false

  constructor() {
    this.adapter = typeof indexedDB !== 'undefined' ? new IndexedDbAdapter() : new LocalStorageAdapter()
  }

  getItem(key: string) {
    return this.adapter.getItem(key)
  }

  async setItem(key: string, value: string) {
    try {
      await this.adapter.setItem(key, value)
    } catch (error) {
      if (!this.quotaWarningShown) {
        this.quotaWarningShown = true
        console.warn('Storage quota exceeded. Consider exporting your data.')
      }
      throw error
    }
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
