import { migrate } from '../store/migrations'
import type { StorageAdapter } from './StorageAdapter'

const KEY = 'levelup.state.v1'

export const localStorageAdapter: StorageAdapter = {
  load() {
    try {
      const raw = localStorage.getItem(KEY)
      if (!raw) return null
      return migrate(JSON.parse(raw))
    } catch (e) {
      console.error('Failed to load saved data', e)
      // keep the corrupt blob for manual recovery instead of silently wiping it
      try {
        const raw = localStorage.getItem(KEY)
        if (raw) localStorage.setItem(KEY + '.corrupt', raw)
      } catch { /* ignore */ }
      return null
    }
  },
  save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch (e) {
      console.error('Failed to save', e)
    }
  },
  clear() {
    localStorage.removeItem(KEY)
  },
}
