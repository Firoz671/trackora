"use client"

import { create } from "zustand"
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware"

import { STORAGE_KEY, STORAGE_VERSION } from "@/lib/constants"
import { systemClock, type Clock } from "@/lib/clock"
import {
  backupCorruptState,
  createSafeStateStorage,
  STORAGE_WRITE_WARNING,
} from "@/lib/storage"
import { createApplicationsSlice } from "@/store/slices/applications-slice"
import { createInterviewsSlice } from "@/store/slices/interviews-slice"
import { createMetaSlice } from "@/store/slices/meta-slice"
import { createSettingsSlice } from "@/store/slices/settings-slice"
import {
  InvalidPersistedStateError,
  migratePersistedState,
  normalizePersistedState,
  UnsupportedStorageVersionError,
  type PersistedTrackoraState,
} from "@/store/migrations"
import type { TrackoraState } from "@/store/store-types"

function readPersistedValue(
  storage: StateStorage,
  name: string,
): string | null {
  try {
    const value = storage.getItem(name)
    return typeof value === "string" ? value : null
  } catch {
    return null
  }
}

function createReportingStorage(
  storage: StateStorage,
  onWriteResult: (success: boolean) => void,
  canWrite: () => boolean = () => true,
): StateStorage {
  return {
    getItem: (name) => storage.getItem(name),
    setItem: (name, value) => {
      if (!canWrite()) return

      try {
        const result = storage.setItem(name, value) as unknown

        if (result instanceof Promise) {
          return result.then(
            () => onWriteResult(true),
            () => onWriteResult(false),
          )
        }

        onWriteResult(true)
        return undefined
      } catch {
        onWriteResult(false)
        return undefined
      }
    },
    removeItem: (name) => storage.removeItem(name),
  }
}

function getRecoveryMessage(error: unknown, backedUp: boolean): string {
  const recovery = backedUp
    ? "A backup was kept so you can recover it."
    : "We could not write a backup; copy the stored value before clearing browser data."

  if (error instanceof UnsupportedStorageVersionError) {
    return `This workspace was saved by a newer version of Trackora. ${recovery}`
  }

  if (error instanceof SyntaxError) {
    return `We couldn't read your saved workspace because the stored data is not valid JSON. ${recovery}`
  }

  if (error instanceof InvalidPersistedStateError) {
    return `We couldn't restore your saved workspace because its data did not match the expected shape. ${recovery}`
  }

  return `We couldn't restore your saved workspace. ${recovery}`
}

export function createTrackoraStore(
  storageName: string = STORAGE_KEY,
  storage?: StateStorage,
  clock: Clock = systemClock,
) {
  const storeRef: { current: { getState: () => TrackoraState } | null } = {
    current: null,
  }
  let suppressNextWrite = false

  const reportWrite = (success: boolean) => {
    const state = storeRef.current?.getState()
    if (!state) return

    if (success) {
      if (state.storageWarning !== null) {
        state.setStorageWarning(null)
      }
      return
    }

    if (state.storageWarning === STORAGE_WRITE_WARNING) return
    state.setStorageWarning(STORAGE_WRITE_WARNING)
  }

  const baseStorage =
    storage ??
    createSafeStateStorage(reportWrite, () => !suppressNextWrite)
  const persistStorage = storage
    ? createReportingStorage(
        storage,
        reportWrite,
        () => !suppressNextWrite,
      )
    : baseStorage

  const useStore = create<TrackoraState>()(
    persist(
      (...args) => {
        const [set] = args
        const setTransient = (partial: Partial<TrackoraState>) => {
          suppressNextWrite = true

          try {
            set(partial)
          } finally {
            suppressNextWrite = false
          }
        }

        return {
          ...createApplicationsSlice(clock)(...args),
          ...createInterviewsSlice(clock)(...args),
          ...createMetaSlice(setTransient)(...args),
          ...createSettingsSlice(clock)(...args),
        }
      },
      {
        name: storageName,
        version: STORAGE_VERSION,
        storage: createJSONStorage(() => persistStorage),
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
        merge: (persistedState, currentState) => {
          if (persistedState === undefined || persistedState === null) {
            return currentState
          }

          return {
            ...currentState,
            ...normalizePersistedState(persistedState),
          }
        },
        onRehydrateStorage: () => (_state, error) => {
          if (!error) return

          const rawValue = readPersistedValue(baseStorage, storageName)
          const backedUp = rawValue
            ? backupCorruptState(
                rawValue,
                baseStorage,
                `${storageName}.backup`,
              )
            : false

          storeRef.current?.getState().setStorageError(
            getRecoveryMessage(error, backedUp),
          )
        },
      },
    ),
  )

  storeRef.current = useStore

  return useStore
}

export const useTrackora = createTrackoraStore()
