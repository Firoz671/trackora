"use client"

import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  BriefcaseBusinessIcon,
  PencilLineIcon,
  PlusIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"

import { AddApplicationDialog } from "@/components/layout/add-application-dialog"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/page-skeleton"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { DeleteApplicationDialog } from "@/features/applications/delete-application-dialog"
import { ApplicationFormDialog } from "@/features/applications/application-form-dialog"
import { useHydrated } from "@/hooks/use-hydrated"
import { useNow } from "@/hooks/use-now"
import {
  APPLICATION_SORT_OPTIONS,
  DEFAULT_APPLICATION_LIST_QUERY,
  buildApplicationListQueryString,
  hasActiveFilters,
  paginateApplications,
  parseApplicationListQuery,
  selectApplications,
  type ApplicationListQuery,
} from "@/lib/applications"
import {
  EMPLOYMENT_TYPE_META,
  EMPLOYMENT_TYPE_OPTIONS,
  STATUS_OPTIONS,
  WORK_MODE_META,
  WORK_MODE_OPTIONS,
} from "@/lib/constants"
import {
  formatShortDate,
  formatWorkMode,
  getCompanyMonogram,
  pluralize,
} from "@/lib/format"
import { cn } from "@/lib/utils"
import { useTrackora } from "@/store/trackora-store"
import type { Application } from "@/types/domain"

const selectClassName =
  "h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"

