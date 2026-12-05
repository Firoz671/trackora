"use client"

import { useMemo } from "react"
import dynamic from "next/dynamic"
import { format } from "date-fns"
import { CalendarDaysIcon, SparklesIcon } from "lucide-react"

import { DemoDataBanner } from "@/features/dashboard/demo-data-banner"
import { DashboardEmptyState } from "@/features/dashboard/dashboard-empty-state"
import { DashboardSkeleton } from "@/features/dashboard/dashboard-skeleton"
import { MetricGrid } from "@/features/dashboard/metric-grid"
import { PipelineSnapshot } from "@/features/dashboard/pipeline-snapshot"
import { RecentApplicationsCard } from "@/features/dashboard/recent-applications-card"
import { UpcomingInterviewsCard } from "@/features/dashboard/upcoming-interviews-card"
import { AddApplicationDialog } from "@/components/layout/add-application-dialog"
import { PageHeader } from "@/components/shared/page-header"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useHydrated } from "@/hooks/use-hydrated"
import { useNow } from "@/hooks/use-now"
import { DASHBOARD_ACTIVITY_WEEKS } from "@/lib/constants"
import {
  formatRelativeToNow,
  formatTime,
  getFirstName,
  getGreeting,
  pluralize,
} from "@/lib/format"
import { buildDashboardData } from "@/lib/dashboard"
import { useTrackora } from "@/store/trackora-store"

const ActivityChart = dynamic(
  () =>
    import("@/features/dashboard/activity-chart").then(
      (module) => module.ActivityChart,
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[248px] w-full rounded-lg" />,
  },
)

export function DashboardView() {
  const hydrated = useHydrated()
  const now = useNow()
  const applications = useTrackora((state) => state.applications)
  const interviews = useTrackora((state) => state.interviews)
  const profile = useTrackora((state) => state.profile)
  const weekStartsOn = useTrackora((state) => state.preferences.weekStartsOn)

  const data = useMemo(() => {
    if (!now) return null
    return buildDashboardData(applications, interviews, now, weekStartsOn)
  }, [applications, interviews, now, weekStartsOn])

  if (!hydrated || !now || !data) {
    return <DashboardSkeleton />
  }

  const firstName = getFirstName(profile.name)
  const greeting = `${getGreeting(now)}, ${firstName ?? "there"}.`
  const nextInterview = data.upcomingInterviews[0]
  const activityTotal = data.weeklyActivity.reduce(
    (total, week) => total + week.applications,
    0,
  )
  const isEmpty = applications.length === 0 && interviews.length === 0

  const metricsHelpers = {
    totalApplications: isEmpty
      ? "Add your first role to begin"
      : "Across every stage of your search",
    upcomingInterviews: nextInterview
      ? `${formatRelativeToNow(nextInterview.scheduledAt, now)} at ${formatTime(
          new Date(nextInterview.scheduledAt),
        )}`
      : "Nothing on the calendar",
  }

  return (
    <div className="space-y-6">
      <DemoDataBanner />
      <PageHeader
        eyebrow="Dashboard"
        title={greeting}
        description={
          isEmpty
            ? "Your workspace is ready. Add the first role you are excited about, or explore Trackora with a sample workspace first."
            : "Here is the shape of your search right now — the roles moving, the conversations ahead, and what needs your attention."
        }
        actions={
          <>
            <AddApplicationDialog />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-xs">
              <CalendarDaysIcon
                aria-hidden="true"
                className="size-3.5 text-primary"
              />
              {format(now, "EEEE, MMMM d")}
            </span>
          </>
        }
      />

      {isEmpty ? (
        <DashboardEmptyState
          title="A calm place to run your job search."
          description="Track every application, keep upcoming interviews visible, and see your progress without a spreadsheet. Your first step starts here."
        />
      ) : (
        <>
          <MetricGrid metrics={data.metrics} helpers={metricsHelpers} />

          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="gap-0 py-0 lg:col-span-8">
              <div className="flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold tracking-[-0.01em]">
                    Application activity
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    Applications submitted over the last{" "}
                    {DASHBOARD_ACTIVITY_WEEKS} weeks.
                  </p>
                </div>
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/8 px-2.5 py-1 text-[10px] font-medium text-primary ring-1 ring-primary/10">
                  <SparklesIcon aria-hidden="true" className="size-3" />
                  {pluralize(activityTotal, "application")} in view
                </span>
              </div>
              <CardContent className="px-2 pt-4 pb-2 sm:px-3">
                <ActivityChart data={data.weeklyActivity} />
                <div className="sr-only">
                  <table>
                    <caption>
                      Applications submitted per week over the last{" "}
                      {DASHBOARD_ACTIVITY_WEEKS} weeks
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Week</th>
                        <th scope="col">Applications</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.weeklyActivity.map((week) => (
                        <tr key={week.weekStart}>
                          <th scope="row">{week.label}</th>
                          <td>{week.applications}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <PipelineSnapshot
              counts={data.pipelineCounts}
              metrics={data.metrics}
              className="lg:col-span-4"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <RecentApplicationsCard
              applications={data.recentApplications}
              now={now}
              className="lg:col-span-8"
            />
            <UpcomingInterviewsCard
              interviews={data.upcomingInterviews}
              now={now}
              className="lg:col-span-4"
            />
          </div>
        </>
      )}
    </div>
  )
}
