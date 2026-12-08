import { describe, expect, it } from "vitest"

import {
  DEFAULT_APPLICATION_PAGE_SIZE,
  buildApplicationListQueryString,
  filterApplications,
  hasActiveFilters,
  matchesApplication,
  paginateApplications,
  parseApplicationListQuery,
  selectApplications,
  sortApplications,
  type ApplicationListQuery,
} from "@/lib/applications"
import { createDemoData } from "@/lib/seed"

const demo = createDemoData(new Date(2026, 11, 2, 9, 0, 0))
const applications = demo.applications

const baseQuery: ApplicationListQuery = {
  q: "",
  status: null,
  employmentType: null,
  workMode: null,
  sort: "applied-desc",
  page: 1,
}

describe("application list filtering", () => {
  it("matches company, role, location, source, and tags case-insensitively", () => {
    expect(matchesApplication(applications[0]!, { ...baseQuery, q: "northstar" })).toBe(true)
    expect(matchesApplication(applications[0]!, { ...baseQuery, q: "senior product" })).toBe(true)
    expect(matchesApplication(applications[0]!, { ...baseQuery, q: "remote" })).toBe(true)
  })

  it("filters by status, employment type, and work mode", () => {
    const offers = filterApplications(applications, {
      ...baseQuery,
      status: "offer",
    })
    expect(offers).toHaveLength(2)
    expect(offers.every((application) => application.status === "offer")).toBe(true)

    const fullTime = filterApplications(applications, {
      ...baseQuery,
      employmentType: "full-time",
    })
    expect(fullTime.length).toBeGreaterThan(0)
    expect(
      fullTime.every((application) => application.employmentType === "full-time"),
    ).toBe(true)

    const remote = filterApplications(applications, {
      ...baseQuery,
      workMode: "remote",
    })
    expect(remote.length).toBeGreaterThan(0)
    expect(remote.every((application) => application.workMode === "remote")).toBe(
      true,
    )
  })

  it("combines search with filters", () => {
    const results = filterApplications(applications, {
      ...baseQuery,
      q: "designer",
      status: "interview",
    })

    expect(results.length).toBeGreaterThan(0)
    expect(
      results.every(
        (application) =>
          application.status === "interview" &&
          `${application.company} ${application.role}`
            .toLocaleLowerCase()
            .includes("designer"),
      ),
    ).toBe(true)
  })

  it("ignores diacritics while searching", () => {
    const accented = {
      ...applications[0]!,
      company: "Café Étoile",
    }

    expect(matchesApplication(accented, { ...baseQuery, q: "cafe etoile" })).toBe(
      true,
    )
  })
})

describe("application list sorting", () => {
  it("sorts newest and oldest applied", () => {
    const newest = sortApplications(applications, "applied-desc")
    const oldest = sortApplications(applications, "applied-asc")

    expect(
      newest.every(
        (application, index) =>
          index === 0 ||
          newest[index - 1]!.appliedAt >= application.appliedAt,
      ),
    ).toBe(true)
    expect(
      oldest.every(
        (application, index) =>
          index === 0 ||
          oldest[index - 1]!.appliedAt <= application.appliedAt,
      ),
    ).toBe(true)
  })

  it("sorts company A–Z case-insensitively", () => {
    const sorted = sortApplications(applications, "company-asc")

    expect(
      sorted.every(
        (application, index) =>
          index === 0 ||
          sorted[index - 1]!.company.localeCompare(application.company, undefined, {
            sensitivity: "base",
          }) <= 0,
      ),
    ).toBe(true)
  })

  it("sorts recently updated first", () => {
    const sorted = sortApplications(applications, "updated-desc")

    expect(
      sorted.every(
        (application, index) =>
          index === 0 ||
          Date.parse(sorted[index - 1]!.updatedAt) >=
            Date.parse(application.updatedAt),
      ),
    ).toBe(true)
  })

  it("selects with filters and sort together without mutating the source", () => {
    const source = [...applications]
    const selected = selectApplications(applications, {
      ...baseQuery,
      status: "offer",
      sort: "company-asc",
    })

    expect(selected.map((application) => application.company)).toEqual(
      [...selected]
        .sort((a, b) => a.company.localeCompare(b.company))
        .map((application) => application.company),
    )
    expect(applications).toEqual(source)
  })
})

describe("application pagination", () => {
  it("defaults to 25 items per page and clamps pages", () => {
    expect(DEFAULT_APPLICATION_PAGE_SIZE).toBe(25)

    const first = paginateApplications(applications, 1)
    expect(first.items).toHaveLength(applications.length)
    expect(first.total).toBe(applications.length)
    expect(first.totalPages).toBe(1)
    expect(first.from).toBe(1)
    expect(first.to).toBe(applications.length)

    const secondPage = paginateApplications(applications, 2, 10)
    expect(secondPage.items).toHaveLength(4)
    expect(secondPage.page).toBe(2)
    expect(secondPage.from).toBe(11)
    expect(secondPage.to).toBe(14)

    const last = paginateApplications(applications, 99, 10)
    expect(last.page).toBe(2)
    expect(last.items.length).toBeGreaterThan(0)

    const empty = paginateApplications([], 1)
    expect(empty).toMatchObject({
      items: [],
      page: 1,
      totalPages: 1,
      total: 0,
      from: 0,
      to: 0,
    })
  })
})

describe("application list URL state", () => {
  it("parses valid params and ignores invalid values", () => {
    const parsed = parseApplicationListQuery(
      new URLSearchParams(
        "q=designer&status=interview&type=full-time&mode=remote&sort=company-asc&page=2",
      ),
    )

    expect(parsed).toEqual({
      q: "designer",
      status: "interview",
      employmentType: "full-time",
      workMode: "remote",
      sort: "company-asc",
      page: 2,
    })

    const invalid = parseApplicationListQuery(
      new URLSearchParams("status=nope&type=nope&mode=nope&sort=nope&page=-3"),
    )
    expect(invalid).toEqual({
      q: "",
      status: null,
      employmentType: null,
      workMode: null,
      sort: "applied-desc",
      page: 1,
    })
  })

  it("builds only non-default params", () => {
    expect(buildApplicationListQueryString(baseQuery)).toBe("")
    expect(
      buildApplicationListQueryString({
        q: "  designer  ",
        status: "offer",
        employmentType: "full-time",
        workMode: "remote",
        sort: "updated-desc",
        page: 3,
      }),
    ).toBe("q=designer&status=offer&type=full-time&mode=remote&sort=updated-desc&page=3")
  })

  it("detects active filters but not pagination alone", () => {
    expect(hasActiveFilters(baseQuery)).toBe(false)
    expect(hasActiveFilters({ ...baseQuery, page: 2 })).toBe(false)
    expect(hasActiveFilters({ ...baseQuery, q: "x" })).toBe(true)
    expect(hasActiveFilters({ ...baseQuery, status: "offer" })).toBe(true)
    expect(hasActiveFilters({ ...baseQuery, sort: "company-asc" })).toBe(true)
  })
})
