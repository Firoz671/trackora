import type { StateCreator } from "zustand"

import { systemClock, type Clock } from "@/lib/clock"
import {
  DEFAULT_PREFERENCES,
  DEFAULT_PROFILE,
} from "@/lib/constants"
import type { ImportedWorkspace } from "@/lib/import-export"
import { createDemoData } from "@/lib/seed"
import type {
  Application,
  Interview,
  Preferences,
  Profile,
} from "@/types/domain"
import type { TrackoraState } from "@/store/store-types"

export interface ImportBackup {
  applications: Application[]
  interviews: Interview[]
  profile: Profile
  preferences: Preferences
  isDemoData: boolean
}

export interface SettingsSlice {
  profile: Profile
  preferences: Preferences
  initialized: boolean
  isDemoData: boolean
  importBackup: ImportBackup | null
  initializeFirstRun: () => void
  loadDemoData: () => void
  clearData: () => void
  updateProfile: (patch: Partial<Profile>) => void
  updatePreferences: (patch: Partial<Preferences>) => void
  dismissDemoBanner: () => void
  importData: (data: ImportedWorkspace) => void
  restoreImportBackup: () => void
  dismissImportBackup: () => void
}

export function createSettingsSlice(
  clock: Clock = systemClock,
): StateCreator<TrackoraState, [], [], SettingsSlice> {
  return (set, get) => ({
    profile: { ...DEFAULT_PROFILE },
    preferences: { ...DEFAULT_PREFERENCES },
    initialized: false,
    isDemoData: false,
    importBackup: null,

    initializeFirstRun: () => {
      if (get().initialized) return

      const demo = createDemoData(clock())
      set({
        applications: demo.applications,
        interviews: demo.interviews,
        profile: demo.profile,
        preferences: demo.preferences,
        initialized: true,
        isDemoData: true,
        importBackup: null,
        lastMutationAt: clock().getTime(),
      })
    },

    loadDemoData: () => {
      const demo = createDemoData(clock())
      const current = get()

      set({
        applications: demo.applications,
        interviews: demo.interviews,
        profile: { ...demo.profile },
        preferences: {
          ...current.preferences,
          demoBannerDismissed: false,
        },
        initialized: true,
        isDemoData: true,
        importBackup: null,
        lastMutationAt: clock().getTime(),
      })
    },

    clearData: () => {
      set({
        applications: [],
        interviews: [],
        initialized: true,
        isDemoData: false,
        importBackup: null,
        lastMutationAt: clock().getTime(),
      })
    },

    updateProfile: (patch) => {
      set((state) => ({
        profile: {
          ...state.profile,
          ...patch,
        },
        lastMutationAt: clock().getTime(),
      }))
    },

    updatePreferences: (patch) => {
      set((state) => ({
        preferences: {
          ...state.preferences,
          ...patch,
        },
        lastMutationAt: clock().getTime(),
      }))
    },

    dismissDemoBanner: () => {
      set((state) => ({
        preferences: {
          ...state.preferences,
          demoBannerDismissed: true,
        },
        lastMutationAt: clock().getTime(),
      }))
    },

    importData: (data) => {
      const current = get()

      set({
        applications: data.applications,
        interviews: data.interviews,
        profile: data.profile,
        preferences: data.preferences,
        initialized: true,
        isDemoData: false,
        importBackup: {
          applications: current.applications,
          interviews: current.interviews,
          profile: current.profile,
          preferences: current.preferences,
          isDemoData: current.isDemoData,
        },
        lastMutationAt: clock().getTime(),
      })
    },

    restoreImportBackup: () => {
      const backup = get().importBackup
      if (!backup) return

      set({
        applications: backup.applications,
        interviews: backup.interviews,
        profile: backup.profile,
        preferences: backup.preferences,
        initialized: true,
        isDemoData: backup.isDemoData,
        importBackup: null,
        lastMutationAt: clock().getTime(),
      })
    },

    dismissImportBackup: () => {
      set({ importBackup: null })
    },
  })
}
