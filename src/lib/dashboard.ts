import { addWeeks, format, subWeeks } from "date-fns"

import {
  ACTIVE_STATUSES,
  APPLICATION_STATUSES,
  type Application,
  type ApplicationStatus,
  type Interview,
} from "@/types/domain"
import type {
  DashboardData,
  DashboardMetrics,
  StatusDistributionPoint,
  UpcomingInterview,
  WeeklyActivityPoint,
} from "@/types/analytics"

import {
  DASHBOARD_ACTIVITY_WEEKS,
  DASHBOARD_RECENT_APPLICATIONS,
  DASHBOARD_UPCOMING_INTERVIEWS,
  STATUS_META,
} from "@/lib/constants"
import {
  isUpcoming,
  parseDateOnly,
  startOfLocalWeek,
} from "@/lib/dates"

export function hasEverReachedStatus(
  application: Application,
  status: ApplicationStatus,
): boolean {
  return (
    application.status === status ||
    application.statusHistory.some((change) => change.status === status)
  )
}

export function getOfferCount(applications: Application[]): number {
  return applications.filter((application) =>
    hasEverReachedStatus(application, "offer"),
  ).length
}

export function getDashboardMetrics(
  applications: Application[],
  interviews: Interview[],
  now: Date,
): DashboardMetrics {
  return {
    totalApplications: applications.length,
    activeApplications: applications.filter((application) =>
      ACTIVE_STATUSES.includes(
        application.status as (typeof ACTIVE_STATUSES)[number],
      ),
    ).length,
    upcomingInterviews: interviews.filter((interview) =>
      isUpcoming(interview.scheduledAt, interview.outcome, now),
    ).length,
    offers: getOfferCount(applications),
  }
}

export function getWeeklyActivity(
  applications: Application[],
  now: Date,
  weekStartsOn: 0 | 1 = 1,
): WeeklyActivityPoint[] {
  const currentWeek = startOfLocalWeek(now, weekStartsOn)
  const firstWeek = subWeeks(currentWeek, DASHBOARD_ACTIVITY_WEEKS - 1)

  return Array.from({ length: DASHBOARD_ACTIVITY_WEEKS }, (_, index) => {
    const weekStart = addWeeks(firstWeek, index)
    const nextWeek = addWeeks(weekStart, 1)
    const applicationsInWeek = applications.filter((application) => {
      const appliedDate = parseDateOnly(application.appliedAt)
      return appliedDate >= weekStart && appliedDate < nextWeek
    })

    return {
      weekStart: weekStart.toISOString(),
      label: format(weekStart, "MMM d"),
      applications: applicationsInWeek.length,
    }
  })
}

export function getStatusDistribution(
  applications: Application[],
): StatusDistributionPoint[] {
  const total = applications.length

  return APPLICATION_STATUSES.map((status) => {
    const count = applications.filter(
      (application) => application.status === status,
    ).length

    return {
      status,
      label: STATUS_META[status].label,
      count,
      percentage: total === 0 ? 0 : Math.round((count / total) * 1000) / 10,
    }
  })
}

export function getRecentApplications(
  applications: Application[],
  limit = DASHBOARD_RECENT_APPLICATIONS,
): Application[] {
  return [...applications]
    .sort((a, b) => {
      const timeDifference =
        Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
      if (timeDifference !== 0) return timeDifference
      return a.company.localeCompare(b.company)
    })
    .slice(0, limit)
}

export function getUpcomingInterviews(
  interviews: Interview[],
  applications: Application[],
  now: Date,
  limit = DASHBOARD_UPCOMING_INTERVIEWS,
): UpcomingInterview[] {
  const applicationsById = new Map(
    applications.map((application) => [application.id, application]),
  )

  return interviews
    .filter(
      (interview) =>
        isUpcoming(interview.scheduledAt, interview.outcome, now) &&
        applicationsById.has(interview.applicationId),
    )
    .sort(
      (a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt),
    )
    .slice(0, limit)
    .map((interview) => ({
      ...interview,
      application: applicationsById.get(interview.applicationId)!,
    }))
}

export function getPipelineCounts(applications: Application[]) {
  return APPLICATION_STATUSES.map((status) => ({
    status,
    label: STATUS_META[status].label,
    count: applications.filter((application) => application.status === status)
      .length,
  }))
}

export function buildDashboardData(
  applications: Application[],
  interviews: Interview[],
  now: Date,
  weekStartsOn: 0 | 1 = 1,
): DashboardData {
  return {
    metrics: getDashboardMetrics(applications, interviews, now),
    weeklyActivity: getWeeklyActivity(applications, now, weekStartsOn),
    statusDistribution: getStatusDistribution(applications),
    recentApplications: getRecentApplications(applications),
    upcomingInterviews: getUpcomingInterviews(
      interviews,
      applications,
      now,
    ),
    pipelineCounts: getPipelineCounts(applications),
  }
}
