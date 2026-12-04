import { buildDashboardData, getOfferCount, getUpcomingInterviews } from "@/lib/dashboard"
import type {
  Application,
  Interview,
} from "@/types/domain"
import type {
  DashboardData,
  UpcomingInterview,
} from "@/types/analytics"

export interface DashboardSource {
  applications: Application[]
  interviews: Interview[]
}

export function selectApplicationById(
  state: Pick<DashboardSource, "applications">,
  id: string,
): Application | undefined {
  return state.applications.find((application) => application.id === id)
}

export function selectOfferCount(
  state: Pick<DashboardSource, "applications">,
): number {
  return getOfferCount(state.applications)
}

export function selectInterviewsForApplication(
  state: Pick<DashboardSource, "interviews">,
  applicationId: string,
): Interview[] {
  return state.interviews
    .filter((interview) => interview.applicationId === applicationId)
    .sort(
      (a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt),
    )
}

export function selectUpcomingInterviews(
  state: DashboardSource,
  now: Date,
  limit = 4,
): UpcomingInterview[] {
  return getUpcomingInterviews(
    state.interviews,
    state.applications,
    now,
    limit,
  )
}

export function selectDashboardData(
  state: DashboardSource,
  now: Date,
  weekStartsOn: 0 | 1 = 1,
): DashboardData {
  return buildDashboardData(
    state.applications,
    state.interviews,
    now,
    weekStartsOn,
  )
}
