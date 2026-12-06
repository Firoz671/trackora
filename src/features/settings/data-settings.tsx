"use client"

import { useMemo, useState } from "react"
import {
  AlertTriangleIcon,
  DatabaseIcon,
  DownloadIcon,
  HardDriveIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  Undo2Icon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { ClearWorkspaceDialog } from "@/components/shared/clear-workspace-dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ImportDialog } from "@/features/settings/import-dialog"
import { formatBytes, formatDateTime, pluralize } from "@/lib/format"
import {
  downloadCsvExport,
  downloadJsonExport,
} from "@/lib/import-export"
import {
  getLocalStorageAccess,
  getStorageSize,
  getStorageStatus,
  type StorageStatus,
} from "@/lib/storage"
import { useTrackora } from "@/store/trackora-store"

const STORAGE_STATUS_META: Record<
  StorageStatus,
  { label: string; description: string }
> = {
  available: {
    label: "Available",
    description: "Changes save to this browser automatically.",
  },
  "read-only": {
    label: "Read-only",
    description:
      "Changes are kept for this tab but may not survive a reload. Export a backup to keep them.",
  },
  unavailable: {
    label: "Unavailable",
    description:
      "This browser is blocking local storage. Changes stay in this tab only. Export a backup to keep them.",
  },
}

export function DataSettings() {
  const applications = useTrackora((state) => state.applications)
  const interviews = useTrackora((state) => state.interviews)
  const profile = useTrackora((state) => state.profile)
  const preferences = useTrackora((state) => state.preferences)
  const isDemoData = useTrackora((state) => state.isDemoData)
  const lastMutationAt = useTrackora((state) => state.lastMutationAt)
  const importBackup = useTrackora((state) => state.importBackup)
  const loadDemoData = useTrackora((state) => state.loadDemoData)
  const clearData = useTrackora((state) => state.clearData)
  const restoreImportBackup = useTrackora(
    (state) => state.restoreImportBackup,
  )
  const dismissImportBackup = useTrackora(
    (state) => state.dismissImportBackup,
  )
  const [announcement, setAnnouncement] = useState("")

  const storageAccess = useMemo(() => getLocalStorageAccess(), [])
  const storageStatus = getStorageStatus(storageAccess)
  const storageMeta = STORAGE_STATUS_META[storageStatus]
  const storageSize = getStorageSize()
  const lastChange = lastMutationAt
    ? formatDateTime(new Date(lastMutationAt).toISOString())
    : "Not recorded after reload"

  const announce = (message: string) => {
    setAnnouncement(message)
  }

  const exportJson = () => {
    const result = downloadJsonExport(
      { applications, interviews, profile, preferences },
      new Date(),
    )

    if (result.ok) {
      announce(`JSON backup downloaded: ${result.filename}.`)
      toast.success("JSON backup downloaded", {
        description: result.filename,
      })
    } else {
      announce("JSON download unavailable in this browser.")
      toast.error("Download unavailable", {
        description: "This browser did not allow the download.",
      })
    }
  }

  const exportCsv = (kind: "applications" | "interviews") => {
    const result = downloadCsvExport(
      kind,
      applications,
      interviews,
      new Date(),
    )

    if (result.ok) {
      announce(`CSV downloaded: ${result.filename}.`)
      toast.success("CSV downloaded", { description: result.filename })
    } else {
      announce("CSV download unavailable in this browser.")
      toast.error("Download unavailable", {
        description: "This browser did not allow the download.",
      })
    }
  }

  const hasWorkspaceData =
    applications.length > 0 || interviews.length > 0

  return (
    <div className="space-y-5">
      <dl className="grid gap-4 border-y border-border/70 py-4 sm:grid-cols-2">
        <div>
          <dt className="text-[11px] text-muted-foreground">
            Workspace source
          </dt>
          <dd className="mt-1.5">
            <Badge variant={isDemoData ? "secondary" : "outline"}>
              {isDemoData
                ? "Sample workspace"
                : hasWorkspaceData
                  ? "Your workspace"
                  : "Empty workspace"}
            </Badge>
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">
            Storage status
          </dt>
          <dd className="mt-1.5">
            <Badge
              variant={
                storageStatus === "available" ? "secondary" : "destructive"
              }
            >
              <HardDriveIcon aria-hidden="true" />
              {storageMeta.label}
            </Badge>
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">
            Stored locally
          </dt>
          <dd className="mt-1.5 flex items-center gap-1.5 text-sm font-medium">
            <DatabaseIcon
              aria-hidden="true"
              className="size-3.5 text-muted-foreground"
            />
            {formatBytes(storageSize)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">
            Last change
          </dt>
          <dd className="mt-1.5 text-sm font-medium">{lastChange}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">
            Applications
          </dt>
          <dd className="mt-1.5 text-sm font-medium">
            {pluralize(applications.length, "application")}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-muted-foreground">Interviews</dt>
          <dd className="mt-1.5 text-sm font-medium">
            {pluralize(interviews.length, "interview")}
          </dd>
        </div>
      </dl>

      <p
        className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] leading-5 ${
          storageStatus === "available"
            ? "border-border/70 bg-muted/20 text-muted-foreground"
            : "border-warning/25 bg-warning-tint text-warning-foreground"
        }`}
      >
        {storageStatus === "available" ? (
          <ShieldCheckIcon
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
          />
        ) : (
          <AlertTriangleIcon
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0"
          />
        )}
        <span>{storageMeta.description}</span>
      </p>

      {importBackup ? (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-lg border border-border/70 bg-muted/20 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-[11px] leading-5 text-muted-foreground">
            The workspace from before your last import is kept in this tab
            ({pluralize(importBackup.applications.length, "application")},{" "}
            {pluralize(importBackup.interviews.length, "interview")}).
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => {
                restoreImportBackup()
                announce("Previous workspace restored.")
                toast.success("Previous workspace restored")
              }}
            >
              <Undo2Icon aria-hidden="true" />
              Undo import
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Dismiss import backup"
              onClick={() => dismissImportBackup()}
            >
              <XIcon aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        <div>
          <h3 className="text-xs font-semibold">Export</h3>
          <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
            Downloads work even when browser storage is blocked. JSON is a
            complete, versioned backup. CSV files are separate for applications
            and interviews.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={exportJson}>
            <DownloadIcon aria-hidden="true" />
            Export JSON
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => exportCsv("applications")}
          >
            <DownloadIcon aria-hidden="true" />
            Applications CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => exportCsv("interviews")}
          >
            <DownloadIcon aria-hidden="true" />
            Interviews CSV
          </Button>
        </div>
      </div>

      <div className="space-y-3 border-t border-border/70 pt-4">
        <div>
          <h3 className="text-xs font-semibold">Import and restore</h3>
          <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
            Import replaces this workspace after validation and confirmation.
            Restoring sample data replaces applications and interviews with the
            demo set.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ImportDialog />

          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button variant="outline" size="sm">
                  <RotateCcwIcon aria-hidden="true" />
                  Restore sample data
                </Button>
              }
            />
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogMedia className="bg-primary/10 text-primary">
                  <RotateCcwIcon aria-hidden="true" />
                </AlertDialogMedia>
                <AlertDialogTitle>
                  Replace with sample data?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  This replaces every application and interview in this browser
                  with the demo workspace. Your theme choice is kept. Export a
                  backup first if you need the current records.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep my workspace</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    loadDemoData()
                    announce("Sample workspace restored.")
                    toast.success("Sample workspace restored", {
                      description:
                        "Fourteen applications and nine interviews are ready to explore.",
                    })
                  }}
                >
                  Restore sample data
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {hasWorkspaceData ? (
            <ClearWorkspaceDialog
              triggerLabel="Clear workspace"
              triggerVariant="destructive"
              triggerSize="sm"
              actionLabel="Clear everything"
              onConfirm={() => {
                clearData()
                announce("Workspace cleared.")
                toast.success("Workspace cleared", {
                  description:
                    "Applications and interviews were removed. Your profile and theme were kept.",
                })
              }}
            />
          ) : null}
        </div>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  )
}
