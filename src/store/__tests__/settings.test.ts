import { describe, expect, it } from "vitest"
import type { StateStorage } from "zustand/middleware"

import { STORAGE_VERSION } from "@/lib/constants"
import { createDemoData } from "@/lib/seed"
import { STORAGE_WRITE_WARNING } from "@/lib/storage"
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

function createFailingStorage() {
  const values = new Map<string, string>()

  const storage: StateStorage = {
    getItem: (name) => values.get(name) ?? null,
    setItem: () => {
      throw new Error("quota exceeded")
    },
    removeItem: (name) => {
      values.delete(name)
    },
  }

  return { storage, values }
}

function createClock(start = "2026-12-05T09:00:00.000Z") {
  let current = new Date(start)

  return {
    clock: () => current,
    advance: (value: string) => {
      current = new Date(value)
    },
  }
}

describe("settings data actions", () => {
  it("imports a workspace and keeps the previous one as a transient backup", () => {
    const { storage } = createMemoryStorage()
    const { clock } = createClock()
    const store = createTrackoraStore("trackora-settings-import", storage, clock)
    const original = createDemoData(new Date(2026, 11, 2, 9, 0, 0))
    const imported = createDemoData(new Date(2026, 11, 4, 9, 0, 0))

    store.getState().initializeFirstRun()
    store.getState().updateProfile({ name: "Before Import" })
    const before = store.getState()

    store.getState().importData({
      applications: imported.applications.slice(0, 2),
      interviews: imported.interviews.slice(0, 1),
      profile: { ...imported.profile, name: "After Import" },
      preferences: { ...imported.preferences, theme: "dark" },
    })

    const after = store.getState()
    expect(after.applications).toHaveLength(2)
    expect(after.interviews).toHaveLength(1)
    expect(after.profile.name).toBe("After Import")
    expect(after.preferences.theme).toBe("dark")
    expect(after.initialized).toBe(true)
    expect(after.isDemoData).toBe(false)
    expect(after.importBackup).toMatchObject({
      profile: { name: "Before Import" },
      isDemoData: true,
    })
    expect(after.importBackup?.applications).toHaveLength(
      original.applications.length,
    )
    expect(after.importBackup?.applications).toEqual(before.applications)

    store.getState().restoreImportBackup()

    expect(store.getState().applications).toEqual(before.applications)
    expect(store.getState().profile.name).toBe("Before Import")
    expect(store.getState().importBackup).toBeNull()
  })

  it("dismisses the import backup without changing the imported workspace", () => {
    const { storage } = createMemoryStorage()
    const { clock } = createClock()
    const store = createTrackoraStore(
      "trackora-settings-dismiss-backup",
      storage,
      clock,
    )
    const imported = createDemoData(new Date(2026, 11, 4, 9, 0, 0))

    store.getState().importData({
      applications: imported.applications,
      interviews: imported.interviews,
      profile: imported.profile,
      preferences: imported.preferences,
    })

    store.getState().dismissImportBackup()

    expect(store.getState().importBackup).toBeNull()
    expect(store.getState().applications).toHaveLength(
      imported.applications.length,
    )
  })

  it("clears applications and interviews while preserving profile and preferences", () => {
    const { storage } = createMemoryStorage()
    const { clock } = createClock()
    const store = createTrackoraStore("trackora-settings-clear", storage, clock)

    store.getState().initializeFirstRun()
    store.getState().updateProfile({
      name: "Kept Person",
      email: "kept@example.com",
      headline: "Still here",
    })
    store.getState().updatePreferences({
      theme: "dark",
      defaultView: "board",
      pageSize: 50,
      weekStartsOn: 0,
    })
    store.getState().clearData()

    const state = store.getState()
    expect(state.applications).toEqual([])
    expect(state.interviews).toEqual([])
    expect(state.initialized).toBe(true)
    expect(state.isDemoData).toBe(false)
    expect(state.profile).toEqual({
      name: "Kept Person",
      email: "kept@example.com",
      headline: "Still here",
    })
    expect(state.preferences).toMatchObject({
      theme: "dark",
      defaultView: "board",
      pageSize: 50,
      weekStartsOn: 0,
    })
  })

  it("persists profile and preferences but not the in-session import backup", async () => {
    const name = "trackora-settings-persist"
    const { storage, values } = createMemoryStorage()
    const { clock } = createClock()
    const store = createTrackoraStore(name, storage, clock)

    store.getState().initializeFirstRun()
    store.getState().updateProfile({
      name: "Persisted Person",
      email: "person@example.com",
      headline: "Persisted headline",
    })
    store.getState().updatePreferences({ theme: "light", pageSize: 10 })
    store.getState().importData({
      applications: [],
      interviews: [],
      profile: store.getState().profile,
      preferences: store.getState().preferences,
    })

    const raw = values.get(name)
    expect(raw).toBeTruthy()

    const persisted = JSON.parse(raw!) as Record<string, unknown>
    expect(persisted.version).toBe(STORAGE_VERSION)
    expect(persisted.state).toMatchObject({
      profile: {
        name: "Persisted Person",
        email: "person@example.com",
        headline: "Persisted headline",
      },
      preferences: expect.objectContaining({ theme: "light", pageSize: 10 }),
      initialized: true,
      isDemoData: false,
    })
    expect(persisted.state).not.toHaveProperty("importBackup")

    const rehydrated = createTrackoraStore(name, storage, clock)
    await hydrateTrackoraStore({
      store: rehydrated,
      read: (key) => values.get(key) ?? null,
      canRead: true,
      canWrite: true,
      storageName: name,
    })

    expect(rehydrated.getState().profile.name).toBe("Persisted Person")
    expect(rehydrated.getState().preferences.pageSize).toBe(10)
    expect(rehydrated.getState().applications).toEqual([])
    expect(rehydrated.getState().importBackup).toBeNull()
  })

  it("surfaces the existing storage warning when an import write fails", () => {
    const { storage } = createFailingStorage()
    const { clock } = createClock()
    const store = createTrackoraStore(
      "trackora-settings-import-write-failure",
      storage,
      clock,
    )
    const imported = createDemoData(new Date(2026, 11, 4, 9, 0, 0))

    store.getState().importData({
      applications: imported.applications,
      interviews: imported.interviews,
      profile: imported.profile,
      preferences: imported.preferences,
    })

    expect(store.getState().applications).toHaveLength(
      imported.applications.length,
    )
    expect(store.getState().storageWarning).toBe(STORAGE_WRITE_WARNING)
  })

  it("uses the injected clock for mutation timestamps", () => {
    const { storage } = createMemoryStorage()
    const { clock, advance } = createClock("2026-12-05T09:00:00.000Z")
    const store = createTrackoraStore(
      "trackora-settings-clock",
      storage,
      clock,
    )

    store.getState().clearData()
    expect(store.getState().lastMutationAt).toBe(
      new Date("2026-12-05T09:00:00.000Z").getTime(),
    )

    advance("2026-12-05T10:00:00.000Z")
    store.getState().updateProfile({ name: "Later" })
    expect(store.getState().lastMutationAt).toBe(
      new Date("2026-12-05T10:00:00.000Z").getTime(),
    )
  })
})
