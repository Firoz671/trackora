import { describe, expect, it } from "vitest"
import type { StateStorage } from "zustand/middleware"

import { STORAGE_VERSION } from "@/lib/constants"
import {
  STORAGE_READ_ONLY_WARNING,
  STORAGE_UNAVAILABLE_WARNING,
} from "@/lib/storage"
import { hydrateTrackoraStore } from "@/store/hydrate"
import { createTrackoraStore } from "@/store/trackora-store"

function createMemoryStorage() {
  const values = new Map<string, string>()

  const storage: StateStorage = {
    getItem: (name) => values.get(name) ?? null,
    setItem: (name, value) => {
      values.set(name, value)
    },
    removeItem: (name) => {
      values.delete(name)
    },
  }

  return { storage, values }
}

function createReadOnlyStorage(values: Map<string, string>): StateStorage {
  return {
    getItem: (name) => values.get(name) ?? null,
    setItem: () => {
      throw new Error("storage is read-only")
    },
    removeItem: () => undefined,
  }
}

function readFrom(storage: StateStorage): (key: string) => string | null {
  return (key) => {
    const value = storage.getItem(key)
    return typeof value === "string" ? value : null
  }
}

describe("store hydration", () => {
  it("hydrates readable data even when writes are blocked", async () => {
    const name = "trackora-test-read-only"
    const { storage, values } = createMemoryStorage()
    const seed = createTrackoraStore(name, storage)

    seed.getState().initializeFirstRun()
    seed.getState().updateProfile({ name: "Existing User" })

    const readOnly = createReadOnlyStorage(values)
    const store = createTrackoraStore(name, readOnly)

    await hydrateTrackoraStore({
      store,
      read: readFrom(readOnly),
      canRead: true,
      canWrite: false,
      storageName: name,
    })

    const state = store.getState()
    expect(state.applications).toHaveLength(14)
    expect(state.profile.name).toBe("Existing User")
    expect(state.storageWarning).toBe(STORAGE_READ_ONLY_WARNING)
    expect(state.hasHydrated).toBe(true)
  })

  it("seeds demo data once when readable storage is empty and writes are blocked", async () => {
    const name = "trackora-test-read-only-empty"
    const values = new Map<string, string>()
    const readOnly = createReadOnlyStorage(values)
    const store = createTrackoraStore(name, readOnly)

    await hydrateTrackoraStore({
      store,
      read: readFrom(readOnly),
      canRead: true,
      canWrite: false,
      storageName: name,
    })

    const state = store.getState()
    expect(state.applications).toHaveLength(14)
    expect(state.isDemoData).toBe(true)
    expect(state.storageWarning).toBe(STORAGE_READ_ONLY_WARNING)
    expect(state.hasHydrated).toBe(true)
  })

  it("keeps corrupt data untouched and surfaces a recovery error", async () => {
    const name = "trackora-test-corrupt-hydrate"
    const { storage, values } = createMemoryStorage()
    const corrupt = "{not valid json"
    values.set(name, corrupt)

    const store = createTrackoraStore(name, storage)

    await hydrateTrackoraStore({
      store,
      read: readFrom(storage),
      canRead: true,
      canWrite: true,
      storageName: name,
    })

    const state = store.getState()
    expect(state.applications).toHaveLength(0)
    expect(state.initialized).toBe(false)
    expect(state.storageError).toMatch(/not valid JSON/)
    expect(state.hasHydrated).toBe(true)
    expect(storage.getItem(name)).toBe(corrupt)
    expect(storage.getItem(`${name}.backup`)).toBe(corrupt)
  })

  it("does not reseed an intentionally cleared workspace", async () => {
    const name = "trackora-test-cleared-hydrate"
    const { storage } = createMemoryStorage()
    const seed = createTrackoraStore(name, storage)

    seed.getState().initializeFirstRun()
    seed.getState().clearData()

    const store = createTrackoraStore(name, storage)

    await hydrateTrackoraStore({
      store,
      read: readFrom(storage),
      canRead: true,
      canWrite: true,
      storageName: name,
    })

    const state = store.getState()
    expect(state.applications).toHaveLength(0)
    expect(state.initialized).toBe(true)
    expect(state.isDemoData).toBe(false)
  })

  it("works in the tab when storage cannot be read", async () => {
    const name = "trackora-test-unavailable"
    const store = createTrackoraStore(name, createReadOnlyStorage(new Map()))

    await hydrateTrackoraStore({
      store,
      read: () => null,
      canRead: false,
      canWrite: false,
      storageName: name,
    })

    const state = store.getState()
    expect(state.applications).toHaveLength(14)
    expect(state.storageWarning).toBe(STORAGE_UNAVAILABLE_WARNING)
    expect(state.hasHydrated).toBe(true)
  })

  it("does not seed over a newer persisted version", async () => {
    const name = "trackora-test-newer-hydrate"
    const { storage, values } = createMemoryStorage()
    const raw = JSON.stringify({
      state: {},
      version: STORAGE_VERSION + 1,
    })
    values.set(name, raw)

    const store = createTrackoraStore(name, storage)

    await hydrateTrackoraStore({
      store,
      read: readFrom(storage),
      canRead: true,
      canWrite: true,
      storageName: name,
    })

    const state = store.getState()
    expect(state.applications).toHaveLength(0)
    expect(state.initialized).toBe(false)
    expect(state.storageError).toMatch(/newer version/)
    expect(storage.getItem(name)).toBe(raw)
    expect(storage.getItem(`${name}.backup`)).toBe(raw)
  })
})
