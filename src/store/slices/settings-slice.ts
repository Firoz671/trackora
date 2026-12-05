import type { StateCreator } from "zustand"

import { systemClock, type Clock } from "@/lib/clock"
import {
  DEFAULT_PREFERENCES,
  DEFAULT_PROFILE,
} from "@/lib/constants"
import { createDemoData } from "@/lib/seed"
import type {
  Preferences,
  Profile,
} from "@/types/domain"
import type { TrackoraState } from "@/store/store-types"

export interface SettingsSlice {
  profile: Profile
  preferences: Preferences
  initialized: boolean
  isDemoData: boolean
  initializeFirstRun: () => void
  loadDemoData: () => void
  clearData: () => void
  updateProfile: (patch: Partial<Profile>) => void
  updatePreferences: (patch: Partial<Preferences>) => void
  dismissDemoBanner: () => void
}

export function createSettingsSlice(
  clock: Clock = systemClock,
): StateCreator<TrackoraState, [], [], SettingsSlice> {
  return (set, get) => ({
    profile: { ...DEFAULT_PROFILE },
    preferences: { ...DEFAULT_PREFERENCES },
    initialized: false,
    isDemoData: false,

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
        lastMutationAt: clock().getTime(),
      })
    },

    clearData: () => {
      set({
        applications: [],
        interviews: [],
        initialized: true,
        isDemoData: false,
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
  })
}
