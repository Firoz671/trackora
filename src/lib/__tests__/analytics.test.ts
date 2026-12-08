import { describe, expect, it } from "vitest"

import {
  buildAnalyticsData,
  filterApplicationsByRange,
  filterInterviewsByRange,
  getAnalyticsMetrics,
  getAnalyticsTimeSeries,
  getAverageResponseDays,
  getEmploymentBreakdown,
  getFunnel,
  getSourceBreakdown,
  getWorkModeBreakdown,
} from "@/lib/analytics"
import { getOfferCount } from "@/lib/dashboard"
import { formatDateOnly } from "@/lib/dates"
import { createDemoData } from "@/lib/seed"
import type {
  Application,
  ApplicationStatus,
  Interview,
  InterviewOutcome,
  StatusChange,
} from "@/types/domain"

const NOW = new Date(2026, 5, 15, 12, 0, 0)

function statusHistory(
  statuses: ApplicationStatus[],
  start = new Date(2026, 0, 1, 9, 0, 0),
): StatusChange[] {
  return statuses.map((status, index) => ({
    status,
    changedAt: new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + index,
      9,
    ).toISOString(),
    note: null,
  }))
}

function makeApplication({
  id,
  status,
  history,
  appliedAt = "2026-01-01",
  source = "LinkedIn",
  employmentType = "full-time",
  workMode = "remote",
}: {
  id: string
  status: ApplicationStatus
  history: StatusChange[]
  appliedAt?: string
  source?: string | null
  employmentType?: Application["employmentType"]
  workMode?: Application["workMode"]
}): Application {
  return {
    id,
    company: `Company ${id}`,
    role: "Engineer",
    location: "Remote",
    workMode,
    employmentType,
    salary: null,
    status,
    appliedAt,
    jobUrl: null,
    source,
    description: "",
    notes: "",
    tags: [],
    boardOrder: 0,
    statusHistory: history,
    createdAt: "2026-01-01T09:00:00.000Z",
    updatedAt: "2026-01-01T09:00:00.000Z",
  }
}

function makeInterview({
  id,
  applicationId,
  scheduledAt,
  outcome = "pending",
}: {
  id: string
  applicationId: string
  scheduledAt: string
  outcome?: InterviewOutcome
}): Interview {
  return {
    id,
    applicationId,
    type: "technical",
    scheduledAt,
    durationMinutes: 60,
    location: null,
    meetingUrl: null,
    interviewer: null,
    notes: "",
    outcome,
    createdAt: "2026-01-01T09:00:00.000Z",
    updatedAt: "2026-01-01T09:00:00.000Z",
  }
}

const offer = makeApplication({
  id: "offer",
  status: "offer",
  history: statusHistory([
    "applied",
    "screening",
    "interview",
    "technical-test",
    "offer",
  ]),
})
const skippedScreening = makeApplication({
  id: "skipped",
  status: "interview",
  history: statusHistory(["applied", "interview"]),
})
const rejectedAfterScreening = makeApplication({
  id: "rejected",
  status: "rejected",
  history: statusHistory(["applied", "screening", "rejected"]),
})
const noResponse = makeApplication({
  id: "waiting",
  status: "applied",
  history: statusHistory(["applied"]),
})

describe("analytics funnel", () => {
  it("counts applications that ever reached a stage, including skipped stages", () => {
    const funnel = getFunnel([offer, skippedScreening, rejectedAfterScreening])

    expect(funnel.map((stage) => stage.status)).toEqual([
      "applied",
      "screening",
      "interview",
      "technical-test",
      "offer",
    ])
    expect(funnel.map((stage) => stage.count)).toEqual([3, 3, 2, 1, 1])
    expect(funnel[0]?.conversionFromPrevious).toBe(100)
    expect(funnel[1]?.conversionFromPrevious).toBe(100)
    expect(funnel[2]?.conversionFromPrevious).toBeCloseTo(66.7, 1)
    expect(funnel[3]?.conversionFromPrevious).toBe(50)
    expect(funnel[4]?.conversionFromPrevious).toBe(100)
  })

  it("keeps a monotonic funnel when an application skips stages", () => {
    const funnel = getFunnel([skippedScreening])

    expect(funnel.map((stage) => stage.count)).toEqual([1, 1, 1, 0, 0])
  })

  it("excludes rejected applications from positive stages they never reached", () => {
    const funnel = getFunnel([rejectedAfterScreening])

    expect(funnel.map((stage) => stage.count)).toEqual([1, 1, 0, 0, 0])
  })

  it("returns a zero funnel for an empty workspace", () => {
    const funnel = getFunnel([])

    expect(funnel).toHaveLength(5)
    expect(funnel.every((stage) => stage.count === 0)).toBe(true)
    expect(funnel[0]?.conversionFromPrevious).toBe(100)
    expect(funnel.slice(1).every((stage) => stage.conversionFromPrevious === 0)).toBe(
      true,
    )
  })

  it("agrees with the shared offer count", () => {
    const applications = [
      offer,
      skippedScreening,
      rejectedAfterScreening,
      noResponse,
    ]
    const funnelOffer = getFunnel(applications).find(
      (stage) => stage.status === "offer",
    )

    expect(funnelOffer?.count).toBe(getOfferCount(applications))
  })
})

