"use client"

import dynamic from "next/dynamic"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useMemo } from "react"
import {
  BarChart3Icon,
  BriefcaseBusinessIcon,
  CalendarDaysIcon,
  ChartNoAxesCombinedIcon,
  CircleCheckBigIcon,
  CircleXIcon,
  GaugeIcon,
  GitMergeIcon,
  LayersIcon,
  SparklesIcon,
} from "lucide-react"
import { toast } from "sonner"

import { AddApplicationDialog } from "@/components/layout/add-application-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/page-skeleton"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ChartTable } from "@/features/analytics/chart-table"
import { useHydrated } from "@/hooks/use-hydrated"
import { useNow } from "@/hooks/use-now"
import {
  ANALYTICS_GRANULARITY_OPTIONS,
  ANALYTICS_RANGE_OPTIONS,
  buildAnalyticsData,
  DEFAULT_ANALYTICS_GRANULARITY,
  DEFAULT_ANALYTICS_RANGE,
  formatAnalyticsDays,
  formatAnalyticsPercentage,
  parseAnalyticsGranularity,
  parseAnalyticsRange,
  type AnalyticsGranularity,
  type AnalyticsRange,
} from "@/lib/analytics"
import { formatNumber, pluralize } from "@/lib/format"
import { useTrackora } from "@/store/trackora-store"
import type { AnalyticsData, BreakdownPoint } from "@/types/analytics"

const ApplicationsOverTimeChart = dynamic(
  () =>
    import("@/features/analytics/analytics-charts").then(
      (module) => module.ApplicationsOverTimeChart,
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[260px] w-full rounded-lg" />,
  },
)

const FunnelChart = dynamic(
  () =>
    import("@/features/analytics/analytics-charts").then(
      (module) => module.FunnelChart,
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[260px] w-full rounded-lg" />,
  },
)

const StatusDistributionChart = dynamic(
  () =>
    import("@/features/analytics/analytics-charts").then(
      (module) => module.StatusDistributionChart,
    ),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[240px] w-full rounded-lg" />,
  },
)

const STATUS_DOT_CLASS: Record<string, string> = {
  applied: "bg-status-applied",
  screening: "bg-status-screening",
  interview: "bg-status-interview",
  "technical-test": "bg-status-technical",
  offer: "bg-status-offer",
  rejected: "bg-status-rejected",
}

function KpiCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string
  value: string
  detail: string
  icon: typeof BarChart3Icon
}) {
  return (
    <Card className="gap-0 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </p>
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/10">
          <Icon aria-hidden="true" className="size-3.5" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-[-0.02em]">{value}</p>
      <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
        {detail}
      </p>
    </Card>
  )
}

function ChartEmpty({
  title,
  description,
  icon: Icon = BarChart3Icon,
}: {
  title: string
  description: string
  icon?: typeof BarChart3Icon
}) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-6 py-8 text-center">
      <span className="mb-3 inline-flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/10">
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
        {description}
      </p>
    </div>
  )
}

