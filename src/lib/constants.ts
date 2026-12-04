import {
  ACTIVE_STATUSES,
  APPLICATION_STATUSES,
  EMPLOYMENT_TYPES,
  INTERVIEW_TYPES,
  STATUS_ORDER,
  TERMINAL_STATUSES,
  WORK_MODES,
  type ApplicationStatus,
  type EmploymentType,
  type InterviewOutcome,
  type InterviewType,
  type Preferences,
  type Profile,
  type WorkMode,
} from "@/types/domain"

export const SITE_CONFIG = {
  name: "Trackora",
  tagline: "Your career, in control.",
  description:
    "Trackora is a calm, private workspace for managing job applications, interviews, and career momentum.",
  storageKey: "trackora.store.v1",
  storageVersion: 1,
} as const

export const STORAGE_KEY = SITE_CONFIG.storageKey
export const STORAGE_VERSION = SITE_CONFIG.storageVersion
export const STORAGE_BACKUP_KEY = `${STORAGE_KEY}.backup`

export const DEFAULT_PROFILE: Profile = {
  name: "",
  email: "",
  headline: "",
}

export const DEMO_PROFILE: Profile = {
  name: "Alex Morgan",
  email: "alex@example.com",
  headline: "Product designer building thoughtful digital experiences.",
}

export const DEFAULT_PREFERENCES: Preferences = {
  theme: "system",
  defaultView: "list",
  weekStartsOn: 1,
  pageSize: 25,
  demoBannerDismissed: false,
}

export const DASHBOARD_ACTIVITY_WEEKS = 8
export const DASHBOARD_RECENT_APPLICATIONS = 5
export const DASHBOARD_UPCOMING_INTERVIEWS = 4

export interface NavItem {
  label: string
  href: string
  description: string
  icon:
    | "dashboard"
    | "applications"
    | "pipeline"
    | "interviews"
    | "analytics"
    | "settings"
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    href: "/",
    description: "Your job search at a glance",
    icon: "dashboard",
  },
  {
    label: "Applications",
    href: "/applications",
    description: "Every role you are tracking",
    icon: "applications",
  },
  {
    label: "Pipeline",
    href: "/pipeline",
    description: "Move roles through each stage",
    icon: "pipeline",
  },
  {
    label: "Interviews",
    href: "/interviews",
    description: "Upcoming conversations and outcomes",
    icon: "interviews",
  },
  {
    label: "Analytics",
    href: "/analytics",
    description: "Patterns behind your progress",
    icon: "analytics",
  },
]

export const SETTINGS_NAV_ITEM: NavItem = {
  label: "Settings",
  href: "/settings",
  description: "Appearance, data, and workspace preferences",
  icon: "settings",
}

export const ALL_NAV_ITEMS: NavItem[] = [
  ...PRIMARY_NAV_ITEMS,
  SETTINGS_NAV_ITEM,
]

export function getPageMeta(pathname: string): NavItem {
  if (pathname === "/") {
    return PRIMARY_NAV_ITEMS[0]!
  }

  return (
    ALL_NAV_ITEMS.find(
      (item) => item.href !== "/" && pathname.startsWith(item.href),
    ) ?? PRIMARY_NAV_ITEMS[0]!
  )
}

export interface StatusMeta {
  value: ApplicationStatus
  label: string
  shortLabel: string
  description: string
  order: number
  isTerminal: boolean
  accentVar: string
  tintVar: string
  textVar: string
  borderVar: string
}