describe("analytics metrics", () => {
  it("derives rates and averages from status history", () => {
    const applications = [
      offer,
      skippedScreening,
      rejectedAfterScreening,
      noResponse,
    ]
    const metrics = getAnalyticsMetrics(applications, [], [], NOW)

    expect(metrics.totalApplications).toBe(4)
    expect(metrics.activeApplications).toBe(2)
    expect(metrics.responseRate).toBe(75)
    expect(metrics.interviewRate).toBe(50)
    expect(metrics.offerRate).toBe(25)
    expect(metrics.rejectionRate).toBe(25)
    expect(metrics.averageResponseDays).toBe(1)
    expect(metrics.averageOfferDays).toBe(4)
  })

  it("returns zero rates and null averages for an empty workspace", () => {
    const metrics = getAnalyticsMetrics([], [], [], NOW)

    expect(metrics).toMatchObject({
      totalApplications: 0,
      activeApplications: 0,
      responseRate: 0,
      interviewRate: 0,
      offerRate: 0,
      rejectionRate: 0,
      averageResponseDays: null,
      averageOfferDays: null,
      interviewsInRange: 0,
      upcomingInterviews: 0,
    })
  })

  it("measures calendar days from the applied date to the first response", () => {
    const sameDay = makeApplication({
      id: "same-day",
      status: "screening",
      appliedAt: "2026-01-01",
      history: [
        { status: "applied", changedAt: "2026-01-01T09:00:00.000Z", note: null },
        {
          status: "screening",
          changedAt: "2026-01-01T17:00:00.000Z",
          note: null,
        },
      ],
    })
    const later = makeApplication({
      id: "later",
      status: "screening",
      appliedAt: "2026-01-01",
      history: [
        { status: "applied", changedAt: "2026-01-01T09:00:00.000Z", note: null },
        {
          status: "screening",
          changedAt: "2026-01-06T09:00:00.000Z",
          note: null,
        },
      ],
    })

    expect(getAverageResponseDays([sameDay, later])).toBe(2.5)
  })

  it("counts only pending future interviews as upcoming", () => {
    const interviews = [
      makeInterview({
        id: "future-pending",
        applicationId: offer.id,
        scheduledAt: new Date(2026, 5, 16, 10).toISOString(),
      }),
      makeInterview({
        id: "future-complete",
        applicationId: offer.id,
        scheduledAt: new Date(2026, 5, 17, 10).toISOString(),
        outcome: "passed",
      }),
      makeInterview({
        id: "past-pending",
        applicationId: offer.id,
        scheduledAt: new Date(2026, 5, 14, 10).toISOString(),
      }),
    ]

    const metrics = getAnalyticsMetrics([offer], interviews, interviews, NOW)
    expect(metrics.upcomingInterviews).toBe(1)
  })
})

