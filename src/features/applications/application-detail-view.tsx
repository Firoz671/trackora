"use client"

import Link from "next/link"
import { notFound } from "next/navigation"
import { useMemo } from "react"
import {
  ArrowLeftIcon,
  BriefcaseBusinessIcon,
  CalendarDaysIcon,
  CircleCheckBigIcon,
  MapPinIcon,
  NotebookPenIcon,
  SparklesIcon,
  WalletIcon,
} from "lucide-react"

import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/page-skeleton"
import { PhaseBadge, RoadmapCard } from "@/components/shared/phase-badge"
import { StatusBadge } from "@/components/shared/status-badge"
import { SummaryStrip } from "@/components/shared/summary-strip"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useHydrated } from "@/hooks/use-hydrated"
import { useNow } from "@/hooks/use-now"
import { EMPLOYMENT_TYPE_META, STATUS_META } from "@/lib/constants"
import {
  formatSalary,
  formatShortDate,
  formatWorkMode,
  getCompanyMonogram,
} from "@/lib/format"
import { cn } from "@/lib/utils"
import { selectApplicationById, selectInterviewsForApplication } from "@/store/selectors"
import { useTrackora } from "@/store/trackora-store"

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-border/60 py-2.5 last:border-b-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm font-medium break-words">{value}</dd>
    </div>
  )
}

export function ApplicationDetailView({
  applicationId,
}: {
  applicationId: string
}) {
  const hydrated = useHydrated()
  const now = useNow()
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

  if (!hydrated || !now) {
    return <PageSkeleton cards={4} blocks={1} />
  }

  if (!application) {
    notFound()
  }

  const appliedLabel = formatShortDate(application.appliedAt, now)
  const employmentType = application.employmentType
    ? EMPLOYMENT_TYPE_META[application.employmentType].label
    : "Not set"

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Application preview"
        title={application.role}
        description={`${application.company} · ${formatWorkMode(application.workMode)}. This is a read-only preview; editing and interview history arrive in Phase III.`}
        actions={
          <>
            <PhaseBadge phase="III" />
            <Link
              href="/applications"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              <ArrowLeftIcon aria-hidden="true" />
              Back to applications
            </Link>
          </>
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
            hint: "Conversations recorded",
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
                The essentials already stored for this application.
              </p>
            </div>
            <StatusBadge status={application.status} />
          </div>

          <dl className="border-t border-border/70 px-5 py-2">
            <DetailRow label="Company" value={application.company} />
            <DetailRow label="Role" value={application.role} />
            <DetailRow
              label="Location"
              value={application.location ?? "Not specified"}
            />
            <DetailRow
              label="Work mode"
              value={formatWorkMode(application.workMode)}
            />
            <DetailRow label="Employment type" value={employmentType} />
            <DetailRow label="Source" value={application.source ?? "Not set"} />
            <DetailRow
              label="Job posting"
              value={application.jobUrl ?? "No link saved"}
            />
            <DetailRow
              label="Tags"
              value={
                application.tags.length > 0
                  ? application.tags.join(", ")
                  : "No tags yet"
              }
            />
          </dl>

          {application.notes ? (
            <div className="border-t border-border/70 px-5 py-4">
              <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                <NotebookPenIcon aria-hidden="true" className="size-3.5 text-primary" />
                Notes
              </h3>
              <p className="mt-2 text-sm leading-6 whitespace-pre-line">
                {application.notes}
              </p>
            </div>
          ) : null}
        </Card>

        <RoadmapCard
          className="lg:col-span-4"
          icon={<BriefcaseBusinessIcon aria-hidden="true" className="size-4" />}
          title="The detail workspace is next"
          description="Phase III turns this preview into the full application record."
          items={[
            {
              title: "Edit every field",
              description:
                "Update status, salary, source, tags, and notes in place.",
            },
            {
              title: "Interview timeline",
              description:
                "See every conversation, outcome, and follow-up in one thread.",
            },
            {
              title: "Connected records",
              description:
                "Move between applications, interviews, and pipeline views.",
            },
          ]}
          footer={
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <MapPinIcon aria-hidden="true" className="size-3.5 text-primary" />
              Read-only in this phase. Nothing here can change your data.
            </p>
          }
        />
      </div>
    </div>
  )
}
