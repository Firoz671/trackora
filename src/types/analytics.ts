import type {
  Application,
  ApplicationStatus,
  Interview,
  InterviewType,
} from "./domain"

export interface DashboardMetrics {
  totalApplications: number
  activeApplications: number
  upcomingInterviews: number
  offers: number
}

export interface StatusDistributionPoint {
  status: ApplicationStatus
  label: string
  count: number
  percentage: number
}

export interface WeeklyActivityPoint {
  weekStart: string
  label: string
  applications: number
}

export interface UpcomingInterview extends Interview {
  application: Application
}

export interface DashboardPipelineCount {
  status: ApplicationStatus
  label: string
  count: number
}

export interface DashboardData {
  metrics: DashboardMetrics
  weeklyActivity: WeeklyActivityPoint[]
  statusDistribution: StatusDistributionPoint[]
  recentApplications: Application[]
  upcomingInterviews: UpcomingInterview[]
  pipelineCounts: DashboardPipelineCount[]
}

export interface FunnelStage {
  status: ApplicationStatus
  label: string
  count: number
  conversionFromPrevious: number
}

export interface TimeSeriesPoint {
  date: string
  label: string
  applications: number
  interviews: number
}

export interface SourceBreakdownPoint {
  source: string
  count: number
  percentage: number
}

export type InterviewTypeLabel = Record<InterviewType, string>
