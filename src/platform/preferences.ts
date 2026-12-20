import { storage } from './storage'

export const preferences = {
  get<T>(key: string, fallback: T): T {
    const raw = storage.getItem(key)
    if (!raw) {
      return fallback
    }

    try {
      return JSON.parse(raw) as T
    } catch {
      return fallback
    }
  },
  set<T>(key: string, value: T) {
    storage.setItem(key, JSON.stringify(value))
  },
}
