"use client"

import { useTrackora } from "@/store/trackora-store"

export function useHydrated(): boolean {
  return useTrackora((state) => state.hasHydrated)
}
