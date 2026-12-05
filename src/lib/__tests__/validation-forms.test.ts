import { describe, expect, it } from "vitest"

import {
  applicationFormSchema,
  interviewFormSchema,
  toApplicationInput,
  toApplicationPatch,
  toInterviewInput,
  toInterviewPatch,
  type ApplicationFormValues,
  type InterviewFormValues,
} from "@/lib/validation"

function validApplication(
  overrides: Partial<ApplicationFormValues> = {},
): ApplicationFormValues {
  return {
    company: "Acme",
    role: "Frontend Engineer",
    location: "Remote",
    workMode: "remote",
    employmentType: "full-time",
    status: "applied",
    appliedAt: "2026-01-05",
    jobUrl: "https://example.com/jobs/frontend",
    source: "Referral",
    salaryMin: "100000",
    salaryMax: "120000",
    salaryCurrency: "usd",
    salaryPeriod: "year",
    description: "Build the product.",
    tags: "React, Remote",
    notes: "Warm introduction.",
    ...overrides,
  }
}

function validInterview(
  overrides: Partial<InterviewFormValues> = {},
): InterviewFormValues {
  return {
    applicationId: "app-1",
    type: "technical",
    scheduledAt: "2026-01-10T15:00",
    durationMinutes: "60",
    location: "Office",
    meetingUrl: "https://meet.example.com/acme",
    interviewer: "Sam Rivera",
    notes: "Pairing exercise.",
    outcome: "pending",
    ...overrides,
  }
}

describe("application form schema", () => {
  it("accepts a complete application and normalizes it into store input", () => {
    const values = applicationFormSchema.parse(validApplication())
    const input = toApplicationInput(values)

    expect(input).toMatchObject({
      company: "Acme",
      role: "Frontend Engineer",
      location: "Remote",
      workMode: "remote",
      employmentType: "full-time",
      status: "applied",
      jobUrl: "https://example.com/jobs/frontend",
      source: "Referral",
      salary: {
        min: 100_000,
        max: 120_000,
        currency: "USD",
        period: "year",
      },
      tags: ["React", "Remote"],
    })
  })

  it("requires company, role, and location", () => {
    for (const field of ["company", "role", "location"] as const) {
      const result = applicationFormSchema.safeParse(
        validApplication({ [field]: "   " }),
      )
      expect(result.success).toBe(false)
    }
  })

  it("rejects invalid dates and URLs", () => {
    expect(
      applicationFormSchema.safeParse(
        validApplication({ appliedAt: "2026-02-31" }),
      ).success,
    ).toBe(false)
    expect(
      applicationFormSchema.safeParse(
        validApplication({ jobUrl: "not-a-url" }),
      ).success,
    ).toBe(false)
    expect(
      applicationFormSchema.safeParse(
        validApplication({ jobUrl: "javascript:alert(1)" }),
      ).success,
    ).toBe(false)
  })

  it("validates salary ranges and currency codes", () => {
    expect(
      applicationFormSchema.safeParse(
        validApplication({ salaryMin: "120000", salaryMax: "100000" }),
      ).success,
    ).toBe(false)
    expect(
      applicationFormSchema.safeParse(
        validApplication({ salaryCurrency: "US" }),
      ).success,
    ).toBe(false)
    expect(
      applicationFormSchema.safeParse(
        validApplication({
          salaryMin: "",
          salaryMax: "",
          salaryCurrency: "",
        }),
      ).success,
    ).toBe(true)
  })

  it("rejects duplicate or oversized tags", () => {
    expect(
      applicationFormSchema.safeParse(
        validApplication({ tags: "React, react" }),
      ).success,
    ).toBe(false)
    expect(
      applicationFormSchema.safeParse(
        validApplication({ tags: "x".repeat(25) }),
      ).success,
    ).toBe(false)
    expect(
      applicationFormSchema.safeParse(
        validApplication({
          tags: Array.from({ length: 11 }, (_, index) => `tag-${index}`).join(
            ", ",
          ),
        }),
      ).success,
    ).toBe(false)
  })

  it("builds a patch without status", () => {
    const patch = toApplicationPatch(applicationFormSchema.parse(validApplication()))

    expect(patch).not.toHaveProperty("status")
    expect(patch).not.toHaveProperty("statusHistory")
    expect(patch.company).toBe("Acme")
    expect(patch.salary).toEqual({
      min: 100_000,
      max: 120_000,
      currency: "USD",
      period: "year",
    })
  })

  it("omits an empty salary and optional fields", () => {
    const input = toApplicationInput(
      applicationFormSchema.parse(
        validApplication({
          salaryMin: "",
          salaryMax: "",
          salaryCurrency: "",
          jobUrl: "",
          source: "",
          tags: "",
        }),
      ),
    )

    expect(input.salary).toBeNull()
    expect(input.jobUrl).toBeNull()
    expect(input.source).toBeNull()
    expect(input.tags).toEqual([])
  })
})

describe("interview form schema", () => {
  it("accepts a valid interview and maps it to an ISO instant", () => {
    const values = interviewFormSchema.parse(validInterview())
    const input = toInterviewInput(values)

    expect(input).toMatchObject({
      applicationId: "app-1",
      type: "technical",
      durationMinutes: 60,
      location: "Office",
      meetingUrl: "https://meet.example.com/acme",
      interviewer: "Sam Rivera",
      outcome: "pending",
    })
    expect(input.scheduledAt).toBe(
      new Date("2026-01-10T15:00").toISOString(),
    )
  })

  it("requires an application reference", () => {
    expect(
      interviewFormSchema.safeParse(validInterview({ applicationId: "" }))
        .success,
    ).toBe(false)
  })

  it("rejects invalid datetimes, durations, and meeting URLs", () => {
    expect(
      interviewFormSchema.safeParse(
        validInterview({ scheduledAt: "2026-02-31T10:00" }),
      ).success,
    ).toBe(false)
    expect(
      interviewFormSchema.safeParse(
        validInterview({ durationMinutes: "5" }),
      ).success,
    ).toBe(false)
    expect(
      interviewFormSchema.safeParse(
        validInterview({ durationMinutes: "481" }),
      ).success,
    ).toBe(false)
    expect(
      interviewFormSchema.safeParse(
        validInterview({ meetingUrl: "javascript:alert(1)" }),
      ).success,
    ).toBe(false)
  })

  it("builds a patch without the application reference", () => {
    const patch = toInterviewPatch(
      interviewFormSchema.parse(validInterview({ outcome: "passed" })),
    )

    expect(patch).not.toHaveProperty("applicationId")
    expect(patch.outcome).toBe("passed")
    expect(patch.notes).toBe("Pairing exercise.")
  })
})
