"use client"

import { useEffect, useRef } from "react"

import { getLocalStorageAccess, safeGetItem } from "@/lib/storage"
import { hydrateTrackoraStore } from "@/store/hydrate"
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

    void hydrateTrackoraStore({
      store: useTrackora,
      read: safeGetItem,
      ...getLocalStorageAccess(),
    })
  }, [])

  return null
}
