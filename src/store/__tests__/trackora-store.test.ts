import { describe, expect, it } from "vitest"
import type { StateStorage } from "zustand/middleware"

import { STORAGE_VERSION } from "@/lib/constants"
import { STORAGE_WRITE_WARNING } from "@/lib/storage"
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

function createFailingStorage() {
  const values = new Map<string, string>()
  let failing = true

  const storage: StateStorage = {
    getItem: (name) => values.get(name) ?? null,
    setItem: (name, value) => {
      if (failing) throw new Error("quota exceeded")
      values.set(name, value)
    },
    removeItem: (name) => {
      values.delete(name)
    },
  }

  return {
    storage,
    values,
    setFailing: (value: boolean) => {
      failing = value
    },
  }
}

describe("Trackora store lifecycle", () => {
  it("seeds demo data on the first run and never twice", () => {
    const { storage } = createMemoryStorage()
    const store = createTrackoraStore("trackora-test-first-run", storage)

    expect(store.getState().initialized).toBe(false)
    expect(store.getState().applications).toHaveLength(0)

    store.getState().initializeFirstRun()

    const firstRun = store.getState()
    expect(firstRun.initialized).toBe(true)
    expect(firstRun.isDemoData).toBe(true)
    expect(firstRun.applications).toHaveLength(14)
    expect(firstRun.interviews).toHaveLength(9)
    expect(firstRun.profile.name).toBe("Alex Morgan")

    const ids = firstRun.applications.map((application) => application.id)
    const lastMutationAt = firstRun.lastMutationAt

    store.getState().initializeFirstRun()

    expect(store.getState().applications.map((application) => application.id)).toEqual(ids)
    expect(store.getState().lastMutationAt).toBe(lastMutationAt)
  })

  it("clears the workspace, keeps profile and theme, and does not reseed on restart", async () => {
    const { storage } = createMemoryStorage()
    const name = "trackora-test-clear"
    const store = createTrackoraStore(name, storage)

    store.getState().initializeFirstRun()
    store.getState().updateProfile({ name: "Sam Rivera" })
    store.getState().updatePreferences({ theme: "dark" })
    store.getState().clearData()

    const cleared = store.getState()
    expect(cleared.applications).toHaveLength(0)
    expect(cleared.interviews).toHaveLength(0)
    expect(cleared.initialized).toBe(true)
    expect(cleared.isDemoData).toBe(false)
    expect(cleared.profile.name).toBe("Sam Rivera")
    expect(cleared.preferences.theme).toBe("dark")

    const nextLaunch = createTrackoraStore(name, storage)
    await nextLaunch.persist.rehydrate()

    expect(nextLaunch.getState().initialized).toBe(true)
    expect(nextLaunch.getState().applications).toHaveLength(0)
    expect(nextLaunch.getState().isDemoData).toBe(false)
    expect(nextLaunch.getState().profile.name).toBe("Sam Rivera")
    expect(nextLaunch.getState().preferences.theme).toBe("dark")

    // Mirrors StoreHydrator: only an uninitialized store is seeded.
    if (!nextLaunch.getState().initialized) {
      nextLaunch.getState().initializeFirstRun()
    }

    expect(nextLaunch.getState().applications).toHaveLength(0)
  })

  it("restores demo data on demand after a clean start", () => {
    const { storage } = createMemoryStorage()
    const store = createTrackoraStore("trackora-test-load-demo", storage)

    store.getState().initializeFirstRun()
    store.getState().updatePreferences({ theme: "dark" })
    store.getState().dismissDemoBanner()
    store.getState().clearData()
    store.getState().loadDemoData()

    const restored = store.getState()
    expect(restored.applications).toHaveLength(14)
    expect(restored.interviews).toHaveLength(9)
    expect(restored.profile.name).toBe("Alex Morgan")
    expect(restored.initialized).toBe(true)
    expect(restored.isDemoData).toBe(true)
    expect(restored.preferences.theme).toBe("dark")
    expect(restored.preferences.demoBannerDismissed).toBe(false)
  })

  it("persists workspace changes and rehydrates them", async () => {
    const { storage } = createMemoryStorage()
    const name = "trackora-test-persist"
    const store = createTrackoraStore(name, storage)

    store.getState().initializeFirstRun()
    store.getState().updatePreferences({ theme: "dark" })
    store.getState().dismissDemoBanner()
    store.getState().updateProfile({ name: "Sam Rivera" })

    expect(storage.getItem(name)).not.toBeNull()

    const nextLaunch = createTrackoraStore(name, storage)
    await nextLaunch.persist.rehydrate()

    const restored = nextLaunch.getState()
    expect(restored.applications).toHaveLength(14)
    expect(restored.interviews).toHaveLength(9)
    expect(restored.profile.name).toBe("Sam Rivera")
    expect(restored.preferences.theme).toBe("dark")
    expect(restored.preferences.demoBannerDismissed).toBe(true)
    expect(restored.isDemoData).toBe(true)
    // The hydrator, not persistence, owns this transient flag.
    expect(restored.hasHydrated).toBe(false)
  })
})

