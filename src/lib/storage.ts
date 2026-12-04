import type { StateStorage } from "zustand/middleware"

import { STORAGE_BACKUP_KEY, STORAGE_KEY } from "@/lib/constants"

const memoryFallback = new Map<string, string>()

function getBrowserStorage(): Storage | null {
  if (typeof window === "undefined") return null

  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function isLocalStorageAvailable(): boolean {
  const storage = getBrowserStorage()
  if (!storage) return false

  const probeKey = `${STORAGE_KEY}.probe`

  try {
    storage.setItem(probeKey, "1")
    storage.removeItem(probeKey)
    return true
  } catch {
    return false
  }
}

export function safeGetItem(key: string): string | null {
  const storage = getBrowserStorage()

  if (storage) {
    try {
      return storage.getItem(key)
    } catch {
      // Fall through to the in-memory copy when storage is blocked.
    }
  }

  return memoryFallback.get(key) ?? null
}

export function safeSetItem(key: string, value: string): boolean {
  memoryFallback.set(key, value)
  const storage = getBrowserStorage()
  if (!storage) return false

  try {
    storage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

export function safeRemoveItem(key: string): void {
  memoryFallback.delete(key)
  const storage = getBrowserStorage()
  if (!storage) return

  try {
    storage.removeItem(key)
  } catch {
    // The in-memory fallback is already cleared.
  }
}

export function backupCorruptState(rawValue: string): boolean {
  if (!rawValue) return false
  return safeSetItem(STORAGE_BACKUP_KEY, rawValue)
}

export function getStorageSize(): number {
  const raw = safeGetItem(STORAGE_KEY)
  if (!raw) return 0

  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(raw).length
  }

  return raw.length * 2
}

export const safeStateStorage: StateStorage = {
  getItem: (name) => safeGetItem(name),
  setItem: (name, value) => {
    safeSetItem(name, value)
  },
  removeItem: (name) => {
    safeRemoveItem(name)
  },
}
