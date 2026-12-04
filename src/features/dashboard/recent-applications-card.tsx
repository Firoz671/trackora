import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { StatusBadge } from "@/components/shared/status-badge"
import { Card } from "@/components/ui/card"
import {
  formatShortDate,
  formatWorkMode,
  getCompanyMonogram,
} from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Application } from "@/types/domain"

export function RecentApplicationsCard({
  applications,
  now,
  className,
}: {
  applications: Application[]
  now: Date
  className?: string
}) {
  return (
    <Card className={cn("gap-0 py-0", className)}>
      <div className="flex items-start justify-between gap-3 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold tracking-[-0.01em]">
            Recent applications
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            The roles you touched most recently.
          </p>
        </div>
        <Link
          href="/applications"
          className="group inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary/80"
        >
          View all
          <ArrowRightIcon
            aria-hidden="true"
            className="size-3.5 transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      </div>

      <ul className="divide-y divide-border/70 border-t border-border/70">
        {applications.map((application) => (
          <li
            key={application.id}
            className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/35"
          >
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/8 text-[11px] font-semibold tracking-wide text-primary ring-1 ring-primary/10"
            >
              {getCompanyMonogram(application.company)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{application.role}</p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {application.company}
                {application.location ? ` · ${application.location}` : ""}
                <span className="sm:hidden">
                  {" · "}
                  {formatShortDate(application.appliedAt, now)}
                </span>
              </p>
            </div>
            <div className="hidden shrink-0 items-center gap-2 md:flex">
              <span className="text-[11px] text-muted-foreground">
                {formatWorkMode(application.workMode)}
              </span>
              <span aria-hidden="true" className="text-border">
                |
              </span>
              <span className="w-16 text-right text-[11px] text-muted-foreground">
                {formatShortDate(application.appliedAt, now)}
              </span>
            </div>
            <StatusBadge status={application.status} />
          </li>
        ))}
      </ul>
    </Card>
  )
}
