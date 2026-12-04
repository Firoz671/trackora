import Link from "next/link"
import { ArrowUpRightIcon } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { STATUS_META } from "@/lib/constants"
import { pluralize } from "@/lib/format"
import { cn } from "@/lib/utils"
import type {
  DashboardPipelineCount,
  DashboardMetrics,
} from "@/types/analytics"

export function PipelineSnapshot({
  counts,
  metrics,
  className,
}: {
  counts: DashboardPipelineCount[]
  metrics: DashboardMetrics
  className?: string
}) {
  const total = metrics.totalApplications
  const visibleSegments = counts.filter((entry) => entry.count > 0)

  return (
    <Card className={cn("h-full gap-0 py-0", className)}>
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h2 className="text-base font-semibold tracking-[-0.01em]">
            Pipeline snapshot
          </h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Where every application stands today.
          </p>
        </div>
        <span className="rounded-full bg-muted px-2 py-1 text-[10px] font-medium text-muted-foreground">
          {pluralize(total, "role")}
        </span>
      </div>

      <CardContent className="px-5 pt-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-3xl leading-none font-semibold tracking-[-0.04em] tabular-nums">
              {metrics.activeApplications}
            </p>
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Active right now
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold tabular-nums">
              {metrics.offers}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {metrics.offers === 1 ? "Offer" : "Offers"} reached
            </p>
          </div>
        </div>

        <div
          className="mt-4 flex h-2.5 w-full gap-px overflow-hidden rounded-full bg-muted"
          role="img"
          aria-label={visibleSegments
            .map((entry) => `${entry.label}: ${entry.count}`)
            .join(", ")}
        >
          {total === 0
            ? null
            : visibleSegments.map((entry) => {
                const meta = STATUS_META[entry.status]
                return (
                  <span
                    key={entry.status}
                    style={{
                      width: `${(entry.count / total) * 100}%`,
                      backgroundColor: `var(${meta.accentVar})`,
                    }}
                  />
                )
              })}
        </div>

        <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5">
          {counts.map((entry) => {
            const meta = STATUS_META[entry.status]
            return (
              <li
                key={entry.status}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: `var(${meta.accentVar})` }}
                  />
                  <span className="truncate">{meta.label}</span>
                </span>
                <span className="font-medium tabular-nums">{entry.count}</span>
              </li>
            )
          })}
        </ul>
      </CardContent>

      <div className="mt-auto border-t border-border/70 px-5 py-3">
        <Link
          href="/pipeline"
          className="group inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-primary/80"
        >
          Explore the pipeline
          <ArrowUpRightIcon
            aria-hidden="true"
            className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </Link>
      </div>
    </Card>
  )
}
