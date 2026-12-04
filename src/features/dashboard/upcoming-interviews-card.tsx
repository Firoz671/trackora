import Link from "next/link"
import { format } from "date-fns"
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  MapPinIcon,
  VideoIcon,
} from "lucide-react"

import { Card } from "@/components/ui/card"
import { INTERVIEW_TYPE_META } from "@/lib/constants"
import {
  formatRelativeToNow,
  formatTime,
  pluralize,
} from "@/lib/format"
import { cn } from "@/lib/utils"
import type { UpcomingInterview } from "@/types/analytics"

export function UpcomingInterviewsCard({
  interviews,
  now,
  className,
}: {
  interviews: UpcomingInterview[]
  now: Date
  className?: string
}) {
  return (
    <Card className={cn("gap-0 py-0", className)}>
      <div className="flex items-start justify-between gap-3 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold tracking-[-0.01em]">
            Upcoming interviews
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {interviews.length > 0
              ? `${pluralize(interviews.length, "conversation")} on deck`
              : "A clear calendar for now"}
          </p>
        </div>
        <Link
          href="/interviews"
          aria-label="View all interviews"
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ArrowUpRightIcon aria-hidden="true" className="size-4" />
        </Link>
      </div>

      {interviews.length === 0 ? (
        <div className="border-t border-border/70 px-5 py-8 text-center">
          <p className="text-sm font-medium">No interviews scheduled</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            When a conversation is added, it will appear here with the time and
            meeting details.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border/70 border-t border-border/70">
          {interviews.map((interview) => {
            const scheduledAt = new Date(interview.scheduledAt)

            return (
              <li
                key={interview.id}
                className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/35"
              >
                <div className="flex w-10 shrink-0 flex-col items-center rounded-lg bg-muted/60 py-1.5 ring-1 ring-border/60">
                  <span className="text-[9px] font-medium tracking-wide text-muted-foreground uppercase">
                    {format(scheduledAt, "MMM")}
                  </span>
                  <span className="text-sm leading-tight font-semibold tabular-nums">
                    {format(scheduledAt, "d")}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {interview.application.role}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {interview.application.company} ·{" "}
                    {formatTime(scheduledAt)}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                    {interview.meetingUrl ? (
                      <VideoIcon aria-hidden="true" className="size-3" />
                    ) : interview.location ? (
                      <MapPinIcon aria-hidden="true" className="size-3" />
                    ) : null}
                    <span className="truncate">
                      {INTERVIEW_TYPE_META[interview.type].label}
                      {" · "}
                      {formatRelativeToNow(interview.scheduledAt, now)}
                    </span>
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <div className="mt-auto border-t border-border/70 px-5 py-3">
        <Link
          href="/interviews"
          className="group inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-primary/80"
        >
          Interview workspace
          <ArrowRightIcon
            aria-hidden="true"
            className="size-3.5 transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      </div>
    </Card>
  )
}
