import {
  APPLICATION_STATUSES,
  EMPLOYMENT_TYPES,
  WORK_MODES,
  type Application,
  type ApplicationStatus,
  type EmploymentType,
  type WorkMode,
} from "@/types/domain"

export const APPLICATION_SORTS = [
  "applied-desc",
  "applied-asc",
  "company-asc",
  "updated-desc",
] as const

export type ApplicationSort = (typeof APPLICATION_SORTS)[number]

export const DEFAULT_APPLICATION_SORT: ApplicationSort = "applied-desc"
export const DEFAULT_APPLICATION_PAGE_SIZE = 25

export const APPLICATION_SORT_OPTIONS: {
  value: ApplicationSort
  label: string
}[] = [
  { value: "applied-desc", label: "Newest applied" },
  { value: "applied-asc", label: "Oldest applied" },
  { value: "company-asc", label: "Company A–Z" },
  { value: "updated-desc", label: "Recently updated" },
]

export interface ApplicationListQuery {
  q: string
  status: ApplicationStatus | null
  employmentType: EmploymentType | null
  workMode: WorkMode | null
  sort: ApplicationSort
  page: number
}

export const DEFAULT_APPLICATION_LIST_QUERY: ApplicationListQuery = {
  q: "",
  status: null,
  employmentType: null,
  workMode: null,
  sort: DEFAULT_APPLICATION_SORT,
  page: 1,
}

export interface ApplicationPage {
  items: Application[]
  page: number
  totalPages: number
  total: number
  from: number
  to: number
}

function isApplicationStatus(value: string | null): value is ApplicationStatus {
  return (
    value !== null &&
    (APPLICATION_STATUSES as readonly string[]).includes(value)
  )
}

function isEmploymentType(value: string | null): value is EmploymentType {
  return (
    value !== null && (EMPLOYMENT_TYPES as readonly string[]).includes(value)
  )
}

function isWorkMode(value: string | null): value is WorkMode {
  return value !== null && (WORK_MODES as readonly string[]).includes(value)
}

function isApplicationSort(value: string | null): value is ApplicationSort {
  return (
    value !== null && (APPLICATION_SORTS as readonly string[]).includes(value)
  )
}

export function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .trim()
}

export function matchesApplication(
  application: Application,
  query: ApplicationListQuery,
): boolean {
  if (query.status && application.status !== query.status) return false
  if (
    query.employmentType &&
    application.employmentType !== query.employmentType
  ) {
    return false
  }
  if (query.workMode && application.workMode !== query.workMode) return false

  const search = normalizeSearch(query.q)
  if (!search) return true

  const haystack = normalizeSearch(
    [
      application.company,
      application.role,
      application.location ?? "",
      application.source ?? "",
      ...application.tags,
    ].join(" "),
  )

  return haystack.includes(search)
}

export function filterApplications(
  applications: Application[],
  query: ApplicationListQuery,
): Application[] {
  return applications.filter((application) =>
    matchesApplication(application, query),
  )
}

export function sortApplications(
  applications: Application[],
  sort: ApplicationSort,
): Application[] {
  const sorted = [...applications]

  switch (sort) {
    case "applied-asc":
      sorted.sort(
        (a, b) =>
          a.appliedAt.localeCompare(b.appliedAt) ||
          a.createdAt.localeCompare(b.createdAt) ||
          a.company.localeCompare(b.company),
      )
      break
    case "company-asc":
      sorted.sort(
        (a, b) =>
          a.company.localeCompare(b.company, undefined, {
            sensitivity: "base",
          }) ||
          a.role.localeCompare(b.role, undefined, { sensitivity: "base" }),
      )
      break
    case "updated-desc":
      sorted.sort(
        (a, b) =>
          Date.parse(b.updatedAt) - Date.parse(a.updatedAt) ||
          a.company.localeCompare(b.company, undefined, {
            sensitivity: "base",
          }),
      )
      break
    default:
      sorted.sort(
        (a, b) =>
          b.appliedAt.localeCompare(a.appliedAt) ||
          b.createdAt.localeCompare(a.createdAt) ||
          a.company.localeCompare(b.company),
      )
  }

  return sorted
}

export function selectApplications(
  applications: Application[],
  query: ApplicationListQuery,
): Application[] {
  return sortApplications(filterApplications(applications, query), query.sort)
}

export function paginateApplications(
  applications: Application[],
  page: number,
  pageSize: number = DEFAULT_APPLICATION_PAGE_SIZE,
): ApplicationPage {
  const total = applications.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages)
  const start = (safePage - 1) * pageSize
  const items = applications.slice(start, start + pageSize)

  return {
    items,
    page: safePage,
    totalPages,
    total,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(start + pageSize, total),
  }
}

export function hasActiveFilters(query: ApplicationListQuery): boolean {
  return (
    query.q.trim() !== "" ||
    query.status !== null ||
    query.employmentType !== null ||
    query.workMode !== null ||
    query.sort !== DEFAULT_APPLICATION_SORT
  )
}

export function parseApplicationListQuery(
  searchParams: URLSearchParams,
): ApplicationListQuery {
  const status = searchParams.get("status")
  const employmentType = searchParams.get("type")
  const workMode = searchParams.get("mode")
  const sort = searchParams.get("sort")
  const pageValue = Number(searchParams.get("page"))

  return {
    q: searchParams.get("q")?.trim() ?? "",
    status: isApplicationStatus(status) ? status : null,
    employmentType: isEmploymentType(employmentType) ? employmentType : null,
    workMode: isWorkMode(workMode) ? workMode : null,
    sort: isApplicationSort(sort) ? sort : DEFAULT_APPLICATION_SORT,
    page:
      Number.isInteger(pageValue) && pageValue > 0 ? Math.trunc(pageValue) : 1,
  }
}

export function buildApplicationListQueryString(
  query: ApplicationListQuery,
): string {
  const params = new URLSearchParams()
  const search = query.q.trim()

  if (search) params.set("q", search)
  if (query.status) params.set("status", query.status)
  if (query.employmentType) params.set("type", query.employmentType)
  if (query.workMode) params.set("mode", query.workMode)
  if (query.sort !== DEFAULT_APPLICATION_SORT) {
    params.set("sort", query.sort)
  }
  if (query.page > 1) params.set("page", String(query.page))

  return params.toString()
}
