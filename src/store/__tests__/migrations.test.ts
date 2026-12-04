import { describe, expect, it } from "vitest"

import { DEFAULT_PREFERENCES, DEFAULT_PROFILE, STORAGE_VERSION } from "@/lib/constants"
import { createDemoData } from "@/lib/seed"
import {
  migratePersistedState,
  normalizePersistedState,
} from "@/store/migrations"

const NOW = new Date(2026, 11, 2, 9, 0, 0)
const demo = createDemoData(NOW)
const persisted = {
  applications: demo.applications,
  interviews: demo.interviews,
  profile: demo.profile,
  preferences: demo.preferences,
  initialized: demo.initialized,
  isDemoData: demo.isDemoData,
}

describe("persisted state normalization", () => {
  it("accepts a complete saved workspace", () => {
    const normalized = normalizePersistedState(persisted)

    expect(normalized.applications).toHaveLength(14)
    expect(normalized.interviews).toHaveLength(9)
    expect(normalized.profile).toEqual(demo.profile)
    expect(normalized.isDemoData).toBe(true)
  })

  it("fills missing profile and preference fields with defaults", () => {
    const normalized = normalizePersistedState({
      applications: [],
      interviews: [],
    })

    expect(normalized.profile).toEqual(DEFAULT_PROFILE)
    expect(normalized.preferences).toEqual(DEFAULT_PREFERENCES)
    expect(normalized.initialized).toBe(true)
    expect(normalized.isDemoData).toBe(false)
  })

  it("rejects duplicate application identifiers", () => {
    expect(() =>
      normalizePersistedState({
        ...persisted,
        applications: [demo.applications[0], demo.applications[0]],
      }),
    ).toThrow(/Application IDs must be unique/)
  })

  it("rejects interviews that reference missing applications", () => {
    expect(() =>
      normalizePersistedState({
        ...persisted,
        applications: [],
      }),
    ).toThrow(/Interview must reference an existing application/)
  })

  it("refuses storage written by a newer version", () => {
    expect(() =>
      migratePersistedState(persisted, STORAGE_VERSION + 1),
    ).toThrow(/newer version/)
  })

  it("normalizes state from an earlier unversioned schema", () => {
    expect(migratePersistedState(persisted, 0).applications).toHaveLength(14)
  })
})
