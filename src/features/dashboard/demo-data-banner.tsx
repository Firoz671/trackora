"use client"

import { SparklesIcon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { ClearWorkspaceDialog } from "@/components/shared/clear-workspace-dialog"
import { Button } from "@/components/ui/button"
import { useTrackora } from "@/store/trackora-store"

export function DemoDataBanner() {
  const isDemoData = useTrackora((state) => state.isDemoData)
  const dismissed = useTrackora(
    (state) => state.preferences.demoBannerDismissed,
  )
  const dismissDemoBanner = useTrackora((state) => state.dismissDemoBanner)
  const clearData = useTrackora((state) => state.clearData)

  if (!isDemoData || dismissed) return null

  return (
    <section
      aria-label="Sample workspace notice"
      className="relative overflow-hidden rounded-xl border border-primary/15 bg-[linear-gradient(105deg,color-mix(in_oklab,var(--primary)_9%,var(--card))_0%,var(--card)_58%)] px-4 py-3.5 shadow-xs sm:px-5"
    >
      <div
        aria-hidden="true"
        className="surface-grid pointer-events-none absolute inset-0 opacity-40"
      />
      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center">
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/10">
          <SparklesIcon aria-hidden="true" className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">You are exploring a sample workspace</p>
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
            Fourteen fictional applications and nine interviews are here so you
            can feel how Trackora works. Nothing leaves this browser.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-auto">
          <ClearWorkspaceDialog
            triggerLabel="Start fresh"
            triggerVariant="outline"
            triggerSize="sm"
            triggerClassName="h-7 border-primary/20 bg-card/70 text-xs shadow-none hover:bg-card"
            onConfirm={() => {
              clearData()
              toast.success("Workspace cleared", {
                description:
                  "Sample data has been removed and will not be restored.",
              })
            }}
          />
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Dismiss sample workspace notice"
            className="text-muted-foreground hover:bg-primary/10 hover:text-foreground"
            onClick={dismissDemoBanner}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  )
}
