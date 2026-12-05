"use client"

import Link from "next/link"
import { notFound, useRouter } from "next/navigation"
import { useMemo, type CSSProperties, type ReactNode } from "react"
import {
  ArrowLeftIcon,
  BriefcaseBusinessIcon,
  CalendarDaysIcon,
  CircleCheckBigIcon,
  Clock3Icon,
  ExternalLinkIcon,
  MapPinIcon,
  NotebookPenIcon,
  PencilLineIcon,
  PlusIcon,
  SparklesIcon,
  Trash2Icon,
  VideoIcon,
  WalletIcon,
} from "lucide-react"

import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/page-skeleton"
import { StatusBadge } from "@/components/shared/status-badge"
import { SummaryStrip } from "@/components/shared/summary-strip"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { DeleteApplicationDialog } from "@/features/applications/delete-application-dialog"
import { ApplicationFormDialog } from "@/features/applications/application-form-dialog"
import { ApplicationStatusMenu } from "@/features/applications/application-status-menu"
import { DeleteInterviewDialog } from "@/features/interviews/delete-interview-dialog"
import { InterviewFormDialog } from "@/features/interviews/interview-form-dialog"
import { InterviewOutcomeBadge } from "@/features/interviews/interview-outcome-badge"
import { useHydrated } from "@/hooks/use-hydrated"
import { useNow } from "@/hooks/use-now"
import {
  EMPLOYMENT_TYPE_META,
  INTERVIEW_TYPE_META,
  STATUS_META,
} from "@/lib/constants"
import {
  formatDateTime,
  formatSalary,
  formatShortDate,
  formatWorkMode,
  getCompanyMonogram,
  pluralize,
} from "@/lib/format"
import { cn } from "@/lib/utils"
import { selectApplicationById, selectInterviewsForApplication } from "@/store/selectors"
import { useTrackora } from "@/store/trackora-store"
import type { Application, Interview } from "@/types/domain"

function DetailRow({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-border/60 py-2.5 last:border-b-0">
      <dt className="shrink-0 text-xs text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm font-medium break-words">{children}</dd>
    </div>
  )
}

