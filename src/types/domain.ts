export const APPLICATION_STATUSES = [
  "applied",
  "screening",
  "interview",
  "technical-test",
  "offer",
  "rejected",
] as const

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export const ACTIVE_STATUSES = [
  "applied",
  "screening",
  "interview",
  "technical-test",
] as const satisfies readonly ApplicationStatus[]

export const TERMINAL_STATUSES = [
  "offer",
  "rejected",
] as const satisfies readonly ApplicationStatus[]

export const STATUS_ORDER: Record<ApplicationStatus, number> = {
  applied: 0,
  screening: 1,
  interview: 2,
  "technical-test": 3,
  offer: 4,
  rejected: 5,
}

export const WORK_MODES = ["onsite", "hybrid", "remote"] as const
export type WorkMode = (typeof WORK_MODES)[number]

export const EMPLOYMENT_TYPES = [
  "full-time",
  "part-time",
  "contract",
  "internship",
] as const
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number]

export const SALARY_PERIODS = ["year", "month", "hour"] as const
export type SalaryPeriod = (typeof SALARY_PERIODS)[number]

export const INTERVIEW_TYPES = [
  "phone-screen",
  "technical",
  "behavioral",
  "panel",
  "final",
  "other",
] as const
export type InterviewType = (typeof INTERVIEW_TYPES)[number]

export const INTERVIEW_OUTCOMES = [
  "pending",
  "passed",
  "failed",
  "cancelled",
] as const
export type InterviewOutcome = (typeof INTERVIEW_OUTCOMES)[number]

export const THEME_PREFERENCES = ["light", "dark", "system"] as const
export type ThemePreference = (typeof THEME_PREFERENCES)[number]

export const DEFAULT_VIEWS = ["list", "board"] as const
export type DefaultView = (typeof DEFAULT_VIEWS)[number]

export const PAGE_SIZES = [10, 25, 50] as const
export type PageSize = (typeof PAGE_SIZES)[number]

export interface SalaryRange {
  min: number | null
  max: number | null
  currency: string
  period: SalaryPeriod
}

export interface StatusChange {
  status: ApplicationStatus
  /** ISO 8601 timestamp. */
  changedAt: string
  note: string | null
}

/**
 * A job application record. `appliedAt` is a local date-only value in
 * `yyyy-MM-dd` format; audit timestamps are ISO instants.
 */
export interface Application {
  id: string
  company: string
  role: string
  location: string | null
  workMode: WorkMode | null
  employmentType: EmploymentType | null
  salary: SalaryRange | null
  status: ApplicationStatus
  appliedAt: string
  jobUrl: string | null
  source: string | null
  description: string
  notes: string
  tags: string[]
  boardOrder: number
  statusHistory: StatusChange[]
  createdAt: string
  updatedAt: string
}

/** Alias used by feature code that prefers a noun matching the product domain. */
export type JobApplication = Application

export interface Interview {
  id: string
  applicationId: string
  type: InterviewType
  /** ISO 8601 instant, rendered in the user's local timezone. */
  scheduledAt: string
  durationMinutes: number
  location: string | null
  meetingUrl: string | null
  interviewer: string | null
  notes: string
  outcome: InterviewOutcome
  createdAt: string
  updatedAt: string
}

export interface Profile {
  name: string
  email: string
  headline: string
}

export interface Preferences {
  theme: ThemePreference
  defaultView: DefaultView
  /** 0 = Sunday, 1 = Monday. */
  weekStartsOn: 0 | 1
  pageSize: PageSize
  demoBannerDismissed: boolean
}

export interface TrackoraData {
  schemaVersion: 1
  applications: Application[]
  interviews: Interview[]
  profile: Profile
  preferences: Preferences
  initialized: boolean
  isDemoData: boolean
}

export interface ApplicationWithInterviews extends Application {
  interviews: Interview[]
  nextInterview: Interview | null
  interviewCount: number
}

export interface InterviewWithApplication extends Interview {
  application: Application
}

export type ApplicationInput = Omit<
  Application,
  "id" | "createdAt" | "updatedAt" | "statusHistory" | "boardOrder" | "location"
> & {
  /** New applications require a location; persisted records may still be null. */
  location: string
}

export type ApplicationPatch = Partial<
  Pick<
    Application,
    | "company"
    | "role"
    | "location"
    | "workMode"
    | "employmentType"
    | "salary"
    | "jobUrl"
    | "source"
    | "appliedAt"
    | "description"
    | "notes"
    | "tags"
  >
>

export type InterviewInput = Omit<Interview, "id" | "createdAt" | "updatedAt">
export type InterviewPatch = Partial<
  Pick<
    Interview,
    | "type"
    | "scheduledAt"
    | "durationMinutes"
    | "location"
    | "meetingUrl"
    | "interviewer"
    | "notes"
    | "outcome"
  >
>