function ApplicationRowActions({ application }: { application: Application }) {
  const label = `${application.company} ${application.role}`

  return (
    <div className="flex items-center justify-end gap-0.5">
      <ApplicationFormDialog
        application={application}
        trigger={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Edit ${label}`}
          >
            <PencilLineIcon aria-hidden="true" />
          </Button>
        }
      />
      <DeleteApplicationDialog
        application={application}
        trigger={
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-destructive"
            aria-label={`Delete ${label}`}
          >
            <Trash2Icon aria-hidden="true" />
          </Button>
        }
      />
    </div>
  )
}

function ApplicationCard({ application, now }: { application: Application; now: Date }) {
  return (
    <li className="space-y-3 px-4 py-4">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-[11px] font-semibold tracking-wide text-primary ring-1 ring-primary/10"
        >
          {getCompanyMonogram(application.company)}
        </span>
        <div className="min-w-0 flex-1">
          <Link
            href={`/applications/${application.id}`}
            className="block truncate text-sm font-medium hover:text-primary focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {application.role}
          </Link>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {application.company}
            {application.location ? ` · ${application.location}` : ""}
          </p>
        </div>
        <StatusBadge status={application.status} />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        <span>Applied {formatShortDate(application.appliedAt, now)}</span>
        <span aria-hidden="true">·</span>
        <span>{formatWorkMode(application.workMode)}</span>
        {application.employmentType ? (
          <>
            <span aria-hidden="true">·</span>
            <span>{EMPLOYMENT_TYPE_META[application.employmentType].label}</span>
          </>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2">
        <Link
          href={`/applications/${application.id}`}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          View details
        </Link>
        <ApplicationRowActions application={application} />
      </div>
    </li>
  )
}

export function ApplicationsView() {
  const hydrated = useHydrated()
  const now = useNow()
  const applications = useTrackora((state) => state.applications)
  const pageSize = useTrackora((state) => state.preferences.pageSize)
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  const query = useMemo(
    () => parseApplicationListQuery(new URLSearchParams(searchParams.toString())),
    [searchParams],
  )
  const [searchState, setSearchState] = useState({
    value: query.q,
    urlValue: query.q,
  })
  if (searchState.urlValue !== query.q) {
    setSearchState({ value: query.q, urlValue: query.q })
  }
  const searchInput = searchState.value

  const setQuery = useCallback(
    (next: ApplicationListQuery) => {
      const queryString = buildApplicationListQueryString(next)
      router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
        scroll: false,
      })
    },
    [pathname, router],
  )

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput.trim() === query.q) return
      setQuery({ ...query, q: searchInput, page: 1 })
    }, 300)

    return () => window.clearTimeout(timer)
  }, [query, searchInput, setQuery])

  const pagination = useMemo(
    () =>
      paginateApplications(
        selectApplications(applications, query),
        query.page,
        pageSize,
      ),
    [applications, pageSize, query],
  )

  useEffect(() => {
    if (query.page !== pagination.page) {
      setQuery({ ...query, page: pagination.page })
    }
  }, [pagination.page, query, setQuery])

  const updateFilter = (
    patch: Partial<
      Pick<ApplicationListQuery, "status" | "employmentType" | "workMode" | "sort">
    >,
  ) => {
    setQuery({ ...query, ...patch, page: 1 })
  }

  const clearFilters = () => {
    setSearchState({ value: "", urlValue: DEFAULT_APPLICATION_LIST_QUERY.q })
    setQuery(DEFAULT_APPLICATION_LIST_QUERY)
  }

  if (!hydrated || !now) {
    return <PageSkeleton cards={2} blocks={1} />
  }

  const totalApplications = applications.length
  const filtered = hasActiveFilters(query)
  const isEmpty = totalApplications === 0
  const isNoResults = !isEmpty && pagination.total === 0

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Applications"
        title="Every role, in one clear view."
        description="Search and filter your applications, keep each role current, and open any application for the full story."
        actions={<AddApplicationDialog />}
      />

      {isEmpty ? (
        <Card className="p-5">
          <EmptyState
            icon={BriefcaseBusinessIcon}
            title="No applications yet"
            description="Add the first role you are excited about. You can capture the company, stage, salary, and notes in one focused form."
            action={<AddApplicationDialog />}
          />
        </Card>
      ) : (
        <Card className="gap-0 py-0">
          <div className="space-y-3 border-b border-border/70 p-4">
            <div className="relative">
              <SearchIcon
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Label htmlFor="application-search" className="sr-only">
                Search applications by company or position
              </Label>
              <Input
                id="application-search"
                type="search"
                value={searchInput}
                onChange={(event) =>
                  setSearchState({
                    value: event.target.value,
                    urlValue: query.q,
                  })
                }
                placeholder="Search company or position…"
                className="pl-8"
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
              <div className="min-w-0">
                <Label htmlFor="application-status-filter" className="sr-only">
                  Filter by status
                </Label>
                <select
                  id="application-status-filter"
                  value={query.status ?? ""}
                  onChange={(event) =>
                    updateFilter({
                      status:
                        event.target.value === ""
                          ? null
                          : (event.target.value as ApplicationListQuery["status"]),
                    })
                  }
                  className={selectClassName}
                >
                  <option value="">All statuses</option>
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <Label htmlFor="application-type-filter" className="sr-only">
                  Filter by employment type
                </Label>
                <select
                  id="application-type-filter"
                  value={query.employmentType ?? ""}
                  onChange={(event) =>
                    updateFilter({
                      employmentType:
                        event.target.value === ""
                          ? null
                          : (event.target
                              .value as ApplicationListQuery["employmentType"]),
                    })
                  }
                  className={selectClassName}
                >
                  <option value="">All employment types</option>
                  {EMPLOYMENT_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <Label htmlFor="application-mode-filter" className="sr-only">
                  Filter by work mode
                </Label>
                <select
                  id="application-mode-filter"
                  value={query.workMode ?? ""}
                  onChange={(event) =>
                    updateFilter({
                      workMode:
                        event.target.value === ""
                          ? null
                          : (event.target
                              .value as ApplicationListQuery["workMode"]),
                    })
                  }
                  className={selectClassName}
                >
                  <option value="">All work modes</option>
                  {WORK_MODE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <Label htmlFor="application-sort" className="sr-only">
                  Sort applications
                </Label>
                <select
                  id="application-sort"
                  value={query.sort}
                  onChange={(event) =>
                    updateFilter({
                      sort: event.target
                        .value as ApplicationListQuery["sort"],
                    })
                  }
                  className={selectClassName}
                >
                  {APPLICATION_SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {filtered ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="justify-self-start"
                >
                  <XIcon aria-hidden="true" />
                  Clear filters
                </Button>
              ) : null}
            </div>
          </div>

          {isNoResults ? (
            <div className="p-5">
              <EmptyState
                compact
                icon={SlidersHorizontalIcon}
                title="No applications match these filters"
                description="Try a different search term, or clear the filters to see every role again."
                action={
                  <Button type="button" variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              />
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-4">Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Applied</TableHead>
                      <TableHead>Work mode</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="pr-4 text-right">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagination.items.map((application) => (
                      <TableRow key={application.id}>
                        <TableCell className="max-w-[22rem] pl-4 whitespace-normal">
                          <div className="flex items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-[10px] font-semibold text-primary ring-1 ring-primary/10"
                            >
                              {getCompanyMonogram(application.company)}
                            </span>
                            <div className="min-w-0">
                              <Link
                                href={`/applications/${application.id}`}
                                className="block truncate font-medium hover:text-primary focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                              >
                                {application.role}
                              </Link>
                              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                {application.company}
                                {application.location
                                  ? ` · ${application.location}`
                                  : ""}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={application.status} />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatShortDate(application.appliedAt, now)}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {application.workMode
                            ? WORK_MODE_META[application.workMode].label
                            : "Not set"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {application.employmentType
                            ? EMPLOYMENT_TYPE_META[application.employmentType]
                                .label
                            : "Not set"}
                        </TableCell>
                        <TableCell className="pr-4">
                          <ApplicationRowActions application={application} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <ul className="divide-y divide-border/70 md:hidden">
                {pagination.items.map((application) => (
                  <ApplicationCard
                    key={application.id}
                    application={application}
                    now={now}
                  />
                ))}
              </ul>
            </>
          )}

          <div className="flex flex-col gap-3 border-t border-border/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p
              aria-live="polite"
              className="text-xs text-muted-foreground"
            >
              {pagination.total === 0
                ? "No applications to show"
                : `Showing ${pagination.from}–${pagination.to} of ${pluralize(
                    pagination.total,
                    "application",
                  )}`}
            </p>

            {pagination.totalPages > 1 ? (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() =>
                    setQuery({ ...query, page: pagination.page - 1 })
                  }
                >
                  Previous
                </Button>
                <span className="text-xs text-muted-foreground tabular-nums">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setQuery({ ...query, page: pagination.page + 1 })
                  }
                >
                  Next
                </Button>
              </div>
            ) : null}
          </div>
        </Card>
      )}

      {!isEmpty && pagination.total > 0 ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <PlusIcon aria-hidden="true" className="size-3.5 text-primary" />
          Showing up to {pageSize} roles per page. Search, filters, and sort
          order stay in the URL so you can share or revisit this view.
        </p>
      ) : null}
    </div>
  )
}
