"use client"

import Link from "next/link"
import { useMemo } from "react"
import { format } from "date-fns"
import {
  CalendarClockIcon,
  CalendarDaysIcon,
  CheckCircle2Icon,
  Clock3Icon,
  ExternalLinkIcon,
  MapPinIcon,
  PencilLineIcon,
  PlusIcon,
  SparklesIcon,
  Trash2Icon,
  VideoIcon,
} from "lucide-react"

import { AddApplicationDialog } from "@/components/layout/add-application-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/page-skeleton"
import { SummaryStrip } from "@/components/shared/summary-strip"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { DeleteInterviewDialog } from "@/features/interviews/delete-interview-dialog"
import { InterviewFormDialog } from "@/features/interviews/interview-form-dialog"
import { InterviewOutcomeBadge } from "@/features/interviews/interview-outcome-badge"
import { useHydrated } from "@/hooks/use-hydrated"
import { useNow } from "@/hooks/use-now"
import { INTERVIEW_TYPE_META } from "@/lib/constants"
import {
  formatDateTime,
  formatRelativeToNow,
  formatTime,
  pluralize,
} from "@/lib/format"
import {
  selectCompletedInterviews,
  selectInterviewsNeedingOutcome,
  selectUpcomingInterviews,
} from "@/store/selectors"
import { useTrackora } from "@/store/trackora-store"
import type { InterviewWithApplication } from "@/types/domain"

function InterviewRow({
  entry,
  now,
  showRelative,
}: {
  entry: InterviewWithApplication
  now: Date
  showRelative?: boolean
}) {
  const { application, ...interview } = entry
  const scheduledAt = new Date(interview.scheduledAt)

  return (
    <li className="flex flex-wrap items-start gap-3 px-4 py-4">
      <div className="flex w-12 shrink-0 flex-col items-center rounded-lg bg-muted/60 py-2 ring-1 ring-border/60">
        <span className="text-[9px] font-medium tracking-wide text-muted-foreground uppercase">
          {format(scheduledAt, "MMM")}
        </span>
        <span className="text-base leading-tight font-semibold tabular-nums">
          {format(scheduledAt, "d")}
        </span>
        <span className="mt-0.5 text-[9px] text-muted-foreground">
          {format(scheduledAt, "EEE")}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/applications/${application.id}`}
            className="truncate text-sm font-medium hover:text-primary focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {application.company}
          </Link>
          <span className="text-[10px] text-muted-foreground">
            {INTERVIEW_TYPE_META[interview.type].label}
          </span>
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {application.role}
        </p>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Clock3Icon aria-hidden="true" className="size-3" />
            {formatDateTime(interview.scheduledAt)} ·{" "}
            {interview.durationMinutes} min
          </span>
          {interview.location ? (
            <span className="inline-flex items-center gap-1">
              <MapPinIcon aria-hidden="true" className="size-3" />
              {interview.location}
            </span>
          ) : null}
          {interview.meetingUrl ? (
            <a
              href={interview.meetingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-primary hover:text-primary/80"
            >
              <VideoIcon aria-hidden="true" className="size-3" />
              Join meeting
              <ExternalLinkIcon aria-hidden="true" className="size-3" />
            </a>
          ) : null}
          {showRelative ? (
            <span className="font-medium text-primary">
              {formatRelativeToNow(interview.scheduledAt, now)}
            </span>
          ) : null}
        </div>

        {interview.interviewer ? (
          <p className="mt-1 text-[11px] text-muted-foreground">
            With {interview.interviewer}
          </p>
        ) : null}

        {interview.notes ? (
          <p className="mt-2 rounded-lg bg-muted/45 px-3 py-2 text-xs leading-5 whitespace-pre-line text-muted-foreground">
            {interview.notes}
          </p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <InterviewOutcomeBadge outcome={interview.outcome} />
        <InterviewFormDialog
          interview={interview}
          trigger={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Edit ${INTERVIEW_TYPE_META[interview.type].label} interview with ${application.company}`}
            >
              <PencilLineIcon aria-hidden="true" />
            </Button>
          }
        />
        <DeleteInterviewDialog
          interview={interview}
          trigger={
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:text-destructive"
              aria-label={`Delete ${INTERVIEW_TYPE_META[interview.type].label} interview with ${application.company}`}
            >
              <Trash2Icon aria-hidden="true" />
            </Button>
          }
        />
      </div>
    </li>
  )
}

