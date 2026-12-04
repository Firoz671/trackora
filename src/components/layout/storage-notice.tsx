"use client"

import { AlertTriangleIcon, DownloadIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { STORAGE_BACKUP_KEY } from "@/lib/constants"
import { safeGetItem } from "@/lib/storage"
import { useTrackora } from "@/store/trackora-store"

function downloadBackup(rawValue: string) {
  if (typeof URL.createObjectURL !== "function") return

  const blob = new Blob([rawValue], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")

  link.href = url
  link.download = `trackora-backup-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function StorageNotice() {
  const storageError = useTrackora((state) => state.storageError)
  const storageWarning = useTrackora((state) => state.storageWarning)
  const setStorageError = useTrackora((state) => state.setStorageError)
  const backup = storageError ? safeGetItem(STORAGE_BACKUP_KEY) : null

  if (!storageError && !storageWarning) return null

  return (
    <div className="mb-6 space-y-2">
      {storageWarning ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-warning/25 bg-warning-tint px-4 py-3 text-warning-foreground"
        >
          <AlertTriangleIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />
          <p className="flex-1 text-xs leading-5">{storageWarning}</p>
        </div>
      ) : null}

      {storageError ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-destructive sm:flex-row sm:items-start"
        >
          <div className="flex flex-1 items-start gap-3">
            <AlertTriangleIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <p className="flex-1 text-xs leading-5">{storageError}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-1.5 pl-7 sm:pl-0">
            {backup ? (
              <Button
                variant="outline"
                size="xs"
                onClick={() => downloadBackup(backup)}
              >
                <DownloadIcon aria-hidden="true" />
                Download backup
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Dismiss recovery notice"
              className="-mr-1 shrink-0 text-destructive hover:bg-destructive/10"
              onClick={() => setStorageError(null)}
            >
              <XIcon aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
