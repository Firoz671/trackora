import { buildDashboardData, getOfferCount, getUpcomingInterviews } from "@/lib/dashboard"
import type {
  Application,
  Interview,
  InterviewWithApplication,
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

function mapInterviewsToApplications(
  interviews: Interview[],
  applications: Application[],
): InterviewWithApplication[] {
  const applicationsById = new Map(
    applications.map((application) => [application.id, application]),
  )

  return interviews
    .filter((interview) => applicationsById.has(interview.applicationId))
    .map((interview) => ({
      ...interview,
      application: applicationsById.get(interview.applicationId)!,
    }))
}

/** Past interviews still awaiting an outcome, newest first. */
export function selectInterviewsNeedingOutcome(
  state: DashboardSource,
  now: Date,
): InterviewWithApplication[] {
  return mapInterviewsToApplications(
    state.interviews.filter(
      (interview) =>
        interview.outcome === "pending" &&
        Date.parse(interview.scheduledAt) < now.getTime(),
    ),
    state.applications,
  ).sort((a, b) => Date.parse(b.scheduledAt) - Date.parse(a.scheduledAt))
}

/** Interviews with a recorded outcome, newest first. */
export function selectCompletedInterviews(
  state: DashboardSource,
): InterviewWithApplication[] {
  return mapInterviewsToApplications(
    state.interviews.filter((interview) => interview.outcome !== "pending"),
    state.applications,
  ).sort((a, b) => Date.parse(b.scheduledAt) - Date.parse(a.scheduledAt))
}

/** The soonest upcoming interview per application. */
export function selectNextInterviewByApplication(
  state: DashboardSource,
  now: Date,
): Map<string, Interview> {
  const nextByApplication = new Map<string, Interview>()

  for (const interview of state.interviews) {
    if (
      interview.outcome !== "pending" ||
      Date.parse(interview.scheduledAt) < now.getTime()
    ) {
      continue
    }

    const current = nextByApplication.get(interview.applicationId)
    if (
      !current ||
      Date.parse(interview.scheduledAt) < Date.parse(current.scheduledAt)
    ) {
      nextByApplication.set(interview.applicationId, interview)
    }
  }

  return nextByApplication
}
