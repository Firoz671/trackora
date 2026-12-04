"use client"

import { AlertTriangleIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useTrackora } from "@/store/trackora-store"

export function StorageNotice() {
  const storageError = useTrackora((state) => state.storageError)
  const setStorageError = useTrackora((state) => state.setStorageError)

  if (!storageError) return null

  return (
    <div
      role="alert"
      className="mb-6 flex items-start gap-3 rounded-xl border border-warning/25 bg-warning-tint px-4 py-3 text-warning-foreground"
    >
      <AlertTriangleIcon
        aria-hidden="true"
        className="mt-0.5 size-4 shrink-0"
      />
      <p className="flex-1 text-xs leading-5">{storageError}</p>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Dismiss storage notice"
        className="-mt-1 -mr-1 shrink-0 text-warning-foreground hover:bg-warning/10"
        onClick={() => setStorageError(null)}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  )
}