export const STATUS_META = {
  applied: {
    value: "applied",
    label: "Applied",
    shortLabel: "Applied",
    description: "Application submitted, awaiting a response.",
    order: STATUS_ORDER.applied,
    isTerminal: false,
    accentVar: "--status-applied",
    tintVar: "--status-applied-tint",
    textVar: "--status-applied-text",
    borderVar: "--status-applied-border",
  },
  screening: {
    value: "screening",
    label: "Screening",
    shortLabel: "Screening",
    description: "A recruiter or hiring team is reviewing your profile.",
    order: STATUS_ORDER.screening,
    isTerminal: false,
    accentVar: "--status-screening",
    tintVar: "--status-screening-tint",
    textVar: "--status-screening-text",
    borderVar: "--status-screening-border",
  },
  interview: {
    value: "interview",
    label: "Interview",
    shortLabel: "Interview",
    description: "You are meeting the team and learning more about the role.",
    order: STATUS_ORDER.interview,
    isTerminal: false,
    accentVar: "--status-interview",
    tintVar: "--status-interview-tint",
    textVar: "--status-interview-text",
    borderVar: "--status-interview-border",
  },
  "technical-test": {
    value: "technical-test",
    label: "Technical Test",
    shortLabel: "Technical",
    description: "A practical exercise is in progress or under review.",
    order: STATUS_ORDER["technical-test"],
    isTerminal: false,
    accentVar: "--status-technical",
    tintVar: "--status-technical-tint",
    textVar: "--status-technical-text",
    borderVar: "--status-technical-border",
  },
  offer: {
    value: "offer",
    label: "Offer",
    shortLabel: "Offer",
    description: "An offer has been extended.",
    order: STATUS_ORDER.offer,
    isTerminal: true,
    accentVar: "--status-offer",
    tintVar: "--status-offer-tint",
    textVar: "--status-offer-text",
    borderVar: "--status-offer-border",
  },
  rejected: {
    value: "rejected",
    label: "Rejected",
    shortLabel: "Rejected",
    description: "This application is closed.",
    order: STATUS_ORDER.rejected,
    isTerminal: true,
    accentVar: "--status-rejected",
    tintVar: "--status-rejected-tint",
    textVar: "--status-rejected-text",
    borderVar: "--status-rejected-border",
  },
} as const satisfies Record<ApplicationStatus, StatusMeta>

export const STATUS_OPTIONS = APPLICATION_STATUSES.map(
  (status) => STATUS_META[status],
)

export const ACTIVE_STATUS_META = ACTIVE_STATUSES.map(
  (status) => STATUS_META[status],
)

export const TERMINAL_STATUS_META = TERMINAL_STATUSES.map(
  (status) => STATUS_META[status],
)

export interface LabeledOption<T extends string> {
  value: T
  label: string
}

export const WORK_MODE_META: Record<
  WorkMode,
  LabeledOption<WorkMode> & { description: string }
> = {
  onsite: {
    value: "onsite",
    label: "On-site",
    description: "Working from a company location",
  },
  hybrid: {
    value: "hybrid",
    label: "Hybrid",
    description: "A mix of office and remote work",
  },
  remote: {
    value: "remote",
    label: "Remote",
    description: "Working from anywhere",
  },
}

export const WORK_MODE_OPTIONS = WORK_MODES.map((value) => WORK_MODE_META[value])

export const EMPLOYMENT_TYPE_META: Record<
  EmploymentType,
  LabeledOption<EmploymentType>
> = {
  "full-time": { value: "full-time", label: "Full-time" },
  "part-time": { value: "part-time", label: "Part-time" },
  contract: { value: "contract", label: "Contract" },
  internship: { value: "internship", label: "Internship" },
}

export const EMPLOYMENT_TYPE_OPTIONS = EMPLOYMENT_TYPES.map(
  (value) => EMPLOYMENT_TYPE_META[value],
)

export const INTERVIEW_TYPE_META: Record<
  InterviewType,
  LabeledOption<InterviewType>
> = {
  "phone-screen": { value: "phone-screen", label: "Phone screen" },
  technical: { value: "technical", label: "Technical interview" },
  behavioral: { value: "behavioral", label: "Behavioral interview" },
  panel: { value: "panel", label: "Panel interview" },
  final: { value: "final", label: "Final interview" },
  other: { value: "other", label: "Other" },
}

export const INTERVIEW_OUTCOME_META: Record<
  InterviewOutcome,
  LabeledOption<InterviewOutcome>
> = {
  pending: { value: "pending", label: "Pending" },
  passed: { value: "passed", label: "Passed" },
  failed: { value: "failed", label: "Did not pass" },
  cancelled: { value: "cancelled", label: "Cancelled" },
}

export const INTERVIEW_TYPE_OPTIONS = INTERVIEW_TYPES.map(
  (value) => INTERVIEW_TYPE_META[value],
)

export const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const

export const MAX_TAGS = 10
export const MAX_TAG_LENGTH = 24
