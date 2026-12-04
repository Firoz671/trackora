import {
  DEFAULT_PREFERENCES,
  DEMO_PROFILE,
} from "@/lib/constants"
import {
  dateAtLocalTime,
  formatDateOnly,
  localDateTimeOffset,
  localDayOffset,
} from "@/lib/dates"
import { trackoraDataSchema } from "@/lib/validation"
import type {
  Application,
  ApplicationStatus,
  EmploymentType,
  Interview,
  InterviewOutcome,
  InterviewType,
  SalaryRange,
  StatusChange,
  TrackoraData,
  WorkMode,
} from "@/types/domain"

const POSITIVE_STAGES: ApplicationStatus[] = [
  "applied",
  "screening",
  "interview",
  "technical-test",
  "offer",
]

interface SeedApplicationDefinition {
  id: string
  company: string
  role: string
  location: string | null
  workMode: WorkMode
  employmentType: EmploymentType
  salary: SalaryRange | null
  status: ApplicationStatus
  appliedDaysAgo: number
  source: string
  jobUrl: string | null
  tags: string[]
  description: string
  notes: string
  history?: ApplicationStatus[]
}

function buildStatusHistory(
  application: SeedApplicationDefinition,
  now: Date,
): StatusChange[] {
  const history =
    application.history ?? POSITIVE_STAGES.slice(0, POSITIVE_STAGES.indexOf(application.status) + 1)
  const appliedDate = localDayOffset(now, -application.appliedDaysAgo)

  return history.map((status, index) => {
    const changedAt = dateAtLocalTime(
      new Date(
        appliedDate.getFullYear(),
        appliedDate.getMonth(),
        appliedDate.getDate() + index * 3,
      ),
      10,
      0,
    )

    return {
      status,
      changedAt: changedAt.toISOString(),
      note:
        status === application.status && index > 0
          ? `Moved to ${status.replace("-", " ")}.`
          : null,
    }
  })
}

