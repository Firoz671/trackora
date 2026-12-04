import { describe, expect, it } from "vitest"

import { DEMO_PROFILE, STORAGE_VERSION } from "@/lib/constants"
import { createDemoData } from "@/lib/seed"
import { parseTrackoraData } from "@/lib/validation"
import { APPLICATION_STATUSES } from "@/types/domain"

const NOW = new Date(2026, 11, 2, 9, 0, 0)

describe("demo seed", () => {
  it("creates the approved sample workspace", () => {
    const demo = createDemoData(NOW)

    expect(demo.schemaVersion).toBe(STORAGE_VERSION)
    expect(demo.applications).toHaveLength(14)
    expect(demo.interviews).toHaveLength(9)
    expect(demo.profile).toEqual(DEMO_PROFILE)
    expect(demo.initialized).toBe(true)
    expect(demo.isDemoData).toBe(true)
  })

  it("passes the full domain schema", () => {
    const demo = createDemoData(NOW)

    expect(() => parseTrackoraData(demo)).not.toThrow()
  })

  it("covers every application status", () => {
    const demo = createDemoData(NOW)

    for (const status of APPLICATION_STATUSES) {
      expect(
        demo.applications.some((application) => application.status === status),
      ).toBe(true)
    }
  })

  it("uses unique, deterministic identifiers and relative timestamps", () => {
    const first = createDemoData(NOW)
    const second = createDemoData(NOW)

    expect(second).toEqual(first)

    const applicationIds = new Set(
      first.applications.map((application) => application.id),
    )
    const interviewIds = new Set(
      first.interviews.map((interview) => interview.id),
    )

    expect(applicationIds.size).toBe(first.applications.length)
    expect(interviewIds.size).toBe(first.interviews.length)

    for (const interview of first.interviews) {
      const scheduledAt = Date.parse(interview.scheduledAt)
      expect(applicationIds.has(interview.applicationId)).toBe(true)
      expect(scheduledAt).not.toBeNaN()

      if (interview.outcome === "pending") {
        expect(scheduledAt).toBeGreaterThan(NOW.getTime())
      } else {
        expect(scheduledAt).toBeLessThan(NOW.getTime())
      }
    }
  })

  it("ends every status history on the current status", () => {
    const demo = createDemoData(NOW)

    for (const application of demo.applications) {
      expect(application.statusHistory.at(-1)?.status).toBe(application.status)
      expect(application.statusHistory.length).toBeGreaterThan(0)
    }
  })
})
