import { describe, expect, it } from "vitest"
import type { StateStorage } from "zustand/middleware"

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

  it("clears the workspace, keeps the theme, and does not reseed on restart", async () => {
    const { storage } = createMemoryStorage()
    const name = "trackora-test-clear"
    const store = createTrackoraStore(name, storage)

    store.getState().initializeFirstRun()
    store.getState().updatePreferences({ theme: "dark" })
    store.getState().clearData()

    const cleared = store.getState()
    expect(cleared.applications).toHaveLength(0)
    expect(cleared.interviews).toHaveLength(0)
    expect(cleared.initialized).toBe(true)
    expect(cleared.isDemoData).toBe(false)
    expect(cleared.profile.name).toBe("")
    expect(cleared.preferences.theme).toBe("dark")

    const nextLaunch = createTrackoraStore(name, storage)
    await nextLaunch.persist.rehydrate()

    expect(nextLaunch.getState().initialized).toBe(true)
    expect(nextLaunch.getState().applications).toHaveLength(0)
    expect(nextLaunch.getState().isDemoData).toBe(false)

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
