import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { StateStorage } from "zustand/middleware"

import { STORAGE_BACKUP_KEY, STORAGE_KEY } from "@/lib/constants"
import {
  backupCorruptState,
  createSafeStateStorage,
  getLocalStorageAccess,
  getStorageSize,
  getStorageStatus,
  safeGetItem,
  safeRemoveItem,
  safeSetItem,
} from "@/lib/storage"

beforeEach(() => {
  window.localStorage.clear()
  safeRemoveItem(STORAGE_BACKUP_KEY)
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("safe storage helpers", () => {
  it("writes, reads, and removes values", () => {
    expect(safeSetItem("trackora-test-key", "value")).toBe(true)
    expect(safeGetItem("trackora-test-key")).toBe("value")

    safeRemoveItem("trackora-test-key")

    expect(safeGetItem("trackora-test-key")).toBeNull()
  })

  it("keeps a copy of corrupt state in the backup key", () => {
    const corrupt = "{not valid json"

    expect(backupCorruptState(corrupt)).toBe(true)
    expect(safeGetItem(STORAGE_BACKUP_KEY)).toBe(corrupt)
  })

  it("measures the persisted payload in bytes", () => {
    safeSetItem(STORAGE_KEY, "abc")

    expect(getStorageSize()).toBe(3)
  })

  it("does not back up an empty payload", () => {
    expect(backupCorruptState("")).toBe(false)
    expect(safeGetItem(STORAGE_BACKUP_KEY)).toBeNull()
  })
})

describe("storage capability detection", () => {
  it("reports readable and writable storage", () => {
    expect(getLocalStorageAccess()).toEqual({ canRead: true, canWrite: true })
  })

  it("reports unreadable storage when reads throw", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage blocked")
    })

    expect(getLocalStorageAccess()).toEqual({
      canRead: false,
      canWrite: false,
    })
  })

  it("keeps reads available when writes are blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded")
    })

    expect(getLocalStorageAccess()).toEqual({
      canRead: true,
      canWrite: false,
    })
  })

  it("maps access capabilities to a user-facing storage status", () => {
    expect(getStorageStatus({ canRead: true, canWrite: true })).toBe(
      "available",
    )
    expect(getStorageStatus({ canRead: true, canWrite: false })).toBe(
      "read-only",
    )
    expect(getStorageStatus({ canRead: false, canWrite: false })).toBe(
      "unavailable",
    )
  })
})

describe("write failure handling", () => {
  it("keeps a session copy when the browser rejects a write", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded")
    })

    expect(safeSetItem("trackora-test-quota", "value")).toBe(false)
    expect(safeGetItem("trackora-test-quota")).toBe("value")
  })

  it("prefers the session copy over a stale stored value", () => {
    window.localStorage.setItem("trackora-test-stale", "old")
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded")
    })

    expect(safeSetItem("trackora-test-stale", "new")).toBe(false)
    expect(safeGetItem("trackora-test-stale")).toBe("new")
  })

  it("reports failed and successful writes to the store", () => {
    const results: boolean[] = []
    const storage = createSafeStateStorage((success) => {
      results.push(success)
    })
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("quota exceeded")
      })

    storage.setItem("trackora-test-report", "first")
    expect(results).toEqual([false])

    setItem.mockRestore()
    storage.setItem("trackora-test-report", "second")
    expect(results).toEqual([false, true])
  })

  it("skips writes while persistence is suppressed", () => {
    const results: boolean[] = []
    const storage = createSafeStateStorage(
      (success) => {
        results.push(success)
      },
      () => false,
    )

    storage.setItem("trackora-test-suppressed", "value")

    expect(results).toEqual([])
    expect(window.localStorage.getItem("trackora-test-suppressed")).toBeNull()
  })

  it("reports a failed backup instead of throwing", () => {
    const storage: StateStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error("storage blocked")
      },
      removeItem: () => undefined,
    }

    expect(backupCorruptState("raw", storage, "trackora-test-backup")).toBe(
      false,
    )
  })
})