const APPLICATION_DEFINITIONS: SeedApplicationDefinition[] = [
  {
    id: "demo-app-01",
    company: "Northstar Labs",
    role: "Senior Product Designer",
    location: "Remote",
    workMode: "remote",
    employmentType: "full-time",
    salary: { min: 139_000, max: 168_000, currency: "USD", period: "year" },
    status: "applied",
    appliedDaysAgo: 4,
    source: "Referral",
    jobUrl: "https://careers.northstarlabs.example/jobs/senior-product-designer",
    tags: ["Design systems", "B2B", "Remote"],
    description:
      "Shape the product experience for a collaborative analytics platform used by operations teams.",
    notes: "A warm introduction came through Maya from the design community.",
  },
  {
    id: "demo-app-02",
    company: "Cobalt Systems",
    role: "Frontend Engineer",
    location: "Berlin, Germany",
    workMode: "hybrid",
    employmentType: "full-time",
    salary: { min: 88_000, max: 104_000, currency: "EUR", period: "year" },
    status: "screening",
    appliedDaysAgo: 9,
    source: "LinkedIn",
    jobUrl: "https://cobalt.example/careers/frontend-engineer",
    tags: ["React", "TypeScript", "Fintech"],
    description:
      "Build clear, resilient workflows for a growing European treasury platform.",
    notes: "Recruiter call completed. The team is looking for strong product sensibilities.",
  },
  {
    id: "demo-app-03",
    company: "Lumen Health",
    role: "Product Engineer",
    location: "Austin, TX",
    workMode: "remote",
    employmentType: "full-time",
    salary: { min: 132_000, max: 156_000, currency: "USD", period: "year" },
    status: "interview",
    appliedDaysAgo: 14,
    source: "Company site",
    jobUrl: "https://lumenhealth.example/careers/product-engineer",
    tags: ["Healthcare", "React", "Accessibility"],
    description:
      "Design and ship patient-facing tools that make complex care plans easier to understand.",
    notes: "The hiring manager emphasized thoughtful product craft and accessibility.",
  },
  {
    id: "demo-app-04",
    company: "Atlas & Co",
    role: "Design Systems Engineer",
    location: "London, UK",
    workMode: "hybrid",
    employmentType: "contract",
    salary: { min: 78_000, max: 92_000, currency: "GBP", period: "year" },
    status: "technical-test",
    appliedDaysAgo: 18,
    source: "Dribbble",
    jobUrl: "https://atlasandco.example/jobs/design-systems-engineer",
    tags: ["Design systems", "Storybook", "Contract"],
    description:
      "Evolve a multi-brand component library used across a portfolio of consumer products.",
    notes: "Take-home exercise submitted. Waiting for the panel review.",
  },
  {
    id: "demo-app-05",
    company: "Juniper Finance",
    role: "Senior Frontend Engineer",
    location: "New York, NY",
    workMode: "onsite",
    employmentType: "full-time",
    salary: { min: 158_000, max: 184_000, currency: "USD", period: "year" },
    status: "offer",
    appliedDaysAgo: 26,
    source: "Referral",
    jobUrl: "https://juniperfinance.example/careers/senior-frontend-engineer",
    tags: ["Frontend", "Platform", "Fintech"],
    description:
      "Lead frontend architecture for a new suite of planning tools for finance teams.",
    notes: "Offer received. Reviewing the equity and start-date details.",
  },
  {
    id: "demo-app-06",
    company: "Meridian Studio",
    role: "Product Designer",
    location: "Copenhagen, Denmark",
    workMode: "hybrid",
    employmentType: "full-time",
    salary: { min: 68_000, max: 82_000, currency: "EUR", period: "year" },
    status: "rejected",
    appliedDaysAgo: 31,
    source: "LinkedIn",
    jobUrl: "https://meridianstudio.example/careers/product-designer",
    tags: ["Product design", "Agency", "Research"],
    history: ["applied", "screening", "rejected"],
    description:
      "Partner with cultural and consumer brands on digital products with a strong point of view.",
    notes: "The team needed a designer with deeper service-design experience.",
  },
  {
    id: "demo-app-07",
    company: "Solstice AI",
    role: "Design Engineer",
    location: "Remote",
    workMode: "remote",
    employmentType: "contract",
    salary: { min: 145_000, max: 175_000, currency: "USD", period: "year" },
    status: "applied",
    appliedDaysAgo: 2,
    source: "Wellfound",
    jobUrl: "https://solstice.example/jobs/design-engineer",
    tags: ["AI", "Prototyping", "Remote"],
    description:
      "Prototype and build interaction patterns for an ambitious AI research workspace.",
    notes: "Portfolio sent with a short note about design-engineering collaboration.",
  },
  {
    id: "demo-app-08",
    company: "Harborline",
    role: "UX Engineer",
    location: "Seattle, WA",
    workMode: "hybrid",
    employmentType: "full-time",
    salary: { min: 124_000, max: 148_000, currency: "USD", period: "year" },
    status: "screening",
    appliedDaysAgo: 7,
    source: "Company site",
    jobUrl: "https://harborline.example/careers/ux-engineer",
    tags: ["UX engineering", "Data visualization", "SaaS"],
    description:
      "Bridge design and engineering for a logistics planning suite used by port operators.",
    notes: "Recruiter screen scheduled. The role is close to the systems work I enjoy.",
  },
  {
    id: "demo-app-09",
    company: "Paper Kite",
    role: "Senior Product Designer",
    location: "Toronto, ON",
    workMode: "remote",
    employmentType: "full-time",
    salary: { min: 112_000, max: 132_000, currency: "CAD", period: "year" },
    status: "interview",
    appliedDaysAgo: 12,
    source: "Referral",
    jobUrl: "https://paperkite.example/careers/senior-product-designer",
    tags: ["Collaboration", "B2B", "Accessibility"],
    description:
      "Own the core document experience for a remote-first creative collaboration tool.",
    notes: "Portfolio review went well. Prepare a short whiteboard exercise for the next round.",
  },
  {
    id: "demo-app-10",
    company: "Verde Commerce",
    role: "Frontend Developer",
    location: "Lisbon, Portugal",
    workMode: "hybrid",
    employmentType: "full-time",
    salary: { min: 52_000, max: 64_000, currency: "EUR", period: "year" },
    status: "technical-test",
    appliedDaysAgo: 21,
    source: "LinkedIn",
    jobUrl: "https://verdecommerce.example/jobs/frontend-developer",
    tags: ["Commerce", "Next.js", "Tailwind"],
    description:
      "Improve a high-traffic storefront experience for independent European brands.",
    notes: "Technical exercise is underway. Focus on performance and responsive behavior.",
  },
  {
    id: "demo-app-11",
    company: "Beacon Works",
    role: "Staff Product Designer",
    location: "Remote",
    workMode: "remote",
    employmentType: "full-time",
    salary: { min: 164_000, max: 192_000, currency: "USD", period: "year" },
    status: "offer",
    appliedDaysAgo: 40,
    source: "Referral",
    jobUrl: "https://beaconworks.example/careers/staff-product-designer",
    tags: ["Design leadership", "Platform", "Remote"],
    description:
      "Guide product direction for a workflow platform serving distributed operations teams.",
    notes: "Offer received. Compare the scope and team structure with Juniper.",
  },
  {
    id: "demo-app-12",
    company: "Copper & Cloud",
    role: "UI Engineer",
    location: "Amsterdam, Netherlands",
    workMode: "remote",
    employmentType: "part-time",
    salary: { min: 60_000, max: 75_000, currency: "EUR", period: "year" },
    status: "rejected",
    appliedDaysAgo: 47,
    source: "Dribbble",
    jobUrl: "https://copperandcloud.example/careers/ui-engineer",
    tags: ["UI engineering", "Design systems", "Part-time"],
    history: ["applied", "rejected"],
    description:
      "Craft polished interface components for a small studio serving climate-tech teams.",
    notes: "The team paused the role during a project transition.",
  },
  {
    id: "demo-app-13",
    company: "Fieldnote",
    role: "Product Design Lead",
    location: "Chicago, IL",
    workMode: "hybrid",
    employmentType: "full-time",
    salary: { min: 142_000, max: 164_000, currency: "USD", period: "year" },
    status: "screening",
    appliedDaysAgo: 6,
    source: "Company site",
    jobUrl: "https://fieldnote.example/jobs/product-design-lead",
    tags: ["Field research", "Leadership", "Civic tech"],
    description:
      "Lead a small design practice building tools that help local teams make better decisions.",
    notes: "Intro call scheduled for next week. Prepare questions about team structure.",
  },
  {
    id: "demo-app-14",
    company: "Orbit Systems",
    role: "Senior Software Engineer",
    location: "Boston, MA",
    workMode: "onsite",
    employmentType: "full-time",
    salary: null,
    status: "applied",
    appliedDaysAgo: 1,
    source: "Hiring event",
    jobUrl: "https://orbitsystems.example/careers/senior-software-engineer",
    tags: ["Engineering", "Developer tools", "On-site"],
    description:
      "Build developer-facing infrastructure for a growing space-data platform.",
    notes: "Met the team at a local hiring event. Salary details still to confirm.",
  },
]

