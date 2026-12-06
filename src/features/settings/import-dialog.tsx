"use client"

import { useRef, useState } from "react"
import {
  AlertTriangleIcon,
  DownloadIcon,
  FileUpIcon,
  UploadIcon,
} from "lucide-react"
import { toast } from "sonner"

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
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { formatDateTime } from "@/lib/format"
import {
  downloadJsonExport,
  getImportPreview,
  ImportValidationError,
  parseImportFile,
  type ExportEnvelope,
} from "@/lib/import-export"
import { useTrackora } from "@/store/trackora-store"

export function ImportDialog() {
  const applications = useTrackora((state) => state.applications)
  const interviews = useTrackora((state) => state.interviews)
  const profile = useTrackora((state) => state.profile)
  const preferences = useTrackora((state) => state.preferences)
  const importData = useTrackora((state) => state.importData)
  const restoreImportBackup = useTrackora(
    (state) => state.restoreImportBackup,
  )
  const inputRef = useRef<HTMLInputElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [pending, setPending] = useState<ExportEnvelope | null>(null)
  const [open, setOpen] = useState(false)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState("")

  const currentWorkspace = {
    applications,
    interviews,
    profile,
    preferences,
  }

  const handleFile = async (file: File | undefined) => {
    if (!file) return

    setReading(true)
    setError(null)

    try {
      const envelope = await parseImportFile(file)
      setPending(envelope)
      setOpen(true)
      setAnnouncement(
        `Import ready: ${envelope.applications.length} applications and ${envelope.interviews.length} interviews.`,
      )
    } catch (importError) {
      const message =
        importError instanceof ImportValidationError
          ? importError.message
          : "This file could not be imported. Choose a Trackora JSON export."

      setError(message)
      setAnnouncement(message)
      toast.error("Import not started", { description: message })
    } finally {
      setReading(false)
    }
  }

  const downloadBackup = () => {
    const result = downloadJsonExport(currentWorkspace, new Date())

    if (result.ok) {
      toast.success("Backup downloaded", {
        description: result.filename,
      })
      setAnnouncement(`Backup downloaded: ${result.filename}.`)
    } else {
      toast.error("Download unavailable", {
        description:
          "This browser did not allow the download. Try exporting from the data panel.",
      })
    }
  }

  const confirmImport = () => {
    if (!pending) return

    importData({
      applications: pending.applications,
      interviews: pending.interviews,
      profile: pending.profile,
      preferences: pending.preferences,
    })

    const description = `${pending.applications.length} applications and ${pending.interviews.length} interviews replaced this workspace.`

    toast.success("Workspace replaced", {
      description,
      action: {
        label: "Undo",
        onClick: () => {
          restoreImportBackup()
          toast.success("Previous workspace restored")
        },
      },
    })
    setAnnouncement(`Import complete. ${description}`)
    setPending(null)
    setOpen(false)
  }

  const preview = pending ? getImportPreview(pending) : null

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        aria-label="Choose a Trackora JSON export"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ""
          void handleFile(file)
        }}
      />

      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        size="sm"
        disabled={reading}
        onClick={() => inputRef.current?.click()}
      >
        <UploadIcon aria-hidden="true" />
        {reading ? "Reading file..." : "Import JSON"}
      </Button>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs leading-5 text-destructive"
        >
          <AlertTriangleIcon
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0"
          />
          <span>{error}</span>
        </div>
      ) : null}

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <AlertDialog
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen)
          if (!nextOpen) setPending(null)
        }}
      >
        <AlertDialogContent finalFocus={triggerRef}>
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-primary/10 text-primary">
              <FileUpIcon aria-hidden="true" />
            </AlertDialogMedia>
            <AlertDialogTitle>Replace this workspace?</AlertDialogTitle>
            <AlertDialogDescription>
              Importing replaces every application, interview, profile detail,
              and preference in this browser. Nothing changes until you
              confirm.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {preview ? (
            <div className="space-y-4">
              <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border/70 bg-muted/20 p-3 text-xs">
                <div>
                  <dt className="text-muted-foreground">Applications</dt>
                  <dd className="mt-0.5 text-base font-semibold">
                    {preview.applicationCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Interviews</dt>
                  <dd className="mt-0.5 text-base font-semibold">
                    {preview.interviewCount}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-muted-foreground">Exported</dt>
                  <dd className="mt-0.5 font-medium">
                    {formatDateTime(preview.exportedAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">App version</dt>
                  <dd className="mt-0.5 font-medium">
                    {preview.appVersion}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Schema</dt>
                  <dd className="mt-0.5 font-medium">
                    v{preview.schemaVersion}
                  </dd>
                </div>
                {preview.profileName ? (
                  <div className="col-span-2">
                    <dt className="text-muted-foreground">Profile</dt>
                    <dd className="mt-0.5 font-medium">
                      {preview.profileName}
                    </dd>
                  </div>
                ) : null}
              </dl>

              <div className="rounded-lg border border-warning/25 bg-warning-tint px-3 py-2.5 text-xs leading-5 text-warning-foreground">
                <p className="flex items-start gap-2">
                  <AlertTriangleIcon
                    aria-hidden="true"
                    className="mt-0.5 size-3.5 shrink-0"
                  />
                  <span>
                    Your current workspace will be replaced. A copy is kept in
                    this tab so you can undo the import until you reload.
                  </span>
                </p>
              </div>
            </div>
          ) : null}

          <AlertDialogFooter className="sm:flex-wrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={downloadBackup}
            >
              <DownloadIcon aria-hidden="true" />
              Download current backup first
            </Button>
            <AlertDialogCancel size="sm">Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              size="sm"
              onClick={confirmImport}
            >
              Replace workspace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
