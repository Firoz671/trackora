import { beforeEach, describe, expect, it } from "vitest"

import { STORAGE_BACKUP_KEY, STORAGE_KEY } from "@/lib/constants"
import {
  backupCorruptState,
  getStorageSize,
  safeGetItem,
  safeRemoveItem,
  safeSetItem,
} from "@/lib/storage"

beforeEach(() => {
  window.localStorage.clear()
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