function BreakdownList({
  title,
  points,
  icon: Icon,
}: {
  title: string
  points: BreakdownPoint[]
  icon: typeof BarChart3Icon
}) {
  const visible = points.filter((point) => point.count > 0)

  return (
    <div>
      <h3 className="flex items-center gap-1.5 text-xs font-semibold">
        <Icon aria-hidden="true" className="size-3.5 text-muted-foreground" />
        {title}
      </h3>
      {visible.length === 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">
          No breakdown data in this range.
        </p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {visible.map((point) => (
            <li key={point.key}>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="truncate">{point.label}</span>
                <span className="shrink-0 text-muted-foreground">
                  {pluralize(point.count, "application")}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-primary/70"
                  style={{ width: `${Math.max(point.percentage, 0)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function SourceBreakdown({
  data,
}: {
  data: AnalyticsData["sourceBreakdown"]
}) {
  return (
    <div>
      <h3 className="flex items-center gap-1.5 text-xs font-semibold">
        <SparklesIcon
          aria-hidden="true"
          className="size-3.5 text-muted-foreground"
        />
        Source
      </h3>
      {data.length === 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Add a source to an application to see which channels produce the
          most roles.
        </p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {data.map((point) => (
            <li key={point.source}>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="truncate">{point.source}</span>
                <span className="shrink-0 text-muted-foreground">
                  {pluralize(point.count, "application")}
                </span>
              </div>
              <div
                aria-hidden="true"
                className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-chart-2"
                  style={{ width: `${Math.max(point.percentage, 0)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function RangeToolbar({
  range,
  granularity,
  onRangeChange,
  onGranularityChange,
}: {
  range: AnalyticsRange
  granularity: AnalyticsGranularity
  onRangeChange: (range: AnalyticsRange) => void
  onGranularityChange: (granularity: AnalyticsGranularity) => void
}) {
  return (
    <Card className="gap-0 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span
            id="analytics-range-label"
            className="text-[11px] font-medium text-muted-foreground"
          >
            Date range
          </span>
          <div
            role="group"
            aria-labelledby="analytics-range-label"
            className="flex flex-wrap gap-1 rounded-lg bg-muted/60 p-1"
          >
            {ANALYTICS_RANGE_OPTIONS.map((option) => (
              <Button
                key={option.value}
                type="button"
                size="xs"
                variant={range === option.value ? "secondary" : "ghost"}
                aria-pressed={range === option.value}
                onClick={() => onRangeChange(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            id="analytics-granularity-label"
            className="text-[11px] font-medium text-muted-foreground"
          >
            Group by
          </span>
          <div
            role="group"
            aria-labelledby="analytics-granularity-label"
            className="flex flex-wrap gap-1 rounded-lg bg-muted/60 p-1"
          >
            {ANALYTICS_GRANULARITY_OPTIONS.map((option) => (
              <Button
                key={option.value}
                type="button"
                size="xs"
                variant={
                  granularity === option.value ? "secondary" : "ghost"
                }
                aria-pressed={granularity === option.value}
                onClick={() => onGranularityChange(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
        Applications are counted by the date you applied. Interviews are
        counted by their scheduled date. Future-dated records are excluded.
      </p>
    </Card>
  )
}

export function AnalyticsView() {
  const hydrated = useHydrated()
  const now = useNow()
  const applications = useTrackora((state) => state.applications)
  const interviews = useTrackora((state) => state.interviews)
  const weekStartsOn = useTrackora((state) => state.preferences.weekStartsOn)
  const loadDemoData = useTrackora((state) => state.loadDemoData)
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()

  const range = parseAnalyticsRange(searchParams?.get("range"))
  const granularity = parseAnalyticsGranularity(
    searchParams?.get("granularity"),
  )

  const data = useMemo(() => {
    if (!now) return null

    return buildAnalyticsData(applications, interviews, {
      range,
      granularity,
      now,
      weekStartsOn,
    })
  }, [
    applications,
    interviews,
    now,
    range,
    granularity,
    weekStartsOn,
  ])

  const updateQuery = useCallback(
    (key: "range" | "granularity", value: string | null) => {
      const params = new URLSearchParams(searchParams?.toString() ?? "")

      if (value === null) {
        params.delete(key)
      } else {
        params.set(key, value)
      }

      const query = params.toString()
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      })
    },
    [pathname, router, searchParams],
  )

  if (!hydrated || !now || !data) {
    return <PageSkeleton cards={4} blocks={2} />
  }

  const hasWorkspaceData =
    applications.length > 0 || interviews.length > 0
  const hasRangeData =
    data.metrics.totalApplications > 0 || data.metrics.interviewsInRange > 0
  const hasApplications = data.metrics.totalApplications > 0
  const funnel = data.funnel
  const topFunnelStage = funnel[funnel.length - 1]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analytics"
        title="See the shape of your search."
        description="A measured view of applications, conversations, and outcomes. Every number comes from the records in this browser."
      />

      {!hasWorkspaceData ? (
        <EmptyState
          icon={BarChart3Icon}
          title="No applications to analyze yet."
          description="Add your first role to start seeing response rates, stage conversion, and the channels that produce conversations."
          action={<AddApplicationDialog />}
          secondaryAction={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                loadDemoData()
                toast.success("Sample workspace loaded", {
                  description:
                    "Fourteen applications and nine interviews are ready to explore.",
                })
              }}
            >
              Load sample workspace
            </Button>
          }
        />
      ) : (
        <>
          <RangeToolbar
            range={range}
            granularity={granularity}
            onRangeChange={(nextRange) =>
              updateQuery(
                "range",
                nextRange === DEFAULT_ANALYTICS_RANGE ? null : nextRange,
              )
            }
            onGranularityChange={(nextGranularity) =>
              updateQuery(
                "granularity",
                nextGranularity === DEFAULT_ANALYTICS_GRANULARITY
                  ? null
                  : nextGranularity,
              )
            }
          />

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <KpiCard
              label="Applications"
              value={formatNumber(data.metrics.totalApplications)}
              detail={`${formatNumber(data.metrics.activeApplications)} still active`}
              icon={BarChart3Icon}
            />
            <KpiCard
              label="Response rate"
              value={`${formatAnalyticsPercentage(data.metrics.responseRate)}%`}
              detail="Applications with a status change after applied"
              icon={GaugeIcon}
            />
            <KpiCard
              label="Interview rate"
              value={`${formatAnalyticsPercentage(data.metrics.interviewRate)}%`}
              detail="Reached interview, technical test, or offer"
              icon={GitMergeIcon}
            />
            <KpiCard
              label="Offer rate"
              value={`${formatAnalyticsPercentage(data.metrics.offerRate)}%`}
              detail="Ever reached an offer"
              icon={CircleCheckBigIcon}
            />
            <KpiCard
              label="Rejection rate"
              value={`${formatAnalyticsPercentage(data.metrics.rejectionRate)}%`}
              detail="Ever reached a rejection"
              icon={CircleXIcon}
            />
            <KpiCard
              label="Avg. first response"
              value={formatAnalyticsDays(data.metrics.averageResponseDays)}
              detail="From applied date to the first status change"
              icon={ChartNoAxesCombinedIcon}
            />
            <KpiCard
              label="Interviews"
              value={formatNumber(data.metrics.interviewsInRange)}
              detail={`${formatNumber(data.metrics.upcomingInterviews)} upcoming`}
              icon={CalendarDaysIcon}
            />
          </div>

          {!hasRangeData ? (
            <EmptyState
              icon={CalendarDaysIcon}
              title="No activity in this range."
              description="There are records in your workspace, but none fall inside the selected dates. Try a wider range or all time."
              action={
                <Button
                  size="sm"
                  onClick={() => updateQuery("range", "all")}
                >
                  Show all time
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid gap-4 lg:grid-cols-12">
                <Card className="min-w-0 gap-0 lg:col-span-8">
                  <div className="flex flex-col gap-2 px-5 pt-5 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h2 className="text-base font-semibold tracking-[-0.01em]">
                        Applications over time
                      </h2>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        {pluralize(
                          data.metrics.totalApplications,
                          "application",
                        )}{" "}
                        and{" "}
                        {pluralize(
                          data.metrics.interviewsInRange,
                          "interview",
                        )}{" "}
                        in this range, grouped{" "}
                        {granularity === "week" ? "weekly" : "monthly"}.
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="size-2 rounded-full bg-chart-1"
                        />
                        Applications
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="size-2 rounded-full bg-chart-3"
                        />
                        Interviews
                      </span>
                    </div>
                  </div>
                  <CardContent className="min-w-0 px-3 pt-4 pb-3 sm:px-4">
                    {data.timeSeries.length === 0 ? (
                      <ChartEmpty
                        title="No activity to plot"
                        description="Add applications or interviews in this range to see the trend."
                      />
                    ) : (
                      <ApplicationsOverTimeChart data={data.timeSeries} />
                    )}
                    <ChartTable
                      caption="Applications and interviews by period"
                      columns={["Period", "Applications", "Interviews"]}
                      rows={data.timeSeries.map((point) => [
                        point.label,
                        point.applications,
                        point.interviews,
                      ])}
                    />
                  </CardContent>
                </Card>

                <Card className="min-w-0 gap-0 lg:col-span-4">
                  <div className="px-5 pt-5">
                    <h2 className="text-base font-semibold tracking-[-0.01em]">
                      Pipeline funnel
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      Applications that ever reached each positive stage.
                      Skipped stages count as reached.
                    </p>
                  </div>
                  <CardContent className="min-w-0 px-3 pt-4 pb-3">
                    {!hasApplications ? (
                      <ChartEmpty
                        icon={GitMergeIcon}
                        title="No applications to funnel"
                        description="The funnel appears when applications fall inside this range."
                      />
                    ) : (
                      <FunnelChart data={funnel} />
                    )}
                    <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
                      {topFunnelStage
                        ? `${pluralize(topFunnelStage.count, "application")} reached ${topFunnelStage.label.toLowerCase()}.`
                        : "No funnel data in this range."}
                    </p>
                    <ChartTable
                      caption="Applications that reached each positive pipeline stage"
                      columns={[
                        "Stage",
                        "Applications",
                        "Conversion",
                      ]}
                      rows={funnel.map((stage) => [
                        stage.label,
                        stage.count,
                        `${formatAnalyticsPercentage(stage.conversionFromPrevious)}%`,
                      ])}
                    />
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-4 lg:grid-cols-12">
                <Card className="min-w-0 gap-0 lg:col-span-5">
                  <div className="px-5 pt-5">
                    <h2 className="text-base font-semibold tracking-[-0.01em]">
                      Current status
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      Where every application in this range stands today.
                      Rejected applications are included.
                    </p>
                  </div>
                  <CardContent className="min-w-0 px-5 pt-4 pb-5">
                    {!hasApplications ? (
                      <ChartEmpty
                        icon={ChartNoAxesCombinedIcon}
                        title="No status distribution"
                        description="Current status appears when applications fall inside this range."
                      />
                    ) : (
                      <>
                        <StatusDistributionChart
                          data={data.statusDistribution}
                        />
                        <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                          {data.statusDistribution.map((point) => (
                            <li
                              key={point.status}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <span className="flex min-w-0 items-center gap-1.5">
                                <span
                                  aria-hidden="true"
                                  className={`size-2 shrink-0 rounded-full ${STATUS_DOT_CLASS[point.status] ?? "bg-muted-foreground"}`}
                                />
                                <span className="truncate">
                                  {point.label}
                                </span>
                              </span>
                              <span className="shrink-0 text-muted-foreground">
                                {point.count} ·{" "}
                                {formatAnalyticsPercentage(
                                  point.percentage,
                                )}
                                %
                              </span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                    <ChartTable
                      caption="Current application status distribution"
                      columns={["Status", "Applications", "Share"]}
                      rows={data.statusDistribution.map((point) => [
                        point.label,
                        point.count,
                        `${formatAnalyticsPercentage(point.percentage)}%`,
                      ])}
                    />
                  </CardContent>
                </Card>

                <Card className="min-w-0 gap-0 lg:col-span-7">
                  <div className="px-5 pt-5">
                    <h2 className="text-base font-semibold tracking-[-0.01em]">
                      Where the roles sit
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      Employment type, work mode, and the sources producing
                      applications in this range.
                    </p>
                  </div>
                  <CardContent className="grid gap-5 px-5 pt-4 pb-5 sm:grid-cols-2">
                    <BreakdownList
                      title="Employment type"
                      points={data.employmentBreakdown}
                      icon={BriefcaseBusinessIcon}
                    />
                    <BreakdownList
                      title="Work mode"
                      points={data.workModeBreakdown}
                      icon={LayersIcon}
                    />
                    <div className="sm:col-span-2">
                      <SourceBreakdown data={data.sourceBreakdown} />
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="gap-0 p-5">
                <h2 className="flex items-center gap-2 text-base font-semibold tracking-[-0.01em]">
                  <SparklesIcon
                    aria-hidden="true"
                    className="size-4 text-primary"
                  />
                  What stands out
                </h2>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {data.insights.map((insight) => (
                    <li
                      key={insight}
                      className="flex items-start gap-2 rounded-lg border border-border/70 bg-muted/20 px-3 py-2.5 text-xs leading-5"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/60"
                      />
                      {insight}
                    </li>
                  ))}
                </ul>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  )
}
