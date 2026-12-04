"use client"

import { useMemo } from "react"
import {
  ArrowRightIcon,
  BriefcaseBusinessIcon,
  CircleCheckBigIcon,
  LayersIcon,
  ListFilterIcon,
  PencilLineIcon,
  SparklesIcon,
} from "lucide-react"

import { AddApplicationDialog } from "@/components/layout/add-application-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/page-skeleton"
import { PhaseBadge, RoadmapCard } from "@/components/shared/phase-badge"
import { StatusBadge } from "@/components/shared/status-badge"
import { SummaryStrip } from "@/components/shared/summary-strip"
import { Card } from "@/components/ui/card"
import { useHydrated } from "@/hooks/use-hydrated"
import { useNow } from "@/hooks/use-now"
import { getDashboardMetrics, getRecentApplications } from "@/lib/dashboard"
import {
  formatShortDate,
  formatWorkMode,
  getCompanyMonogram,
} from "@/lib/format"
import { useTrackora } from "@/store/trackora-store"

export function ApplicationsView() {
  const hydrated = useHydrated()
  const now = useNow()
  const applications = useTrackora((state) => state.applications)
  const interviews = useTrackora((state) => state.interviews)

  const preview = useMemo(() => {
    if (!now) return null
    return {
      metrics: getDashboardMetrics(applications, interviews, now),
      recent: getRecentApplications(applications, 5),
    }
  }, [applications, interviews, now])

  if (!hydrated || !now || !preview) {
    return <PageSkeleton cards={4} blocks={1} />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Applications"
        title="Every role, in one clear view."
        description="The complete applications workspace is next. For now, your sample roles are a read-only preview of what is already tracked."
        actions={
          <>
            <PhaseBadge phase="III" />
            <AddApplicationDialog />
          </>
        }
      />

      <SummaryStrip
        items={[
          {
            label: "Applications",
            value: preview.metrics.totalApplications,
            hint: "Tracked in this workspace",
            icon: BriefcaseBusinessIcon,
          },
          {
            label: "Active",
            value: preview.metrics.activeApplications,
            hint: "Moving forward",
            icon: LayersIcon,
          },
          {
            label: "Offers",
            value: preview.metrics.offers,
            hint: "Reached offer stage",
            icon: CircleCheckBigIcon,
          },
          {
            label: "Interviews",
            value: interviews.length,
            hint: "Conversations recorded",
            icon: SparklesIcon,
          },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="gap-0 py-0 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold tracking-[-0.01em]">
                Read-only preview
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {applications.length === 0
                  ? "No applications are in this workspace yet."
                  : `Showing ${preview.recent.length} of ${applications.length} tracked roles.`}
              </p>
            </div>
            <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-medium text-muted-foreground">
              Full list in Phase III
            </span>
          </div>

          {applications.length === 0 ? (
            <div className="border-t border-border/70 p-5">
              <EmptyState
                compact
                icon={BriefcaseBusinessIcon}
                title="No applications yet"
                description="Load the sample workspace or wait for Phase III to add your first real role."
                action={<AddApplicationDialog />}
              />
            </div>
          ) : (
            <ul className="divide-y divide-border/70 border-t border-border/70">
              {preview.recent.map((application) => (
                <li
                  key={application.id}
                  className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/35"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-[11px] font-semibold tracking-wide text-primary ring-1 ring-primary/10"
                  >
                    {getCompanyMonogram(application.company)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {application.role}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {application.company} · {formatWorkMode(application.workMode)}
                    </p>
                  </div>
                  <div className="hidden shrink-0 text-right text-[11px] text-muted-foreground sm:block">
                    <p>Applied</p>
                    <p className="mt-0.5 font-medium text-foreground/80">
                      {formatShortDate(application.appliedAt, now)}
                    </p>
                  </div>
                  <StatusBadge status={application.status} />
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-border/70 px-5 py-3">
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <ArrowRightIcon aria-hidden="true" className="size-3.5 text-primary" />
              Search, filters, sorting, editing, and pagination arrive with the
              full workspace.
            </p>
          </div>
        </Card>

        <RoadmapCard
          className="lg:col-span-4"
          icon={<PencilLineIcon aria-hidden="true" className="size-4" />}
          title="The full workspace is next"
          description="Phase III turns this preview into a complete applications workspace."
          items={[
            {
              title: "Create and edit roles",
              description:
                "A focused form for company details, salary, source, and notes.",
            },
            {
              title: "Find anything quickly",
              description:
                "Search, status filters, sorting, and thoughtful empty states.",
            },
            {
              title: "Every detail in place",
              description:
                "Individual application views with interview history and notes.",
            },
          ]}
          footer={
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <ListFilterIcon aria-hidden="true" className="size-3.5 text-primary" />
              Built on the Phase II store, so your data is ready.
            </p>
          }
        />
      </div>
    </div>
  )
}
