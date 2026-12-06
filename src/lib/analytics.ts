import {
  addDays,
  addMonths,
  addWeeks,
  differenceInCalendarDays,
  endOfDay,
  format,
  startOfDay,
  startOfMonth,
  startOfYear,
  subDays,
} from "date-fns"

import {
  EMPLOYMENT_TYPE_META,
  STATUS_META,
  WORK_MODE_META,
} from "@/lib/constants"
import {
  getOfferCount,
  getStatusDistribution,
  hasEverReachedStatus,
} from "@/lib/dashboard"
import {
  formatDateOnly,
  isUpcoming,
  parseDateOnly,
  startOfLocalWeek,
} from "@/lib/dates"
import {
  ACTIVE_STATUSES,
  EMPLOYMENT_TYPES,
  STATUS_ORDER,
  WORK_MODES,
  type Application,
  type ApplicationStatus,
  type Interview,
} from "@/types/domain"
import type {
  AnalyticsData,
  AnalyticsMetrics,
  BreakdownPoint,
  FunnelStage,
  SourceBreakdownPoint,
  TimeSeriesPoint,
} from "@/types/analytics"

export const ANALYTICS_RANGES = ["30d", "90d", "year", "all"] as const
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number]
export const DEFAULT_ANALYTICS_RANGE: AnalyticsRange = "90d"

export const ANALYTICS_GRANULARITIES = ["week", "month"] as const
export type AnalyticsGranularity = (typeof ANALYTICS_GRANULARITIES)[number]
export const DEFAULT_ANALYTICS_GRANULARITY: AnalyticsGranularity = "week"

export const ANALYTICS_RANGE_OPTIONS: {
  value: AnalyticsRange
  label: string
}[] = [
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "year", label: "This year" },
  { value: "all", label: "All time" },
]

export const ANALYTICS_GRANULARITY_OPTIONS: {
  value: AnalyticsGranularity
  label: string
}[] = [
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
]

const POSITIVE_FUNNEL_STAGES = [
  "applied",
  "screening",
  "interview",
  "technical-test",
  "offer",
] as const satisfies readonly ApplicationStatus[]

const SOURCE_BREAKDOWN_LIMIT = 6

export function parseAnalyticsRange(
  value: string | null | undefined,
): AnalyticsRange {
  return ANALYTICS_RANGES.includes(value as AnalyticsRange)
    ? (value as AnalyticsRange)
    : DEFAULT_ANALYTICS_RANGE
}

export function parseAnalyticsGranularity(
  value: string | null | undefined,
): AnalyticsGranularity {
  return ANALYTICS_GRANULARITIES.includes(value as AnalyticsGranularity)
    ? (value as AnalyticsGranularity)
    : DEFAULT_ANALYTICS_GRANULARITY
}

export interface AnalyticsWindow {
  /** Local midnight for the first day in the window, or null for all time. */
  start: Date | null
  /** End of the current local day. Future-dated records are excluded. */
  end: Date
}

export function getAnalyticsWindow(
  range: AnalyticsRange,
  now: Date,
): AnalyticsWindow {
  const end = endOfDay(now)

  switch (range) {
    case "30d":
      return { start: startOfDay(subDays(now, 29)), end }
    case "90d":
      return { start: startOfDay(subDays(now, 89)), end }
    case "year":
      return { start: startOfYear(now), end }
    case "all":
      return { start: null, end }
  }
}

function isApplicationInWindow(
  application: Application,
  window: AnalyticsWindow,
): boolean {
  const appliedDate = parseDateOnly(application.appliedAt)
  return (
    (window.start === null || appliedDate >= window.start) &&
    appliedDate <= window.end
  )
}

function isInterviewInWindow(
  interview: Interview,
  window: AnalyticsWindow,
): boolean {
  const scheduledAt = new Date(interview.scheduledAt)
  return (
    (window.start === null || scheduledAt >= window.start) &&
    scheduledAt <= window.end
  )
}

export function filterApplicationsByRange(
  applications: Application[],
  range: AnalyticsRange,
  now: Date,
): Application[] {
  const window = getAnalyticsWindow(range, now)
  return applications.filter((application) =>
    isApplicationInWindow(application, window),
  )
}

