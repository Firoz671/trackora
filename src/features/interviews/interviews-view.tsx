"use client"

import Link from "next/link"
import { useMemo } from "react"
import { format } from "date-fns"
import {
  ArrowLeftIcon,
  CalendarClockIcon,
  CalendarDaysIcon,
  CheckCircle2Icon,
  Clock3Icon,
  MapPinIcon,
  SparklesIcon,
  VideoIcon,
  XCircleIcon,
} from "lucide-react"

import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/page-skeleton"
import { PhaseBadge, RoadmapCard } from "@/components/shared/phase-badge"
import { SummaryStrip } from "@/components/shared/summary-strip"
import { Card } from "@/components/ui/card"
import { useHydrated } from "@/hooks/use-hydrated"
import { useNow } from "@/hooks/use-now"
import { INTERVIEW_OUTCOME_META, INTERVIEW_TYPE_META } from "@/lib/constants"
import { isUpcoming } from "@/lib/dates"
import {
  formatDateTime,
  formatRelativeToNow,
  formatTime,
} from "@/lib/format"
import { useTrackora } from "@/store/trackora-store"
import type { InterviewOutcome } from "@/types/domain"

const OUTCOME_STYLES: Record<InterviewOutcome, string> = {
  pending:
    "border-[var(--status-screening-border)] bg-[var(--status-screening-tint)] text-[var(--status-screening-text)]",
  passed:
    "border-[var(--status-offer-border)] bg-[var(--status-offer-tint)] text-[var(--status-offer-text)]",
  failed:
    "border-[var(--status-rejected-border)] bg-[var(--status-rejected-tint)] text-[var(--status-rejected-text)]",
  cancelled: "border-border bg-muted text-muted-foreground",
}

