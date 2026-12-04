import type { StateCreator } from "zustand"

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

export const createSettingsSlice: StateCreator<
  TrackoraState,
  [],
  [],
  SettingsSlice
> = (set, get) => ({
  profile: { ...DEFAULT_PROFILE },
  preferences: { ...DEFAULT_PREFERENCES },
  initialized: false,
  isDemoData: false,

  initializeFirstRun: () => {
    if (get().initialized) return

    const demo = createDemoData(new Date())
    set({
      applications: demo.applications,
      interviews: demo.interviews,
      profile: demo.profile,
      preferences: demo.preferences,
      initialized: true,
      isDemoData: true,
      lastMutationAt: Date.now(),
    })
  },

  loadDemoData: () => {
    const demo = createDemoData(new Date())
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
      lastMutationAt: Date.now(),
    })
  },

  clearData: () => {
    set({
      applications: [],
      interviews: [],
      profile: { ...DEFAULT_PROFILE },
      initialized: true,
      isDemoData: false,
      lastMutationAt: Date.now(),
    })
  },

  updateProfile: (patch) => {
    set((state) => ({
      profile: {
        ...state.profile,
        ...patch,
      },
      lastMutationAt: Date.now(),
    }))
  },

  updatePreferences: (patch) => {
    set((state) => ({
      preferences: {
        ...state.preferences,
        ...patch,
      },
      lastMutationAt: Date.now(),
    }))
  },

  dismissDemoBanner: () => {
    set((state) => ({
      preferences: {
        ...state.preferences,
        demoBannerDismissed: true,
      },
      lastMutationAt: Date.now(),
    }))
  },
})
