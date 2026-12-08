import { describe, expect, it } from "vitest"

import {
  buildDashboardData,
  getDashboardMetrics,
  getOfferCount,
  getPipelineCounts,
  getRecentApplications,
  getStatusDistribution,
  getUpcomingInterviews,
  getWeeklyActivity,
  hasEverReachedStatus,
} from "@/lib/dashboard"
import { createDemoData } from "@/lib/seed"
import {
  selectApplicationById,
  selectDashboardData,
  selectInterviewsForApplication,
  selectOfferCount,
} from "@/store/selectors"
import { APPLICATION_STATUSES } from "@/types/domain"

const NOW = new Date(2026, 11, 2, 9, 0, 0)
const demo = createDemoData(NOW)

describe("dashboard aggregation", () => {
  it("derives the headline metrics from real records", () => {
    expect(getDashboardMetrics(demo.applications, demo.interviews, NOW)).toEqual(
      {
        totalApplications: 14,
        activeApplications: 10,
        upcomingInterviews: 4,
        offers: 2,
      },
    )
  })

  it("builds eight weeks of activity that account for every application", () => {
    const activity = getWeeklyActivity(demo.applications, NOW, 1)

    expect(activity).toHaveLength(8)
    expect(
      activity.reduce((total, week) => total + week.applications, 0),
    ).toBe(demo.applications.length)
    expect(activity.at(-1)?.weekStart).toBe(
      new Date(2026, 10, 30).toISOString(),
    )
  })

  it("honors the week start preference in weekly activity", () => {
    const sundayActivity = getWeeklyActivity(demo.applications, NOW, 0)

    expect(sundayActivity.at(-1)?.weekStart).toBe(
      new Date(2026, 10, 29).toISOString(),
    )
    expect(
      sundayActivity.reduce((total, week) => total + week.applications, 0),
    ).toBe(demo.applications.length)
  })

  it("distributes every application across all six statuses", () => {
    const distribution = getStatusDistribution(demo.applications)

    expect(distribution.map((point) => point.status)).toEqual([
      ...APPLICATION_STATUSES,
    ])
    expect(distribution.map((point) => point.count)).toEqual([
      3, 3, 2, 2, 2, 2,
    ])
    expect(
      distribution.reduce((total, point) => total + point.percentage, 0),
    ).toBeCloseTo(100, 5)
  })

  it("sorts recent applications by their latest update", () => {
    const recent = getRecentApplications(demo.applications)

    expect(recent).toHaveLength(5)
    expect(recent[0]?.company).toBe("Orbit Systems")

    for (let index = 1; index < recent.length; index += 1) {
      expect(
        Date.parse(recent[index - 1]!.updatedAt),
      ).toBeGreaterThanOrEqual(Date.parse(recent[index]!.updatedAt))
    }
  })

  it("returns only upcoming interviews with their application attached", () => {
    const upcoming = getUpcomingInterviews(
      demo.interviews,
      demo.applications,
      NOW,
      10,
    )

    expect(upcoming).toHaveLength(4)
    expect(upcoming[0]?.application.company).toBe("Lumen Health")

    for (const interview of upcoming) {
      expect(interview.outcome).toBe("pending")
      expect(Date.parse(interview.scheduledAt)).toBeGreaterThanOrEqual(
        NOW.getTime(),
      )
    }
  })

  it("drops interviews whose application no longer exists", () => {
    const target = demo.interviews[0]!
    const applications = demo.applications.filter(
      (application) => application.id !== target.applicationId,
    )

    const upcoming = getUpcomingInterviews(
      demo.interviews,
      applications,
      NOW,
      10,
    )

    expect(upcoming.some((interview) => interview.id === target.id)).toBe(false)
  })

  it("recognises statuses reached earlier in an application's history", () => {
    const rejected = demo.applications.find(
      (application) => application.status === "rejected",
    )
    const offer = demo.applications.find(
      (application) => application.status === "offer",
    )

    expect(rejected).toBeDefined()
    expect(offer).toBeDefined()
    expect(hasEverReachedStatus(rejected!, "screening")).toBe(true)
    expect(hasEverReachedStatus(rejected!, "offer")).toBe(false)
    expect(hasEverReachedStatus(offer!, "offer")).toBe(true)
  })

  it("counts an offer that was reached before a later rejection", () => {
    const base = demo.applications[0]!
    const offerThenRejected = {
      ...base,
      status: "rejected" as const,
      statusHistory: [
        {
          status: "applied" as const,
          changedAt: "2026-10-01T09:00:00.000Z",
          note: null,
        },
        {
          status: "offer" as const,
          changedAt: "2026-10-20T09:00:00.000Z",
          note: null,
        },
        {
          status: "rejected" as const,
          changedAt: "2026-11-01T09:00:00.000Z",
          note: null,
        },
      ],
    }
    const applications = [offerThenRejected]

    expect(hasEverReachedStatus(offerThenRejected, "offer")).toBe(true)
    expect(getOfferCount(applications)).toBe(1)
    expect(getDashboardMetrics(applications, [], NOW).offers).toBe(1)
    expect(selectOfferCount({ applications })).toBe(1)

    const pipeline = getPipelineCounts(applications)
    expect(pipeline.find((entry) => entry.status === "offer")?.count).toBe(0)
    expect(pipeline.find((entry) => entry.status === "rejected")?.count).toBe(1)
  })

  it("exposes the same data through store selectors", () => {
    const data = selectDashboardData(demo, NOW)
    const built = buildDashboardData(
      demo.applications,
      demo.interviews,
      NOW,
    )

    expect(data).toEqual(built)
    expect(selectApplicationById(demo, "demo-app-03")?.company).toBe(
      "Lumen Health",
    )
    expect(
      selectInterviewsForApplication(demo, "demo-app-03").map(
        (interview) => interview.id,
      ),
    ).toEqual(["demo-int-01"])
  })
})
