"use client"

import Link from "next/link"
import {
  ArrowLeftIcon,
  CircleCheckBigIcon,
  Columns3Icon,
  GripVerticalIcon,
  LayersIcon,
  XCircleIcon,
} from "lucide-react"

import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/page-skeleton"
import { PhaseBadge, RoadmapCard } from "@/components/shared/phase-badge"
import { StatusBadge } from "@/components/shared/status-badge"
import { SummaryStrip } from "@/components/shared/summary-strip"
import { Card } from "@/components/ui/card"
import { useHydrated } from "@/hooks/use-hydrated"
import { STATUS_META } from "@/lib/constants"
import { getPipelineCounts } from "@/lib/dashboard"
import { pluralize } from "@/lib/format"
import { selectOfferCount } from "@/store/selectors"
import { useTrackora } from "@/store/trackora-store"

export function PipelineView() {
  const hydrated = useHydrated()
  const applications = useTrackora((state) => state.applications)
  const offers = useTrackora((state) => selectOfferCount(state))
  const counts = getPipelineCounts(applications)
  const activeCount = counts
    .filter((entry) =>
      ["applied", "screening", "interview", "technical-test"].includes(
        entry.status,
      ),
    )
    .reduce((total, entry) => total + entry.count, 0)
  const rejected = counts.find((entry) => entry.status === "rejected")?.count ?? 0

  if (!hydrated) {
    return <PageSkeleton cards={3} blocks={1} />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pipeline"
        title="A calmer way to move work forward."
        description="A read-only look at how your sample roles are distributed. Drag-and-drop, stage transitions, and board ordering arrive in Phase III."
        actions={<PhaseBadge phase="III" />}
      />

      <SummaryStrip
        items={[
          {
            label: "Tracked roles",
            value: applications.length,
            hint: "Across all stages",
            icon: Columns3Icon,
          },
          {
            label: "Active",
            value: activeCount,
            hint: "Still in play",
            icon: LayersIcon,
          },
          {
            label: "Offers",
            value: offers,
            hint: "Reached offer stage",
            icon: CircleCheckBigIcon,
          },
          {
            label: "Closed",
            value: rejected,
            hint: "Rejected or withdrawn",
            icon: XCircleIcon,
          },
        ]}
      />

      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-6">
        {counts.map((entry) => {
          const meta = STATUS_META[entry.status]
          const columnApplications = applications
            .filter((application) => application.status === entry.status)
            .sort((a, b) => a.boardOrder - b.boardOrder)
          const visibleApplications = columnApplications.slice(0, 2)
          const remaining = columnApplications.length - visibleApplications.length

          return (
            <div
              key={entry.status}
              data-status={entry.status}
              className="flex min-h-[16rem] flex-col rounded-xl border border-border bg-card shadow-xs"
            >
              <div
                className="h-1 rounded-t-xl bg-[var(--status-accent)]"
                aria-hidden="true"
              />
              <div className="flex items-center justify-between gap-2 border-b border-border/70 px-3 py-2.5">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-1.5 shrink-0 rounded-full bg-[var(--status-accent)]"
                  />
                  <span className="truncate text-[11px] font-semibold">
                    {meta.shortLabel}
                  </span>
                </span>
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                  {entry.count}
                </span>
              </div>

              <div className="flex flex-1 flex-col gap-1.5 p-2">
                {visibleApplications.map((application) => (
                  <div
                    key={application.id}
                    className="rounded-lg border border-border/80 bg-background/70 p-2.5"
                  >
                    <p className="truncate text-[11px] font-semibold">
                      {application.company}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[10px] leading-4 text-muted-foreground">
                      {application.role}
                    </p>
                    <div className="mt-1.5">
                      <StatusBadge
                        status={application.status}
                        withDot={false}
                        className="h-4 px-1.5 text-[9px] font-medium"
                      />
                    </div>
                  </div>
                ))}

                {visibleApplications.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border/80 px-2 py-6 text-center">
                    <p className="text-[10px] leading-4 text-muted-foreground">
                      No roles in this stage
                    </p>
                  </div>
                ) : null}

                {remaining > 0 ? (
                  <p className="px-1 pt-1 text-[10px] text-muted-foreground">
                    +{remaining} more
                  </p>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="gap-0 p-5 lg:col-span-8">
          <div className="flex items-start gap-3">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <GripVerticalIcon aria-hidden="true" className="size-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-[-0.01em]">
                This board is a preview
              </h2>
              <p className="mt-1 max-w-xl text-xs leading-5 text-muted-foreground">
                Stage transitions, drag-and-drop, keyboard controls, and per-column
                ordering are intentionally deferred. The Phase II data model already
                stores status and board order, so the board can become interactive
                without reshaping your workspace.
              </p>
              <Link
                href="/"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80"
              >
                <ArrowLeftIcon aria-hidden="true" className="size-3.5" />
                Back to dashboard
              </Link>
            </div>
          </div>
        </Card>

        <RoadmapCard
          className="lg:col-span-4"
          icon={<Columns3Icon aria-hidden="true" className="size-4" />}
          title="Moving roles, beautifully"
          description={`Phase III will make ${pluralize(applications.length, "role")} fully interactive.`}
          items={[
            {
              title: "Drag and drop",
              description: "Move a role between stages with pointer or keyboard.",
            },
            {
              title: "Meaningful transitions",
              description: "Status history updates automatically as roles move.",
            },
            {
              title: "Custom order",
              description: "Keep the most important conversations at the top.",
            },
          ]}
        />
      </div>
    </div>
  )
}