function InterviewGroup({
  title,
  description,
  entries,
  now,
  emptyMessage,
  showRelative,
}: {
  title: string
  description: string
  entries: InterviewWithApplication[]
  now: Date
  emptyMessage: string
  showRelative?: boolean
}) {
  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-wrap items-start justify-between gap-2 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold tracking-[-0.01em]">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
        </div>
        <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-medium text-muted-foreground">
          {pluralize(entries.length, "interview")}
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="border-t border-border/70 px-5 py-8 text-center text-xs text-muted-foreground">
          {emptyMessage}
        </p>
      ) : (
        <ul className="divide-y divide-border/70 border-t border-border/70">
          {entries.map((entry) => (
            <InterviewRow
              key={entry.id}
              entry={entry}
              now={now}
              showRelative={showRelative}
            />
          ))}
        </ul>
      )}
    </Card>
  )
}

export function InterviewsView() {
  const hydrated = useHydrated()
  const now = useNow()
  const interviews = useTrackora((state) => state.interviews)
  const applications = useTrackora((state) => state.applications)

  const groups = useMemo(() => {
    if (!now) return null

    return {
      upcoming: selectUpcomingInterviews(
        { applications, interviews },
        now,
        Number.MAX_SAFE_INTEGER,
      ),
      past: selectInterviewsNeedingOutcome({ applications, interviews }, now),
      completed: selectCompletedInterviews({ applications, interviews }),
    }
  }, [applications, interviews, now])

  if (!hydrated || !now || !groups) {
    return <PageSkeleton cards={4} blocks={1} />
  }

  const nextUpcoming = groups.upcoming[0]
  const passed = groups.completed.filter(
    (interview) => interview.outcome === "passed",
  ).length
  const hasApplications = applications.length > 0
  const hasInterviews = interviews.length > 0

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Interviews"
        title="Be ready for the conversations ahead."
        description="Schedule conversations, keep meeting details together, and record how each one went."
        actions={
          <InterviewFormDialog
            trigger={
              <Button size="sm">
                <PlusIcon aria-hidden="true" />
                Add interview
              </Button>
            }
          />
        }
      />

      <SummaryStrip
        items={[
          {
            label: "Upcoming",
            value: groups.upcoming.length,
            hint: nextUpcoming
              ? `Next ${formatRelativeToNow(nextUpcoming.scheduledAt, now)} at ${formatTime(
                  new Date(nextUpcoming.scheduledAt),
                )}`
              : "Nothing scheduled",
            icon: CalendarClockIcon,
          },
          {
            label: "Conversations",
            value: interviews.length,
            hint: "Recorded in this workspace",
            icon: CalendarDaysIcon,
          },
          {
            label: "Passed",
            value: passed,
            hint: "Positive outcomes",
            icon: CheckCircle2Icon,
          },
          {
            label: "Awaiting outcome",
            value: groups.past.length,
            hint: "Past conversations to review",
            icon: SparklesIcon,
          },
        ]}
      />

      {!hasApplications ? (
        <Card className="p-5">
          <EmptyState
            icon={CalendarDaysIcon}
            title="Add an application first"
            description="Interviews are linked to applications, so start by adding the role you are interviewing for."
            action={<AddApplicationDialog />}
          />
        </Card>
      ) : !hasInterviews ? (
        <Card className="p-5">
          <EmptyState
            icon={CalendarClockIcon}
            title="No interviews yet"
            description="Schedule the first conversation and it will appear here, grouped by what is upcoming and what has already happened."
            action={
              <InterviewFormDialog
                trigger={
                  <Button>
                    <PlusIcon aria-hidden="true" />
                    Add interview
                  </Button>
                }
              />
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          <InterviewGroup
            title="Upcoming"
            description="Pending conversations, soonest first."
            entries={groups.upcoming}
            now={now}
            emptyMessage="No upcoming interviews. Schedule one when the next conversation is confirmed."
            showRelative
          />
          <InterviewGroup
            title="Past — awaiting outcome"
            description="Conversations that happened but still need a result."
            entries={groups.past}
            now={now}
            emptyMessage="Nothing is waiting for an outcome."
          />
          <InterviewGroup
            title="Completed"
            description="Conversations with a recorded outcome, newest first."
            entries={groups.completed}
            now={now}
            emptyMessage="No completed interviews yet."
          />
        </div>
      )}
    </div>
  )
}
