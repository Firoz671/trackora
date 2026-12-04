import {
  BriefcaseBusinessIcon,
  CalendarClockIcon,
  CircleCheckBigIcon,
  LayersIcon,
  type LucideIcon,
} from "lucide-react"

import type { DashboardMetrics } from "@/types/analytics"
import { cn } from "@/lib/utils"

interface MetricDefinition {
  key: keyof DashboardMetrics
  label: string
  helper: string
  icon: LucideIcon
  iconClassName: string
}

export function MetricGrid({
  metrics,
  helpers,
}: {
  metrics: DashboardMetrics
  helpers: Partial<Record<keyof DashboardMetrics, string>>
}) {
  const definitions: MetricDefinition[] = [
    {
      key: "totalApplications",
      label: "Total applications",
      helper: helpers.totalApplications ?? "Roles in your workspace",
      icon: BriefcaseBusinessIcon,
      iconClassName:
        "bg-primary/10 text-primary ring-primary/10 dark:bg-primary/15",
    },
    {
      key: "activeApplications",
      label: "Active applications",
      helper: "Still moving forward",
      icon: LayersIcon,
      iconClassName:
        "bg-[var(--status-interview-tint)] text-[var(--status-interview-text)] ring-[var(--status-interview-border)]",
    },
    {
      key: "upcomingInterviews",
      label: "Upcoming interviews",
      helper: helpers.upcomingInterviews ?? "Nothing on the calendar",
      icon: CalendarClockIcon,
      iconClassName:
        "bg-[var(--status-screening-tint)] text-[var(--status-screening-text)] ring-[var(--status-screening-border)]",
    },
    {
      key: "offers",
      label: "Offers reached",
      helper: "Applications that reached offer",
      icon: CircleCheckBigIcon,
      iconClassName:
        "bg-[var(--status-offer-tint)] text-[var(--status-offer-text)] ring-[var(--status-offer-border)]",
    },
  ]

  return (
    <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {definitions.map((definition) => {
        const Icon = definition.icon
        const value = metrics[definition.key]

        return (
          <div
            key={definition.key}
            className="group relative overflow-hidden rounded-xl bg-card p-5 shadow-xs ring-1 ring-foreground/10 transition-shadow duration-200 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <dt className="text-xs font-medium text-muted-foreground">
                {definition.label}
              </dt>
              <span
                className={cn(
                  "inline-flex size-8 shrink-0 items-center justify-center rounded-lg ring-1",
                  definition.iconClassName,
                )}
              >
                <Icon aria-hidden="true" className="size-4" />
              </span>
            </div>
            <dd className="mt-2 text-[1.9rem] leading-none font-semibold tracking-[-0.04em] tabular-nums">
              {value}
            </dd>
            <dd className="mt-2 text-[11px] leading-4 text-muted-foreground">
              {helpers[definition.key] ?? definition.helper}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
