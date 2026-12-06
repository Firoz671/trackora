import type { StateStorage } from "zustand/middleware"

import { STORAGE_BACKUP_KEY, STORAGE_KEY } from "@/lib/constants"

const memoryFallback = new Map<string, string>()

export const STORAGE_WRITE_WARNING =
  "Your latest changes could not be saved to this browser. They are kept for this tab, but may not survive a reload. Free up browser storage or allow local storage to keep them."

export const STORAGE_READ_ONLY_WARNING =
  "Your workspace is readable, but browser storage is read-only. Changes are kept for this tab and may not survive a reload."

export const STORAGE_UNAVAILABLE_WARNING =
  "Browser storage is unavailable. Trackora will still work in this tab, but changes will not survive a reload."

export interface LocalStorageAccess {
  canRead: boolean
  canWrite: boolean
}

export type StorageStatus = "available" | "read-only" | "unavailable"

export function getStorageStatus(access: LocalStorageAccess): StorageStatus {
  if (access.canRead && access.canWrite) return "available"
  if (access.canRead) return "read-only"
  return "unavailable"
}

function getBrowserStorage(): Storage | null {
  if (typeof window === "undefined") return null

  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function getLocalStorageAccess(): LocalStorageAccess {
  const storage = getBrowserStorage()
  if (!storage) return { canRead: false, canWrite: false }

  try {
    storage.getItem(STORAGE_KEY)
  } catch {
    return { canRead: false, canWrite: false }
  }

  const probeKey = `${STORAGE_KEY}.probe`

  try {
    storage.setItem(probeKey, "1")
    storage.removeItem(probeKey)
    return { canRead: true, canWrite: true }
  } catch {
    try {
      storage.removeItem(probeKey)
    } catch {
      // Nothing else can be cleaned up when storage is read-only.
    }

    return { canRead: true, canWrite: false }
  }
}

export function safeGetItem(key: string): string | null {
  const memoryValue = memoryFallback.get(key)
  if (memoryValue !== undefined) return memoryValue

  const storage = getBrowserStorage()

  if (storage) {
    try {
      return storage.getItem(key)
    } catch {
      // Storage is blocked and there is no in-memory copy.
    }
  }

  return null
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

export function backupCorruptState(
  rawValue: string,
  storage?: StateStorage,
  backupKey: string = STORAGE_BACKUP_KEY,
): boolean {
  if (!rawValue) return false

  if (!storage) {
    return safeSetItem(backupKey, rawValue)
  }

  try {
    storage.setItem(backupKey, rawValue)
    return true
  } catch {
    return false
  }
}

export function getStorageSize(): number {
  const raw = safeGetItem(STORAGE_KEY)
  if (!raw) return 0

  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(raw).length
  }

  return raw.length * 2
}

export function createSafeStateStorage(
  onWriteResult?: (success: boolean) => void,
  canWrite: () => boolean = () => true,
): StateStorage {
  return {
    getItem: (name) => safeGetItem(name),
    setItem: (name, value) => {
      if (!canWrite()) return

      const success = safeSetItem(name, value)
      onWriteResult?.(success)
    },
    removeItem: (name) => {
      safeRemoveItem(name)
    },
  }
}