export function filterInterviewsByRange(
  interviews: Interview[],
  range: AnalyticsRange,
  now: Date,
): Interview[] {
  const window = getAnalyticsWindow(range, now)
  return interviews.filter((interview) =>
    isInterviewInWindow(interview, window),
  )
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

export function percentage(part: number, total: number): number {
  if (total <= 0) return 0
  return roundToOneDecimal((part / total) * 100)
}

/**
 * Funnel counts are cumulative: an application that skipped straight to a
 * later stage still counts for every earlier positive stage. This keeps the
 * funnel monotonic without inventing status-history entries.
 */
export function getFunnel(applications: Application[]): FunnelStage[] {
  const reachedOrders = applications.map((application) => {
    let highest = -1

    for (const status of POSITIVE_FUNNEL_STAGES) {
      if (hasEverReachedStatus(application, status)) {
        highest = Math.max(highest, STATUS_ORDER[status])
      }
    }

    return highest
  })

  let previousCount = 0

  return POSITIVE_FUNNEL_STAGES.map((status, index) => {
    const count = reachedOrders.filter(
      (order) => order >= STATUS_ORDER[status],
    ).length
    const conversionFromPrevious =
      index === 0
        ? 100
        : previousCount === 0
          ? 0
          : roundToOneDecimal((count / previousCount) * 100)

    previousCount = count

    return {
      status,
      label: STATUS_META[status].label,
      count,
      conversionFromPrevious,
    }
  })
}

function averageDaysToChange(
  applications: Application[],
  findChange: (application: Application) => { changedAt: string } | undefined,
): number | null {
  const dayCounts: number[] = []

  for (const application of applications) {
    const change = findChange(application)
    if (!change) continue

    const days = differenceInCalendarDays(
      new Date(change.changedAt),
      parseDateOnly(application.appliedAt),
    )

    if (days >= 0) {
      dayCounts.push(days)
    }
  }

  if (dayCounts.length === 0) return null

  const total = dayCounts.reduce((sum, days) => sum + days, 0)
  return roundToOneDecimal(total / dayCounts.length)
}

export function getAverageResponseDays(
  applications: Application[],
): number | null {
  return averageDaysToChange(
    applications,
    (application) =>
      application.statusHistory.find((change) => change.status !== "applied"),
  )
}

export function getAverageOfferDays(
  applications: Application[],
): number | null {
  return averageDaysToChange(
    applications,
    (application) =>
      application.statusHistory.find((change) => change.status === "offer"),
  )
}

export function getAnalyticsMetrics(
  applications: Application[],
  interviewsInRange: Interview[],
  allInterviews: Interview[],
  now: Date,
): AnalyticsMetrics {
  const totalApplications = applications.length
  const responded = applications.filter((application) =>
    application.statusHistory.some((change) => change.status !== "applied"),
  ).length
  const interviewed = applications.filter(
    (application) =>
      hasEverReachedStatus(application, "interview") ||
      hasEverReachedStatus(application, "technical-test") ||
      hasEverReachedStatus(application, "offer"),
  ).length
  const offers = getOfferCount(applications)
  const rejected = applications.filter((application) =>
    hasEverReachedStatus(application, "rejected"),
  ).length

  return {
    totalApplications,
    activeApplications: applications.filter((application) =>
      ACTIVE_STATUSES.includes(
        application.status as (typeof ACTIVE_STATUSES)[number],
      ),
    ).length,
    responseRate: percentage(responded, totalApplications),
    interviewRate: percentage(interviewed, totalApplications),
    offerRate: percentage(offers, totalApplications),
    rejectionRate: percentage(rejected, totalApplications),
    averageResponseDays: getAverageResponseDays(applications),
    averageOfferDays: getAverageOfferDays(applications),
    interviewsInRange: interviewsInRange.length,
    upcomingInterviews: allInterviews.filter((interview) =>
      isUpcoming(interview.scheduledAt, interview.outcome, now),
    ).length,
  }
}

function getEarliestActivityDate(
  applications: Application[],
  interviews: Interview[],
): Date | null {
  let earliest: Date | null = null

  for (const application of applications) {
    const date = parseDateOnly(application.appliedAt)
    if (!earliest || date < earliest) earliest = date
  }

  for (const interview of interviews) {
    const date = startOfDay(new Date(interview.scheduledAt))
    if (!earliest || date < earliest) earliest = date
  }

  return earliest
}

export function getAnalyticsTimeSeries(
  applications: Application[],
  interviews: Interview[],
  range: AnalyticsRange,
  granularity: AnalyticsGranularity,
  now: Date,
  weekStartsOn: 0 | 1 = 1,
): TimeSeriesPoint[] {
  if (applications.length === 0 && interviews.length === 0) return []

  const window = getAnalyticsWindow(range, now)
  const firstActivity = getEarliestActivityDate(applications, interviews)
  const firstDate = window.start ?? firstActivity

  if (!firstDate) return []

  const alignedStart =
    granularity === "week"
      ? startOfLocalWeek(firstDate, weekStartsOn)
      : startOfMonth(firstDate)

  const points: TimeSeriesPoint[] = []
  let cursor = alignedStart

  while (cursor <= window.end) {
    const next =
      granularity === "week" ? addWeeks(cursor, 1) : addMonths(cursor, 1)

    const applicationCount = applications.filter((application) => {
      const date = parseDateOnly(application.appliedAt)
      return date >= cursor && date < next
    }).length

    const interviewCount = interviews.filter((interview) => {
      const date = startOfDay(new Date(interview.scheduledAt))
      return date >= cursor && date < next
    }).length

    points.push({
      date: formatDateOnly(cursor),
      label: format(cursor, granularity === "week" ? "MMM d" : "MMM yyyy"),
      applications: applicationCount,
      interviews: interviewCount,
    })

    cursor = next
  }

  return points
}

function buildBreakdown(
  values: { key: string; label: string }[],
  applications: Application[],
  getKey: (application: Application) => string,
): BreakdownPoint[] {
  const total = applications.length

  return values.map(({ key, label }) => {
    const count = applications.filter(
      (application) => getKey(application) === key,
    ).length

    return {
      key,
      label,
      count,
      percentage: percentage(count, total),
    }
  })
}

export function getEmploymentBreakdown(
  applications: Application[],
): BreakdownPoint[] {
  return buildBreakdown(
    [
      ...EMPLOYMENT_TYPES.map((value) => ({
        key: value,
        label: EMPLOYMENT_TYPE_META[value].label,
      })),
      { key: "not-set", label: "Not set" },
    ],
    applications,
    (application) => application.employmentType ?? "not-set",
  )
}

export function getWorkModeBreakdown(
  applications: Application[],
): BreakdownPoint[] {
  return buildBreakdown(
    [
      ...WORK_MODES.map((value) => ({
        key: value,
        label: WORK_MODE_META[value].label,
      })),
      { key: "not-set", label: "Not set" },
    ],
    applications,
    (application) => application.workMode ?? "not-set",
  )
}

export function getSourceBreakdown(
  applications: Application[],
  limit = SOURCE_BREAKDOWN_LIMIT,
): SourceBreakdownPoint[] {
  const total = applications.length
  const groups = new Map<string, { label: string; count: number }>()

  for (const application of applications) {
    const label = application.source?.trim() || "Unknown"
    const key = label.toLocaleLowerCase()
    const current = groups.get(key)

    if (current) {
      current.count += 1
    } else {
      groups.set(key, { label, count: 1 })
    }
  }

  const sorted = [...groups.values()].sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label),
  )
  const top = sorted.slice(0, limit)
  const remainder = sorted.slice(limit)

  const points: SourceBreakdownPoint[] = top.map((group) => ({
    source: group.label,
    count: group.count,
    percentage: percentage(group.count, total),
  }))

  if (remainder.length > 0) {
    const count = remainder.reduce((sum, group) => sum + group.count, 0)
    points.push({
      source: "Other",
      count,
      percentage: percentage(count, total),
    })
  }

  return points
}

