"use client"

import { create } from "zustand"
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware"

import {
  STORAGE_KEY,
  STORAGE_VERSION,
} from "@/lib/constants"
import {
  backupCorruptState,
  safeGetItem,
  safeStateStorage,
} from "@/lib/storage"
import { createApplicationsSlice } from "@/store/slices/applications-slice"
import { createInterviewsSlice } from "@/store/slices/interviews-slice"
import { createMetaSlice } from "@/store/slices/meta-slice"
import { createSettingsSlice } from "@/store/slices/settings-slice"
import {
  migratePersistedState,
  normalizePersistedState,
  type PersistedTrackoraState,
} from "@/store/migrations"
import type { TrackoraState } from "@/store/store-types"

export function createTrackoraStore(
  storageName: string = STORAGE_KEY,
  storage: StateStorage = safeStateStorage,
) {
  return create<TrackoraState>()(
    persist(
      (...args) => ({
        ...createApplicationsSlice(...args),
        ...createInterviewsSlice(...args),
        ...createMetaSlice(...args),
        ...createSettingsSlice(...args),
      }),
      {
        name: storageName,
        version: STORAGE_VERSION,
        storage: createJSONStorage(() => storage),
        skipHydration: true,
        partialize: (state): PersistedTrackoraState => ({
          applications: state.applications,
          interviews: state.interviews,
          profile: state.profile,
          preferences: state.preferences,
          initialized: state.initialized,
          isDemoData: state.isDemoData,
        }),
        migrate: (persistedState, version) =>
          migratePersistedState(persistedState, version),
        merge: (persistedState, currentState) => ({
          ...currentState,
          ...normalizePersistedState(persistedState),
        }),
        onRehydrateStorage: () => (state, error) => {
          if (!error) return

          const rawValue = safeGetItem(storageName)
          if (rawValue) {
            backupCorruptState(rawValue)
          }

          state?.setStorageError(
            "We couldn't read your saved workspace. A backup was kept and a fresh demo workspace was prepared.",
          )
        },
      },
    ),
  )
}

export const useTrackora = createTrackoraStore()