describe("analytics ranges", () => {
  const applications = [
    makeApplication({
      id: "recent",
      status: "applied",
      history: statusHistory(["applied"]),
      appliedAt: "2026-06-10",
    }),
    makeApplication({
      id: "ninety",
      status: "applied",
      history: statusHistory(["applied"]),
      appliedAt: "2026-05-01",
    }),
    makeApplication({
      id: "year",
      status: "applied",
      history: statusHistory(["applied"]),
      appliedAt: "2026-01-10",
    }),
    makeApplication({
      id: "older",
      status: "applied",
      history: statusHistory(["applied"]),
      appliedAt: "2025-12-31",
    }),
    makeApplication({
      id: "future",
      status: "applied",
      history: statusHistory(["applied"]),
      appliedAt: "2026-06-20",
    }),
  ]

  it("filters applications by local applied date", () => {
    expect(
      filterApplicationsByRange(applications, "30d", NOW).map(
        (application) => application.id,
      ),
    ).toEqual(["recent"])
    expect(
      filterApplicationsByRange(applications, "90d", NOW).map(
        (application) => application.id,
      ),
    ).toEqual(["recent", "ninety"])
    expect(
      filterApplicationsByRange(applications, "year", NOW).map(
        (application) => application.id,
      ),
    ).toEqual(["recent", "ninety", "year"])
    expect(
      filterApplicationsByRange(applications, "all", NOW).map(
        (application) => application.id,
      ),
    ).toEqual(["recent", "ninety", "year", "older"])
  })

  it("filters interviews by scheduled instant and excludes the future", () => {
    const interviews = [
      makeInterview({
        id: "in-range",
        applicationId: "recent",
        scheduledAt: new Date(2026, 5, 10, 10).toISOString(),
      }),
      makeInterview({
        id: "future",
        applicationId: "recent",
        scheduledAt: new Date(2026, 5, 16, 10).toISOString(),
      }),
      makeInterview({
        id: "old",
        applicationId: "recent",
        scheduledAt: new Date(2026, 0, 1, 10).toISOString(),
      }),
    ]

    expect(
      filterInterviewsByRange(interviews, "30d", NOW).map(
        (interview) => interview.id,
      ),
    ).toEqual(["in-range"])
  })
})

describe("analytics time series", () => {
  const applications = [
    makeApplication({
      id: "a1",
      status: "applied",
      history: statusHistory(["applied"]),
      appliedAt: "2026-02-02",
    }),
    makeApplication({
      id: "a2",
      status: "applied",
      history: statusHistory(["applied"]),
      appliedAt: "2026-02-09",
    }),
    makeApplication({
      id: "a3",
      status: "applied",
      history: statusHistory(["applied"]),
      appliedAt: "2026-02-09",
    }),
  ]
  const interviews = [
    makeInterview({
      id: "i1",
      applicationId: "a1",
      scheduledAt: new Date(2026, 1, 10, 15).toISOString(),
    }),
    makeInterview({
      id: "i2",
      applicationId: "a2",
      scheduledAt: new Date(2026, 1, 11, 15).toISOString(),
    }),
  ]
  const now = new Date(2026, 1, 15, 12)

  it("buckets applications and interviews weekly from the local week start", () => {
    const series = getAnalyticsTimeSeries(
      applications,
      interviews,
      "30d",
      "week",
      now,
      1,
    )

    expect(series).toHaveLength(5)
    expect(series[0]?.date).toBe("2026-01-12")
    expect(series.at(-1)?.date).toBe("2026-02-09")
    expect(series.reduce((sum, point) => sum + point.applications, 0)).toBe(3)
    expect(series.reduce((sum, point) => sum + point.interviews, 0)).toBe(2)
    expect(series.find((point) => point.date === "2026-02-09")).toMatchObject({
      applications: 2,
      interviews: 2,
    })
  })

  it("changes weekly buckets when the week start preference changes", () => {
    const singleApplication = [
      makeApplication({
        id: "week-start",
        status: "applied",
        history: statusHistory(["applied"]),
        appliedAt: "2026-02-09",
      }),
    ]
    const weekStart = new Date(2026, 1, 9, 12)

    const monday = getAnalyticsTimeSeries(
      singleApplication,
      [],
      "all",
      "week",
      weekStart,
      1,
    )
    const sunday = getAnalyticsTimeSeries(
      singleApplication,
      [],
      "all",
      "week",
      weekStart,
      0,
    )

    expect(monday[0]?.date).toBe("2026-02-09")
    expect(sunday[0]?.date).toBe("2026-02-08")
    expect(monday.reduce((sum, point) => sum + point.applications, 0)).toBe(1)
    expect(sunday.reduce((sum, point) => sum + point.applications, 0)).toBe(1)
  })

  it("buckets applications and interviews monthly", () => {
    const series = getAnalyticsTimeSeries(
      applications,
      interviews,
      "90d",
      "month",
      now,
      1,
    )

    expect(series.map((point) => point.date)).toEqual([
      "2025-11-01",
      "2025-12-01",
      "2026-01-01",
      "2026-02-01",
    ])
    expect(series.reduce((sum, point) => sum + point.applications, 0)).toBe(3)
    expect(series.reduce((sum, point) => sum + point.interviews, 0)).toBe(2)
  })

  it("uses local date-only labels", () => {
    const series = getAnalyticsTimeSeries(
      applications,
      interviews,
      "30d",
      "week",
      now,
      1,
    )

    expect(series[0]?.date).toBe(formatDateOnly(new Date(2026, 0, 12)))
  })

  it("returns no buckets when there is no activity", () => {
    expect(
      getAnalyticsTimeSeries([], [], "all", "week", now, 1),
    ).toEqual([])
  })
})

