import type { StateCreator } from "zustand"

import type { TrackoraState } from "@/store/store-types"

export interface MetaSlice {
  hasHydrated: boolean
  storageError: string | null
  lastMutationAt: number | null
  setHasHydrated: (value: boolean) => void
  setStorageError: (message: string | null) => void
}

export const createMetaSlice: StateCreator<
  TrackoraState,
  [],
  [],
  MetaSlice
> = (set) => ({
  hasHydrated: false,
  storageError: null,
  lastMutationAt: null,
  setHasHydrated: (value) => {
    set({ hasHydrated: value })
  },
  setStorageError: (message) => {
    set({ storageError: message })
  },
})