export function InterviewsView() {
  const hydrated = useHydrated()
  const now = useNow()
  const interviews = useTrackora((state) => state.interviews)
  const applications = useTrackora((state) => state.applications)

  const preview = useMemo(() => {
    if (!now) return null

    const applicationsById = new Map(
      applications.map((application) => [application.id, application]),
    )
    const withApplications = interviews
      .map((interview) => ({
        interview,
        application: applicationsById.get(interview.applicationId) ?? null,
      }))
      .filter(
        (entry): entry is typeof entry & { application: NonNullable<typeof entry.application> } =>
          entry.application !== null,
      )

    return {
      upcoming: withApplications
        .filter(({ interview }) =>
          isUpcoming(interview.scheduledAt, interview.outcome, now),
        )
        .sort(
          (a, b) =>
            Date.parse(a.interview.scheduledAt) -
            Date.parse(b.interview.scheduledAt),
        ),
      recentOutcomes: withApplications
        .filter(({ interview }) => interview.outcome !== "pending")
        .sort(
          (a, b) =>
            Date.parse(b.interview.scheduledAt) -
            Date.parse(a.interview.scheduledAt),
        )
        .slice(0, 3),
      passed: interviews.filter((interview) => interview.outcome === "passed")
        .length,
    }
  }, [applications, interviews, now])

  if (!hydrated || !now || !preview) {
    return <PageSkeleton cards={4} blocks={1} />
  }

  const nextUpcoming = preview.upcoming[0]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Interviews"
        title="Be ready for the conversations ahead."
        description="A read-only preview of the interviews already in your workspace. Scheduling, editing, and outcome tracking arrive in Phase III."
        actions={<PhaseBadge phase="III" />}
      />

      <SummaryStrip
        items={[
          {
            label: "Upcoming",
            value: preview.upcoming.length,
            hint: nextUpcoming
              ? `Next ${formatRelativeToNow(nextUpcoming.interview.scheduledAt, now)}`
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
            value: preview.passed,
            hint: "Positive outcomes",
            icon: CheckCircle2Icon,
          },
          {
            label: "Recorded outcomes",
            value: preview.recentOutcomes.length,
            hint: "Past conversations",
            icon: SparklesIcon,
          },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="gap-0 py-0 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold tracking-[-0.01em]">
                Upcoming conversations
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                The next moments that deserve your attention.
              </p>
            </div>
            <span className="rounded-full bg-muted px-2.5 py-1 text-[10px] font-medium text-muted-foreground">
              Read-only preview
            </span>
          </div>

          {preview.upcoming.length === 0 ? (
            <div className="border-t border-border/70 px-5 py-12 text-center">
              <span className="mx-auto mb-3 inline-flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <CalendarDaysIcon aria-hidden="true" className="size-4" />
              </span>
              <p className="text-sm font-medium">No upcoming interviews</p>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
                When an interview is scheduled, it will appear here with the
                company, role, and meeting details.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/70 border-t border-border/70">
              {preview.upcoming.map(({ interview, application }) => {
                const scheduledAt = new Date(interview.scheduledAt)

                return (
                  <li
                    key={interview.id}
                    className="flex gap-3 px-5 py-4 transition-colors hover:bg-muted/35"
                  >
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
                        <p className="truncate text-sm font-medium">
                          {application.company}
                        </p>
                        <span className="text-[10px] text-muted-foreground">
                          {INTERVIEW_TYPE_META[interview.type].label}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {application.role}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock3Icon aria-hidden="true" className="size-3" />
                          {formatTime(scheduledAt)} · {interview.durationMinutes} min
                        </span>
                        {interview.meetingUrl ? (
                          <span className="inline-flex items-center gap-1">
                            <VideoIcon aria-hidden="true" className="size-3" />
                            Video call
                          </span>
                        ) : interview.location ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPinIcon aria-hidden="true" className="size-3" />
                            {interview.location}
                          </span>
                        ) : null}
                        <span className="font-medium text-primary">
                          {formatRelativeToNow(interview.scheduledAt, now)}
                        </span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          <div className="border-t border-border/70 px-5 py-3">
            <p className="text-xs text-muted-foreground">
              Adding, editing, and rescheduling interviews will arrive with the
              full interview workspace.
            </p>
          </div>
        </Card>

        <RoadmapCard
          className="lg:col-span-4"
          icon={<CalendarClockIcon aria-hidden="true" className="size-4" />}
          title="Scheduling, without the scramble"
          description="Phase III gives every conversation a proper home and keeps the next step visible."
          items={[
            {
              title: "Add and edit interviews",
              description:
                "Capture the type, time, interviewer, meeting link, and notes.",
            },
            {
              title: "Record outcomes",
              description:
                "Mark conversations as passed, failed, or cancelled as your search evolves.",
            },
            {
              title: "Never miss a step",
              description:
                "Upcoming interviews surface on the dashboard automatically.",
            },
          ]}
          footer={
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80"
            >
              <ArrowLeftIcon aria-hidden="true" className="size-3.5" />
              Back to dashboard
            </Link>
          }
        />
      </div>

      {preview.recentOutcomes.length > 0 ? (
        <Card className="gap-0 py-0">
          <div className="px-5 py-4">
            <h2 className="text-base font-semibold tracking-[-0.01em]">
              Recent outcomes
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              A calm record of what has already happened.
            </p>
          </div>
          <ul className="divide-y divide-border/70 border-t border-border/70">
            {preview.recentOutcomes.map(({ interview, application }) => (
              <li
                key={interview.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {application.company}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {application.role} ·{" "}
                    {INTERVIEW_TYPE_META[interview.type].label} ·{" "}
                    {formatDateTime(interview.scheduledAt)}
                  </p>
                </div>
                <span
                  className={`inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-[10px] font-semibold ${
                    OUTCOME_STYLES[interview.outcome]
                  }`}
                >
                  {interview.outcome === "passed" ? (
                    <CheckCircle2Icon aria-hidden="true" className="size-3" />
                  ) : interview.outcome === "failed" ? (
                    <XCircleIcon aria-hidden="true" className="size-3" />
                  ) : null}
                  {INTERVIEW_OUTCOME_META[interview.outcome].label}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  )
}
