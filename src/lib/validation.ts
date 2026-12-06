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
  type ApplicationInput,
  type ApplicationPatch,
  type InterviewInput,
  type InterviewPatch,
  type TrackoraData,
} from "@/types/domain"

const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/
const isoInstantPattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/
const dateTimeLocalPattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/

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

/** Validates a browser `datetime-local` value without accepting normalized dates. */
export function isValidDateTimeLocal(value: string): boolean {
  const match = dateTimeLocalPattern.exec(value)
  if (!match) return false

  const [, year, month, day, hour, minute] = match.map(Number)
  if (
    year === undefined ||
    month === undefined ||
    day === undefined ||
    hour === undefined ||
    minute === undefined ||
    hour > 23 ||
    minute > 59
  ) {
    return false
  }

  const date = new Date(year, month - 1, day, hour, minute)
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date.getHours() === hour &&
    date.getMinutes() === minute
  )
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:"
  } catch {
    return false
  }
}

export function parseTagInput(value: string): string[] {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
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

export const tagsSchema = z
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
  })

const applicationFields = {
  company: z.string().trim().min(1, "Enter a company.").max(100),
  role: z.string().trim().min(1, "Enter a role.").max(100),
  location: z.string().trim().min(1, "Enter a location.").max(120),
  workMode: z.enum(WORK_MODES).nullable(),
  employmentType: z.enum(EMPLOYMENT_TYPES).nullable(),
  salary: salarySchema.nullable(),
  appliedAt: dateOnlySchema,
  jobUrl: httpUrlSchema.nullable(),
  source: z.string().trim().max(60).nullable(),
  description: z.string().trim().max(10_000),
  notes: z.string().trim().max(5_000),
  tags: tagsSchema,
}

export const applicationInputSchema = z.object({
  ...applicationFields,
  status: statusSchema,
})

export const applicationPatchSchema = z
  .object({
    ...applicationFields,
    location: applicationFields.location.nullable(),
  })
  .partial()

export const applicationSchema = z
  .object({
    id: z.string().trim().min(1).max(120),
    ...applicationFields,
    // Phase II workspaces may contain records without a location. New records
    // are required to provide one through `applicationInputSchema`.
    location: applicationFields.location.nullable(),
    status: statusSchema,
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

export const interviewInputSchema = z.object({
  applicationId: z.string().trim().min(1),
  type: z.enum(INTERVIEW_TYPES),
  scheduledAt: isoInstantSchema,
  durationMinutes: z.number().int().min(15).max(480),
  location: z.string().trim().max(160).nullable(),
  meetingUrl: httpUrlSchema.nullable(),
  interviewer: z.string().trim().max(120).nullable(),
  notes: z.string().trim().max(5_000),
  outcome: z.enum(INTERVIEW_OUTCOMES),
})

export const interviewPatchSchema = interviewInputSchema
  .omit({ applicationId: true })
  .partial()

export const interviewSchema = interviewInputSchema.extend({
  id: z.string().trim().min(1).max(120),
  createdAt: isoInstantSchema,
  updatedAt: isoInstantSchema,
})

export const profileSchema = z.object({
  name: z.string().trim().max(80),
  email: z.union([z.literal(""), z.email().max(120)]),
  headline: z.string().trim().max(120),
})

export const profileFormSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80),
  email: z.union([z.literal(""), z.email().max(120)]),
  headline: z.string().trim().max(120),
})

export type ProfileFormValues = z.infer<typeof profileFormSchema>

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

export const importEnvelopeSchema = z
  .object({
    app: z.literal("trackora"),
    appVersion: z.string().trim().min(1).max(40),
    schemaVersion: z.number().int().nonnegative(),
    exportedAt: isoInstantSchema,
    applications: z.array(applicationSchema),
    interviews: z.array(interviewSchema),
    profile: profileSchema,
    preferences: preferencesSchema,
  })
  .superRefine(addTrackoraIntegrityChecks)

export function parseTrackoraData(input: unknown): TrackoraData {
  return trackoraDataSchema.parse(input)
}

const requiredTextSchema = (max: number, message: string) =>
  z
    .string()
    .max(max)
    .refine((value) => value.trim().length > 0, message)

const optionalHttpUrlField = z
  .string()
  .max(2048)
  .refine(
    (value) => value.trim() === "" || isHttpUrl(value.trim()),
    "Enter a valid http or https URL.",
  )

const optionalNonNegativeNumberField = z
  .string()
  .max(32)
  .refine(
    (value) => value.trim() === "" || /^\d+(\.\d{1,2})?$/.test(value.trim()),
    "Enter a valid non-negative amount.",
  )