export function formatAnalyticsPercentage(value: number): string {
  return Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1)
}

export function formatAnalyticsDays(value: number | null): string {
  if (value === null) return "Not enough data"
  if (Number.isInteger(value)) {
    return `${value.toFixed(0)} ${value === 1 ? "day" : "days"}`
  }
  return `${value.toFixed(1)} days`
}

function getInsights(
  metrics: AnalyticsMetrics,
  sourceBreakdown: SourceBreakdownPoint[],
  interviews: Interview[],
  now: Date,
): string[] {
  if (metrics.totalApplications === 0) {
    return ["No applications fall inside this range yet."]
  }

  const insights = [
    `Your interview rate is ${formatAnalyticsPercentage(metrics.interviewRate)}%.`,
    `Your offer rate is ${formatAnalyticsPercentage(metrics.offerRate)}%.`,
  ]

  if (metrics.averageResponseDays !== null) {
    insights.push(
      `Average time to first response: ${formatAnalyticsDays(metrics.averageResponseDays)}.`,
    )
  }

  const topSource = sourceBreakdown.find((source) => source.source !== "Other")
  if (topSource) {
    insights.push(
      `${topSource.source} produced the most applications (${topSource.count}).`,
    )
  }

  const fourteenDaysFromNow = addDays(now, 14)
  const upcoming = interviews.filter(
    (interview) =>
      isUpcoming(interview.scheduledAt, interview.outcome, now) &&
      Date.parse(interview.scheduledAt) <= fourteenDaysFromNow.getTime(),
  ).length

  if (upcoming > 0) {
    insights.push(
      `You have ${upcoming} ${upcoming === 1 ? "interview" : "interviews"} in the next 14 days.`,
    )
  }

  return insights
}

export interface BuildAnalyticsOptions {
  range: AnalyticsRange
  granularity: AnalyticsGranularity
  now: Date
  weekStartsOn?: 0 | 1
}

export function buildAnalyticsData(
  applications: Application[],
  interviews: Interview[],
  {
    range,
    granularity,
    now,
    weekStartsOn = 1,
  }: BuildAnalyticsOptions,
): AnalyticsData {
  const window = getAnalyticsWindow(range, now)
  const applicationsInRange = applications.filter((application) =>
    isApplicationInWindow(application, window),
  )
  const interviewsInRange = interviews.filter((interview) =>
    isInterviewInWindow(interview, window),
  )
  const metrics = getAnalyticsMetrics(
    applicationsInRange,
    interviewsInRange,
    interviews,
    now,
  )
  const sourceBreakdown = getSourceBreakdown(applicationsInRange)

  return {
    metrics,
    funnel: getFunnel(applicationsInRange),
    timeSeries: getAnalyticsTimeSeries(
      applicationsInRange,
      interviewsInRange,
      range,
      granularity,
      now,
      weekStartsOn,
    ),
    statusDistribution: getStatusDistribution(applicationsInRange),
    employmentBreakdown: getEmploymentBreakdown(applicationsInRange),
    workModeBreakdown: getWorkModeBreakdown(applicationsInRange),
    sourceBreakdown,
    insights: getInsights(metrics, sourceBreakdown, interviews, now),
  }
}
