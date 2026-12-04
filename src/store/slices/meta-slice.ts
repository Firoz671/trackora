import type { StateCreator } from "zustand"

import type { TrackoraState } from "@/store/store-types"

export interface MetaSlice {
  hasHydrated: boolean
  storageError: string | null
  storageWarning: string | null
  lastMutationAt: number | null
  setHasHydrated: (value: boolean) => void
  setStorageError: (message: string | null) => void
  setStorageWarning: (message: string | null) => void
}

export function createMetaSlice(
  setTransient?: (partial: Partial<TrackoraState>) => void,
): StateCreator<TrackoraState, [], [], MetaSlice> {
  return (set) => {
    const update = setTransient ?? set

    return {
      hasHydrated: false,
      storageError: null,
      storageWarning: null,
      lastMutationAt: null,
      setHasHydrated: (value) => {
        update({ hasHydrated: value })
      },
      setStorageError: (message) => {
        update({ storageError: message })
      },
      setStorageWarning: (message) => {
        update({ storageWarning: message })
      },
    }
  }
}