describe("analytics breakdowns", () => {
  it("groups sources case-insensitively, keeps the top six, and rolls up the rest", () => {
    const sources = [
      "LinkedIn",
      "linkedin ",
      "Referral",
      null,
      "",
      "Dribbble",
      "Company site",
      "Wellfound",
      "Handshake",
      "Other board",
    ]
    const applications = sources.map((source, index) =>
      makeApplication({
        id: `source-${index}`,
        status: "applied",
        history: statusHistory(["applied"]),
        source,
      }),
    )

    const breakdown = getSourceBreakdown(applications)

    expect(breakdown).toHaveLength(7)
    expect(breakdown[0]).toMatchObject({ source: "LinkedIn", count: 2 })
    expect(breakdown.at(-1)?.source).toBe("Other")
    expect(breakdown.reduce((sum, point) => sum + point.count, 0)).toBe(
      applications.length,
    )
    expect(
      breakdown.find((point) => point.source === "Unknown")?.count,
    ).toBe(2)
  })

  it("counts employment types and work modes, including unset values", () => {
    const applications = [
      makeApplication({
        id: "one",
        status: "applied",
        history: statusHistory(["applied"]),
        employmentType: "full-time",
        workMode: "remote",
      }),
      makeApplication({
        id: "two",
        status: "applied",
        history: statusHistory(["applied"]),
        employmentType: null,
        workMode: null,
      }),
    ]

    expect(
      getEmploymentBreakdown(applications).find(
        (point) => point.key === "full-time",
      )?.count,
    ).toBe(1)
    expect(
      getEmploymentBreakdown(applications).find(
        (point) => point.key === "not-set",
      )?.count,
    ).toBe(1)
    expect(
      getWorkModeBreakdown(applications).find(
        (point) => point.key === "remote",
      )?.count,
    ).toBe(1)
    expect(
      getWorkModeBreakdown(applications).find(
        (point) => point.key === "not-set",
      )?.count,
    ).toBe(1)
  })
})

describe("analytics aggregate", () => {
  const demo = createDemoData(new Date(2026, 11, 2, 9, 0, 0))

  it("keeps totals consistent across metrics, funnel, status, and time series", () => {
    const data = buildAnalyticsData(demo.applications, demo.interviews, {
      range: "all",
      granularity: "week",
      now: new Date(2026, 11, 2, 9, 0, 0),
      weekStartsOn: 1,
    })

    expect(data.metrics.totalApplications).toBe(demo.applications.length)
    expect(
      data.statusDistribution.reduce(
        (sum, point) => sum + point.count,
        0,
      ),
    ).toBe(data.metrics.totalApplications)
    expect(
      data.timeSeries.reduce(
        (sum, point) => sum + point.applications,
        0,
      ),
    ).toBe(data.metrics.totalApplications)
    expect(
      data.timeSeries.reduce(
        (sum, point) => sum + point.interviews,
        0,
      ),
    ).toBe(data.metrics.interviewsInRange)
    expect(
      data.funnel.find((stage) => stage.status === "offer")?.count,
    ).toBe(getOfferCount(demo.applications))
    expect(data.insights.length).toBeGreaterThan(0)
  })

  it("returns an explicit empty insight when no applications are in range", () => {
    const data = buildAnalyticsData([], [], {
      range: "90d",
      granularity: "week",
      now: NOW,
      weekStartsOn: 1,
    })

    expect(data.insights).toEqual([
      "No applications fall inside this range yet.",
    ])
    expect(data.timeSeries).toEqual([])
    expect(data.funnel.every((stage) => stage.count === 0)).toBe(true)
  })
})
