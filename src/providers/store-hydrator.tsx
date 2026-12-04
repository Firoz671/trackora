"use client"

import { useEffect, useRef } from "react"

import { isLocalStorageAvailable } from "@/lib/storage"
import { useTrackora } from "@/store/trackora-store"

/**
 * Rehydration happens after mount so the server HTML and the first client
 * render agree. The store's initialization flag prevents re-seeding after a
 * user deliberately clears the workspace.
 */
export function StoreHydrator() {
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    const hydrate = async () => {
      const state = useTrackora.getState()

      if (!isLocalStorageAvailable()) {
        state.setStorageError(
          "Browser storage is unavailable. Trackora will still work in this tab, but changes will not survive a reload.",
        )
        state.initializeFirstRun()
        state.setHasHydrated(true)
        return
      }

      try {
        await useTrackora.persist.rehydrate()
      } catch {
        useTrackora
          .getState()
          .setStorageError(
            "We couldn't restore your saved workspace. A backup was kept and a fresh demo workspace was prepared.",
          )
      }

      const hydratedState = useTrackora.getState()
      if (!hydratedState.initialized) {
        hydratedState.initializeFirstRun()
      }
      useTrackora.getState().setHasHydrated(true)
    }

    void hydrate()
  }, [])

  return null
}