function InterviewRow({
  interview,
  application,
}: {
  interview: Interview
  application: Application
}) {
  return (
    <li className="space-y-2 px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium">
            {INTERVIEW_TYPE_META[interview.type].label}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatDateTime(interview.scheduledAt)} · {interview.durationMinutes}{" "}
            min
          </p>
        </div>
        <div className="flex items-center gap-1">
          <InterviewOutcomeBadge outcome={interview.outcome} />
          <InterviewFormDialog
            interview={interview}
            trigger={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Edit ${INTERVIEW_TYPE_META[interview.type].label} interview`}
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
                aria-label={`Delete ${INTERVIEW_TYPE_META[interview.type].label} interview`}
              >
                <Trash2Icon aria-hidden="true" />
              </Button>
            }
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        {interview.interviewer ? (
          <span>With {interview.interviewer}</span>
        ) : null}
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
      </div>

      {interview.notes ? (
        <p className="rounded-lg bg-muted/45 px-3 py-2 text-xs leading-5 whitespace-pre-line text-muted-foreground">
          {interview.notes}
        </p>
      ) : null}

      <p className="text-[10px] text-muted-foreground">
        For {application.company} · {application.role}
      </p>
    </li>
  )
}

export function ApplicationDetailView({
  applicationId,
}: {
  applicationId: string
}) {
  const hydrated = useHydrated()
  const now = useNow()
  const router = useRouter()
  const applications = useTrackora((state) => state.applications)
  const allInterviews = useTrackora((state) => state.interviews)

  const application = useMemo(
    () => selectApplicationById({ applications }, applicationId),
    [applications, applicationId],
  )
  const interviews = useMemo(
    () =>
      selectInterviewsForApplication({ interviews: allInterviews }, applicationId),
    [allInterviews, applicationId],
  )
  const history = useMemo(
    () =>
      application
        ? [...application.statusHistory].sort(
            (a, b) => Date.parse(b.changedAt) - Date.parse(a.changedAt),
          )
        : [],
    [application],
  )

  if (!hydrated || !now) {
    return <PageSkeleton cards={4} blocks={1} />
  }

  if (!application) {
    return notFound()
  }

  const appliedLabel = formatShortDate(application.appliedAt, now)
  const employmentType = application.employmentType
    ? EMPLOYMENT_TYPE_META[application.employmentType].label
    : "Not set"
  const nextInterview = interviews.find(
    (interview) =>
      interview.outcome === "pending" &&
      Date.parse(interview.scheduledAt) >= now.getTime(),
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Application"
        title={application.role}
        description={`${application.company} · ${formatWorkMode(
          application.workMode,
        )}${application.location ? ` · ${application.location}` : ""}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/applications"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              <ArrowLeftIcon aria-hidden="true" />
              Back to applications
            </Link>
            <ApplicationFormDialog
              application={application}
              trigger={
                <Button variant="outline" size="sm">
                  <PencilLineIcon aria-hidden="true" />
                  Edit
                </Button>
              }
            />
            <DeleteApplicationDialog
              application={application}
              onDeleted={() => router.replace("/applications")}
              trigger={
                <Button
                  variant="destructive"
                  size="sm"
                  aria-label={`Delete ${application.company} ${application.role}`}
                >
                  <Trash2Icon aria-hidden="true" />
                  Delete
                </Button>
              }
            />
          </div>
        }
      />

      <SummaryStrip
        items={[
          {
            label: "Status",
            value: STATUS_META[application.status].label,
            hint: "Current stage",
            icon: CircleCheckBigIcon,
          },
          {
            label: "Applied",
            value: appliedLabel,
            hint: "Application date",
            icon: CalendarDaysIcon,
          },
          {
            label: "Interviews",
            value: interviews.length,
            hint: nextInterview
              ? `Next ${formatDateTime(nextInterview.scheduledAt)}`
              : "No upcoming conversation",
            icon: SparklesIcon,
          },
          {
            label: "Salary",
            value: formatSalary(application.salary),
            hint: "As recorded",
            icon: WalletIcon,
          },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="gap-0 py-0 lg:col-span-8">
          <div className="flex items-start gap-3 px-5 py-4">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-[11px] font-semibold tracking-wide text-primary ring-1 ring-primary/10"
            >
              {getCompanyMonogram(application.company)}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold tracking-[-0.01em]">
                Role snapshot
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Everything recorded about this application.
              </p>
            </div>
            <StatusBadge status={application.status} />
          </div>

          <dl className="border-t border-border/70 px-5 py-2">
            <DetailRow label="Company">{application.company}</DetailRow>
            <DetailRow label="Role">{application.role}</DetailRow>
            <DetailRow label="Location">
              {application.location ?? "Not specified"}
            </DetailRow>
            <DetailRow label="Work mode">
              {formatWorkMode(application.workMode)}
            </DetailRow>
            <DetailRow label="Employment type">{employmentType}</DetailRow>
            <DetailRow label="Source">{application.source ?? "Not set"}</DetailRow>
            <DetailRow label="Job posting">
              {application.jobUrl ? (
                <a
                  href={application.jobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:text-primary/80"
                >
                  Open posting
                  <ExternalLinkIcon aria-hidden="true" className="size-3" />
                </a>
              ) : (
                "No link saved"
              )}
            </DetailRow>
            <DetailRow label="Tags">
              {application.tags.length > 0 ? (
                <span className="flex flex-wrap justify-end gap-1">
                  {application.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </span>
              ) : (
                "No tags yet"
              )}
            </DetailRow>
          </dl>

          {application.description ? (
            <div className="border-t border-border/70 px-5 py-4">
              <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Role description
              </h3>
              <p className="mt-2 text-sm leading-6 whitespace-pre-line">
                {application.description}
              </p>
            </div>
          ) : null}

          {application.notes ? (
            <div className="border-t border-border/70 px-5 py-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                <NotebookPenIcon
                  aria-hidden="true"
                  className="size-3.5 text-primary"
                />
                Notes
              </h3>
              <p className="mt-2 text-sm leading-6 whitespace-pre-line">
                {application.notes}
              </p>
            </div>
          ) : null}
        </Card>

        <div className="space-y-4 lg:col-span-4">
          <Card className="gap-0 py-0">
            <div className="px-5 py-4">
              <h2 className="text-base font-semibold tracking-[-0.01em]">
                Status
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {STATUS_META[application.status].description}
              </p>
            </div>
            <div className="border-t border-border/70 px-5 py-4">
              <ApplicationStatusMenu
                application={application}
                className="h-9 w-full justify-between px-2.5"
              />
              <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
                Every change is added to the history below.
              </p>
            </div>
          </Card>

          <Card className="gap-0 py-0">
            <div className="px-5 py-4">
              <h2 className="text-base font-semibold tracking-[-0.01em]">
                Status history
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {pluralize(history.length, "recorded change")}
              </p>
            </div>
            <ol
              aria-label="Status history"
              className="space-y-0 border-t border-border/70 px-5 py-4"
            >
              {history.map((change, index) => (
                <li key={`${change.changedAt}-${index}`} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 size-2 rounded-full bg-[var(--status-accent)] ring-4 ring-card"
                      style={
                        {
                          "--status-accent": `var(${STATUS_META[change.status].accentVar})`,
                        } as CSSProperties
                      }
                    />
                    {index < history.length - 1 ? (
                      <span
                        aria-hidden="true"
                        className="w-px flex-1 bg-border"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1 pb-4 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge
                        status={change.status}
                        className="h-5 px-2 text-[10px]"
                      />
                      <span className="text-[10px] text-muted-foreground">
                        {formatDateTime(change.changedAt)}
                      </span>
                    </div>
                    {change.note ? (
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        {change.note}
                      </p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      <Card className="gap-0 py-0">
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.01em]">
              Interviews
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {interviews.length === 0
                ? "No conversations recorded for this application yet."
                : `${pluralize(interviews.length, "conversation")} linked to this role.`}
            </p>
          </div>
          <InterviewFormDialog
            defaultApplicationId={application.id}
            trigger={
              <Button size="sm">
                <PlusIcon aria-hidden="true" />
                Add interview
              </Button>
            }
          />
        </div>

        {interviews.length === 0 ? (
          <div className="border-t border-border/70 p-5">
            <EmptyState
              compact
              icon={CalendarDaysIcon}
              title="No interviews yet"
              description="Schedule the first conversation and it will show up here and on the dashboard."
              action={
                <InterviewFormDialog
                  defaultApplicationId={application.id}
                  trigger={
                    <Button variant="outline">
                      <PlusIcon aria-hidden="true" />
                      Add interview
                    </Button>
                  }
                />
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-border/70 border-t border-border/70">
            {interviews.map((interview) => (
              <InterviewRow
                key={interview.id}
                interview={interview}
                application={application}
              />
            ))}
          </ul>
        )}
      </Card>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <BriefcaseBusinessIcon aria-hidden="true" className="size-3.5" />
          Created {formatDateTime(application.createdAt)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Clock3Icon aria-hidden="true" className="size-3.5" />
          Updated {formatDateTime(application.updatedAt)}
        </span>
      </div>
    </div>
  )
}