interface SeedInterviewDefinition {
  id: string
  applicationId: string
  type: InterviewType
  dayOffset: number
  hour: number
  minute: number
  durationMinutes: number
  location: string | null
  meetingUrl: string | null
  interviewer: string
  notes: string
  outcome: InterviewOutcome
}

const INTERVIEW_DEFINITIONS: SeedInterviewDefinition[] = [
  {
    id: "demo-int-01",
    applicationId: "demo-app-03",
    type: "technical",
    dayOffset: 2,
    hour: 14,
    minute: 0,
    durationMinutes: 60,
    location: null,
    meetingUrl: "https://meet.example.com/lumen-technical",
    interviewer: "Priya Shah",
    notes: "Pair on a small React exercise and talk through accessibility tradeoffs.",
    outcome: "pending",
  },
  {
    id: "demo-int-02",
    applicationId: "demo-app-09",
    type: "behavioral",
    dayOffset: 4,
    hour: 11,
    minute: 0,
    durationMinutes: 45,
    location: null,
    meetingUrl: "https://meet.example.com/paper-kite-behavioral",
    interviewer: "Daniel Kim",
    notes: "Discuss cross-functional collaboration and a past product challenge.",
    outcome: "pending",
  },
  {
    id: "demo-int-03",
    applicationId: "demo-app-13",
    type: "phone-screen",
    dayOffset: 6,
    hour: 9,
    minute: 30,
    durationMinutes: 30,
    location: null,
    meetingUrl: "https://meet.example.com/fieldnote-intro",
    interviewer: "Rosa Bennett",
    notes: "A first conversation about the role, team, and design practice.",
    outcome: "pending",
  },
  {
    id: "demo-int-04",
    applicationId: "demo-app-10",
    type: "final",
    dayOffset: 7,
    hour: 16,
    minute: 0,
    durationMinutes: 45,
    location: null,
    meetingUrl: "https://meet.example.com/verde-final",
    interviewer: "Tomás Ferreira",
    notes: "Final conversation with the engineering lead.",
    outcome: "pending",
  },
  {
    id: "demo-int-05",
    applicationId: "demo-app-05",
    type: "final",
    dayOffset: -8,
    hour: 13,
    minute: 0,
    durationMinutes: 60,
    location: "Juniper Finance, New York",
    meetingUrl: null,
    interviewer: "Camille Ortiz",
    notes: "Strong conversation about architecture ownership and team growth.",
    outcome: "passed",
  },
  {
    id: "demo-int-06",
    applicationId: "demo-app-04",
    type: "technical",
    dayOffset: -3,
    hour: 15,
    minute: 30,
    durationMinutes: 90,
    location: null,
    meetingUrl: "https://meet.example.com/atlas-technical",
    interviewer: "Evan Wright",
    notes: "Reviewed component API decisions and accessibility patterns.",
    outcome: "passed",
  },
  {
    id: "demo-int-07",
    applicationId: "demo-app-06",
    type: "panel",
    dayOffset: -20,
    hour: 10,
    minute: 0,
    durationMinutes: 75,
    location: "Meridian Studio, Copenhagen",
    meetingUrl: null,
    interviewer: "Sofie Larsen",
    notes: "A thoughtful conversation, but the team chose a more service-led portfolio.",
    outcome: "failed",
  },
  {
    id: "demo-int-08",
    applicationId: "demo-app-11",
    type: "final",
    dayOffset: -28,
    hour: 14,
    minute: 30,
    durationMinutes: 60,
    location: null,
    meetingUrl: "https://meet.example.com/beacon-final",
    interviewer: "Jordan Lee",
    notes: "Aligned on the scope of the design leadership role.",
    outcome: "passed",
  },
  {
    id: "demo-int-09",
    applicationId: "demo-app-12",
    type: "phone-screen",
    dayOffset: -35,
    hour: 11,
    minute: 0,
    durationMinutes: 30,
    location: null,
    meetingUrl: "https://meet.example.com/copper-intro",
    interviewer: "Noah de Vries",
    notes: "The studio paused hiring before the call took place.",
    outcome: "cancelled",
  },
]

