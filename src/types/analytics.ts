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
  /** Local date-only value for the start of the bucket. */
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

export interface BreakdownPoint {
  key: string
  label: string
  count: number
  percentage: number
}

export interface AnalyticsMetrics {
  totalApplications: number
  activeApplications: number
  responseRate: number
  interviewRate: number
  offerRate: number
  rejectionRate: number
  averageResponseDays: number | null
  averageOfferDays: number | null
  interviewsInRange: number
  upcomingInterviews: number
}

export interface AnalyticsData {
  metrics: AnalyticsMetrics
  funnel: FunnelStage[]
  timeSeries: TimeSeriesPoint[]
  statusDistribution: StatusDistributionPoint[]
  employmentBreakdown: BreakdownPoint[]
  workModeBreakdown: BreakdownPoint[]
  sourceBreakdown: SourceBreakdownPoint[]
  insights: string[]
}

export type InterviewTypeLabel = Record<InterviewType, string>
