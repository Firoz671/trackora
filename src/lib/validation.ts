import { z } from "zod"

import {
  APPLICATION_STATUSES,
  DEFAULT_VIEWS,
  EMPLOYMENT_TYPES,
  INTERVIEW_OUTCOMES,
  INTERVIEW_TYPES,
  SALARY_PERIODS,
  THEME_PREFERENCES,
  WORK_MODES,
  type TrackoraData,
} from "@/types/domain"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/
const isoInstantPattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/

export function isValidDateOnly(value: string): boolean {
  if (!dateOnlyPattern.test(value)) return false

  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function isValidIsoInstant(value: string): boolean {
  return isoInstantPattern.test(value) && !Number.isNaN(Date.parse(value))
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:"
  } catch {
    return false
  }
}

export const dateOnlySchema = z
  .string()
  .refine(isValidDateOnly, "Use a valid date in YYYY-MM-DD format.")

export const isoInstantSchema = z
  .string()
  .refine(isValidIsoInstant, "Use a valid ISO 8601 timestamp.")

export const httpUrlSchema = z
  .string()
  .trim()
  .refine(isHttpUrl, "Enter a valid http or https URL.")

export const statusSchema = z.enum(APPLICATION_STATUSES)

export const salarySchema = z
  .object({
    min: z.number().finite().nonnegative().nullable(),
    max: z.number().finite().nonnegative().nullable(),
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, "Use a three-letter currency code."),
    period: z.enum(SALARY_PERIODS),
  })
  .superRefine((salary, context) => {
    if (salary.min !== null && salary.max !== null && salary.max < salary.min) {
      context.addIssue({
        code: "custom",
        path: ["max"],
        message: "Maximum salary must be greater than or equal to minimum.",
      })
    }
  })

export const statusChangeSchema = z.object({
  status: statusSchema,
  changedAt: isoInstantSchema,
  note: z.string().trim().max(500).nullable(),
})

export const applicationSchema = z
  .object({
    id: z.string().trim().min(1).max(120),
    company: z.string().trim().min(1).max(100),
    role: z.string().trim().min(1).max(100),
    location: z.string().trim().max(120).nullable(),
    workMode: z.enum(WORK_MODES).nullable(),
    employmentType: z.enum(EMPLOYMENT_TYPES).nullable(),
    salary: salarySchema.nullable(),
    status: statusSchema,
    appliedAt: dateOnlySchema,
    jobUrl: httpUrlSchema.nullable(),
    source: z.string().trim().max(60).nullable(),
    description: z.string().trim().max(10_000),
    notes: z.string().trim().max(5_000),
    tags: z
      .array(z.string().trim().min(1).max(24))
      .max(10)
      .superRefine((tags, context) => {
        const seen = new Set<string>()
        for (const tag of tags) {
          const normalized = tag.toLocaleLowerCase()
          if (seen.has(normalized)) {
            context.addIssue({
              code: "custom",
              message: "Tags must be unique.",
            })
            return
          }
          seen.add(normalized)
        }
      }),
    boardOrder: z.number().int().nonnegative(),
    statusHistory: z.array(statusChangeSchema).min(1),
    createdAt: isoInstantSchema,
    updatedAt: isoInstantSchema,
  })
  .superRefine((application, context) => {
    const lastChange =
      application.statusHistory[application.statusHistory.length - 1]

    if (lastChange && lastChange.status !== application.status) {
      context.addIssue({
        code: "custom",
        path: ["statusHistory"],
        message: "The latest status history entry must match the current status.",
      })
    }

    for (let index = 1; index < application.statusHistory.length; index += 1) {
      const previous = application.statusHistory[index - 1]
      const current = application.statusHistory[index]

      if (
        previous &&
        current &&
        Date.parse(current.changedAt) < Date.parse(previous.changedAt)
      ) {
        context.addIssue({
          code: "custom",
          path: ["statusHistory", index, "changedAt"],
          message: "Status history must be in chronological order.",
        })
      }
    }
  })

export const interviewSchema = z.object({
  id: z.string().trim().min(1).max(120),
  applicationId: z.string().trim().min(1),
  type: z.enum(INTERVIEW_TYPES),
  scheduledAt: isoInstantSchema,
  durationMinutes: z.number().int().min(15).max(480),
  location: z.string().trim().max(160).nullable(),
  meetingUrl: httpUrlSchema.nullable(),
  interviewer: z.string().trim().max(120).nullable(),
  notes: z.string().trim().max(5_000),
  outcome: z.enum(INTERVIEW_OUTCOMES),
  createdAt: isoInstantSchema,
  updatedAt: isoInstantSchema,
})

export const profileSchema = z.object({
  name: z.string().trim().max(80),
  email: z.union([z.literal(""), z.email().max(120)]),
  headline: z.string().trim().max(120),
})

export const preferencesSchema = z.object({
  theme: z.enum(THEME_PREFERENCES),
  defaultView: z.enum(DEFAULT_VIEWS),
  weekStartsOn: z.union([z.literal(0), z.literal(1)]),
  pageSize: z.union([z.literal(10), z.literal(25), z.literal(50)]),
  demoBannerDismissed: z.boolean(),
})

function addTrackoraIntegrityChecks(
  data: {
    applications: { id: string }[]
    interviews: { id: string; applicationId: string }[]
  },
  context: z.RefinementCtx,
) {
  const applicationIds = new Set<string>()
  for (const [index, application] of data.applications.entries()) {
    if (applicationIds.has(application.id)) {
      context.addIssue({
        code: "custom",
        path: ["applications", index, "id"],
        message: "Application IDs must be unique.",
      })
    }
    applicationIds.add(application.id)
  }

  const interviewIds = new Set<string>()
  for (const [index, interview] of data.interviews.entries()) {
    if (interviewIds.has(interview.id)) {
      context.addIssue({
        code: "custom",
        path: ["interviews", index, "id"],
        message: "Interview IDs must be unique.",
      })
    }
    interviewIds.add(interview.id)

    if (!applicationIds.has(interview.applicationId)) {
      context.addIssue({
        code: "custom",
        path: ["interviews", index, "applicationId"],
        message: "Interview must reference an existing application.",
      })
    }
  }
}

const trackoraFieldsSchema = z.object({
  applications: z.array(applicationSchema),
  interviews: z.array(interviewSchema),
  profile: profileSchema,
  preferences: preferencesSchema,
  initialized: z.boolean(),
  isDemoData: z.boolean(),
})

export const persistedTrackoraSchema = trackoraFieldsSchema.superRefine(
  addTrackoraIntegrityChecks,
)

export const trackoraDataSchema = trackoraFieldsSchema
  .extend({
    schemaVersion: z.literal(1),
  })
  .superRefine(addTrackoraIntegrityChecks)

export function parseTrackoraData(input: unknown): TrackoraData {
  return trackoraDataSchema.parse(input)
}