describe("persistence recovery", () => {
  it("keeps corrupt JSON, backs it up, and reports the recovery error", async () => {
    const name = "trackora-test-corrupt-store"
    const { storage, values } = createMemoryStorage()
    const corrupt = "{not valid json"
    values.set(name, corrupt)

    const store = createTrackoraStore(name, storage)
    await store.persist.rehydrate()

    const state = store.getState()
    expect(state.storageError).toMatch(/not valid JSON/)
    expect(state.applications).toHaveLength(0)
    expect(state.initialized).toBe(false)
    expect(storage.getItem(name)).toBe(corrupt)
    expect(storage.getItem(`${name}.backup`)).toBe(corrupt)
  })

  it("keeps data with the wrong shape and reports a recovery error", async () => {
    const name = "trackora-test-wrong-shape-store"
    const { storage, values } = createMemoryStorage()
    const raw = JSON.stringify({
      state: { applications: "not-an-array" },
      version: STORAGE_VERSION,
    })
    values.set(name, raw)

    const store = createTrackoraStore(name, storage)
    await store.persist.rehydrate()

    const state = store.getState()
    expect(state.storageError).toMatch(/expected shape/)
    expect(state.applications).toHaveLength(0)
    expect(state.initialized).toBe(false)
    expect(storage.getItem(name)).toBe(raw)
    expect(storage.getItem(`${name}.backup`)).toBe(raw)
  })

  it("refuses newer storage, backs it up, and does not seed over it", async () => {
    const name = "trackora-test-newer-store"
    const { storage, values } = createMemoryStorage()
    const raw = JSON.stringify({
      state: { applications: [] },
      version: STORAGE_VERSION + 1,
    })
    values.set(name, raw)

    const store = createTrackoraStore(name, storage)
    await store.persist.rehydrate()

    const state = store.getState()
    expect(state.storageError).toMatch(/newer version/)
    expect(state.applications).toHaveLength(0)
    expect(state.initialized).toBe(false)
    expect(storage.getItem(name)).toBe(raw)
    expect(storage.getItem(`${name}.backup`)).toBe(raw)
  })
})

describe("storage write warnings", () => {
  it("warns when writes fail and clears the warning after a successful write", async () => {
    const name = "trackora-test-write-failure"
    const { storage, setFailing } = createFailingStorage()
    const store = createTrackoraStore(name, storage)

    store.getState().initializeFirstRun()
    expect(store.getState().storageWarning).toBe(STORAGE_WRITE_WARNING)

    store.getState().updateProfile({ name: "Sam Rivera" })
    expect(store.getState().storageWarning).toBe(STORAGE_WRITE_WARNING)

    setFailing(false)
    store.getState().updateProfile({ name: "Sam Rivera" })
    expect(store.getState().storageWarning).toBeNull()

    const nextLaunch = createTrackoraStore(name, storage)
    await nextLaunch.persist.rehydrate()
    expect(nextLaunch.getState().profile.name).toBe("Sam Rivera")
  })
})
