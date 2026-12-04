"use client"

import { SparklesIcon } from "lucide-react"
import { toast } from "sonner"

import { AddApplicationDialog } from "@/components/layout/add-application-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useTrackora } from "@/store/trackora-store"

export function DashboardEmptyState({
  title,
  description,
}: {
  title: string
  description: string
}) {
  const loadDemoData = useTrackora((state) => state.loadDemoData)

  return (
    <Card className="relative overflow-hidden border-0 py-0 ring-1 ring-foreground/10">
      <div
        aria-hidden="true"
        className="surface-grid pointer-events-none absolute inset-0 opacity-50"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[36rem] max-w-full -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />
      <CardContent className="relative items-center gap-0 px-6 py-14 text-center sm:py-20">
        <span className="mb-5 inline-flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
          <SparklesIcon aria-hidden="true" className="size-5" />
        </span>
        <h2 className="max-w-xl text-xl font-semibold tracking-[-0.02em] text-balance">
          {title}
        </h2>
        <p className="mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
          {description}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <AddApplicationDialog />
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              loadDemoData()
              toast.success("Sample workspace restored", {
                description:
                  "Fourteen applications and nine interviews are ready to explore.",
              })
            }}
          >
            Load sample workspace
          </Button>
        </div>
        <p className="mt-6 text-[11px] text-muted-foreground">
          No account needed · Stored only in this browser
        </p>
      </CardContent>
    </Card>
  )
}