export const applicationFormSchema = z
  .object({
    company: requiredTextSchema(100, "Enter a company."),
    role: requiredTextSchema(100, "Enter a role."),
    location: requiredTextSchema(120, "Enter a location."),
    workMode: z.union([z.enum(WORK_MODES), z.literal("")]),
    employmentType: z.union([z.enum(EMPLOYMENT_TYPES), z.literal("")]),
    status: statusSchema,
    appliedAt: dateOnlySchema,
    jobUrl: optionalHttpUrlField,
    source: z.string().max(60),
    salaryMin: optionalNonNegativeNumberField,
    salaryMax: optionalNonNegativeNumberField,
    salaryCurrency: z.string().max(3),
    salaryPeriod: z.enum(SALARY_PERIODS),
    description: z.string().max(10_000),
    tags: z.string().max(500),
    notes: z.string().max(5_000),
  })
  .superRefine((values, context) => {
    const min = values.salaryMin.trim()
    const max = values.salaryMax.trim()

    if (min !== "" || max !== "") {
      if (!/^[A-Za-z]{3}$/.test(values.salaryCurrency.trim())) {
        context.addIssue({
          code: "custom",
          path: ["salaryCurrency"],
          message: "Use a three-letter currency code.",
        })
      }

      if (min !== "" && max !== "" && Number(min) > Number(max)) {
        context.addIssue({
          code: "custom",
          path: ["salaryMax"],
          message: "Maximum salary must be greater than or equal to minimum.",
        })
      }
    }

    const tags = parseTagInput(values.tags)
    if (tags.length > 10) {
      context.addIssue({
        code: "custom",
        path: ["tags"],
        message: "Add up to 10 tags.",
      })
      return
    }

    const seen = new Set<string>()
    for (const tag of tags) {
      if (tag.length > 24) {
        context.addIssue({
          code: "custom",
          path: ["tags"],
          message: "Each tag must be 24 characters or fewer.",
        })
        return
      }

      const normalized = tag.toLocaleLowerCase()
      if (seen.has(normalized)) {
        context.addIssue({
          code: "custom",
          path: ["tags"],
          message: "Tags must be unique.",
        })
        return
      }
      seen.add(normalized)
    }
  })

export type ApplicationFormValues = z.infer<typeof applicationFormSchema>

export function toApplicationInput(
  values: ApplicationFormValues,
): ApplicationInput {
  const min = values.salaryMin.trim()
  const max = values.salaryMax.trim()
  const salary =
    min === "" && max === ""
      ? null
      : {
          min: min === "" ? null : Number(min),
          max: max === "" ? null : Number(max),
          currency: values.salaryCurrency.trim().toUpperCase() || "USD",
          period: values.salaryPeriod,
        }

  return applicationInputSchema.parse({
    company: values.company.trim(),
    role: values.role.trim(),
    location: values.location.trim(),
    workMode: values.workMode === "" ? null : values.workMode,
    employmentType:
      values.employmentType === "" ? null : values.employmentType,
    salary,
    status: values.status,
    appliedAt: values.appliedAt,
    jobUrl: values.jobUrl.trim() || null,
    source: values.source.trim() || null,
    description: values.description.trim(),
    notes: values.notes.trim(),
    tags: parseTagInput(values.tags),
  })
}

export function toApplicationPatch(
  values: ApplicationFormValues,
): ApplicationPatch {
  const input = toApplicationInput(values)

  return applicationPatchSchema.parse({
    company: input.company,
    role: input.role,
    location: input.location,
    workMode: input.workMode,
    employmentType: input.employmentType,
    salary: input.salary,
    appliedAt: input.appliedAt,
    jobUrl: input.jobUrl,
    source: input.source,
    description: input.description,
    notes: input.notes,
    tags: input.tags,
  })
}

export const interviewFormSchema = z.object({
  applicationId: z.string().min(1, "Choose an application."),
  type: z.enum(INTERVIEW_TYPES),
  scheduledAt: z
    .string()
    .refine(isValidDateTimeLocal, "Choose a valid date and time."),
  durationMinutes: z
    .string()
    .refine(
      (value) =>
        /^\d+$/.test(value.trim()) &&
        Number(value) >= 15 &&
        Number(value) <= 480,
      "Duration must be between 15 and 480 minutes.",
    ),
  location: z.string().max(160),
  meetingUrl: optionalHttpUrlField,
  interviewer: z.string().max(120),
  notes: z.string().max(5_000),
  outcome: z.enum(INTERVIEW_OUTCOMES),
})

export type InterviewFormValues = z.infer<typeof interviewFormSchema>

export function toInterviewInput(values: InterviewFormValues): InterviewInput {
  return interviewInputSchema.parse({
    applicationId: values.applicationId,
    type: values.type,
    scheduledAt: new Date(values.scheduledAt).toISOString(),
    durationMinutes: Number(values.durationMinutes),
    location: values.location.trim() || null,
    meetingUrl: values.meetingUrl.trim() || null,
    interviewer: values.interviewer.trim() || null,
    notes: values.notes.trim(),
    outcome: values.outcome,
  })
}

export function toInterviewPatch(
  values: InterviewFormValues,
): InterviewPatch {
  const input = toInterviewInput(values)

  return interviewPatchSchema.parse({
    type: input.type,
    scheduledAt: input.scheduledAt,
    durationMinutes: input.durationMinutes,
    location: input.location,
    meetingUrl: input.meetingUrl,
    interviewer: input.interviewer,
    notes: input.notes,
    outcome: input.outcome,
  })
}