export function createDemoData(now = new Date()): TrackoraData {
  const boardOrderByStatus = new Map<ApplicationStatus, number>()

  const applications: Application[] = APPLICATION_DEFINITIONS.map(
    (definition) => {
      const statusHistory = buildStatusHistory(definition, now)
      const createdAt = dateAtLocalTime(
        localDayOffset(now, -definition.appliedDaysAgo),
        8,
        30,
      )
      const lastTransition = statusHistory[statusHistory.length - 1]
      const updatedAt = lastTransition
        ? new Date(Date.parse(lastTransition.changedAt) + 60 * 60 * 1000)
        : new Date(createdAt.getTime() + 2 * 60 * 60 * 1000)
      const boardOrder = boardOrderByStatus.get(definition.status) ?? 0
      boardOrderByStatus.set(definition.status, boardOrder + 1)

      return {
        id: definition.id,
        company: definition.company,
        role: definition.role,
        location: definition.location,
        workMode: definition.workMode,
        employmentType: definition.employmentType,
        salary: definition.salary,
        status: definition.status,
        appliedAt: formatDateOnly(localDayOffset(now, -definition.appliedDaysAgo)),
        jobUrl: definition.jobUrl,
        source: definition.source,
        description: definition.description,
        notes: definition.notes,
        tags: definition.tags,
        boardOrder,
        statusHistory,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
      }
    },
  )

  const interviews: Interview[] = INTERVIEW_DEFINITIONS.map((definition) => {
    const scheduledAt = localDateTimeOffset(
      now,
      definition.dayOffset,
      definition.hour,
      definition.minute,
    )
    const createdAt = new Date(scheduledAt.getTime() - 4 * 24 * 60 * 60 * 1000)
    const updatedAt =
      definition.outcome === "pending"
        ? createdAt
        : new Date(scheduledAt.getTime() + 2 * 60 * 60 * 1000)

    return {
      id: definition.id,
      applicationId: definition.applicationId,
      type: definition.type,
      scheduledAt: scheduledAt.toISOString(),
      durationMinutes: definition.durationMinutes,
      location: definition.location,
      meetingUrl: definition.meetingUrl,
      interviewer: definition.interviewer,
      notes: definition.notes,
      outcome: definition.outcome,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    }
  })

  return trackoraDataSchema.parse({
    schemaVersion: 1,
    applications,
    interviews,
    profile: { ...DEMO_PROFILE },
    preferences: { ...DEFAULT_PREFERENCES },
    initialized: true,
    isDemoData: true,
  })
}
