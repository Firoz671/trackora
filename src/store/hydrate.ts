import { STORAGE_KEY } from "@/lib/constants"
import {
  STORAGE_READ_ONLY_WARNING,
  STORAGE_UNAVAILABLE_WARNING,
  type LocalStorageAccess,
} from "@/lib/storage"
import type { TrackoraState } from "@/store/store-types"

const RECOVERY_FALLBACK =
  "We couldn't restore your saved workspace. A backup was kept so you can recover it."

export interface HydratableStore {
  getState: () => TrackoraState
  persist: {
    rehydrate: () => Promise<void> | void
  }
}

export interface HydrateTrackoraOptions extends LocalStorageAccess {
  store: HydratableStore
  read: (key: string) => string | null
  storageName?: string
}

export async function hydrateTrackoraStore({
  store,
  read,
  canRead,
  canWrite,
  storageName = STORAGE_KEY,
}: HydrateTrackoraOptions): Promise<void> {
  if (!canRead) {
    store.getState().initializeFirstRun()
    store.getState().setStorageWarning(STORAGE_UNAVAILABLE_WARNING)
    store.getState().setHasHydrated(true)
    return
  }

  const hasPersistedState = read(storageName) !== null

  try {
    await store.persist.rehydrate()
  } catch {
    if (!store.getState().storageError) {
      store.getState().setStorageError(RECOVERY_FALLBACK)
    }
  }

  const hydratedState = store.getState()
  if (!hasPersistedState && !hydratedState.initialized) {
    hydratedState.initializeFirstRun()
  }

  // A failed seed write may have replaced this warning; the read-only state is
  // still the more accurate explanation for why changes will not persist.
  if (!canWrite) {
    store.getState().setStorageWarning(STORAGE_READ_ONLY_WARNING)
  }

  store.getState().setHasHydrated(true)
}
