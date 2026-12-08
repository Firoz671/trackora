import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { AnchorHTMLAttributes } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ApplicationsView } from "@/features/applications/applications-view"
import { sortApplications } from "@/lib/applications"
import { createDemoData } from "@/lib/seed"
import { useTrackora } from "@/store/trackora-store"

const nav = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
  pathname: "/applications",
  router: { replace: vi.fn(), push: vi.fn(), prefetch: vi.fn() },
}))

vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
  usePathname: () => nav.pathname,
  useRouter: () => nav.router,
  useSearchParams: () => nav.searchParams,
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

const demo = createDemoData(new Date(2026, 11, 2, 9, 0, 0))

function setDemoState() {
  useTrackora.setState({
    hasHydrated: true,
    applications: demo.applications,
    interviews: demo.interviews,
    profile: demo.profile,
    preferences: demo.preferences,
    initialized: true,
    isDemoData: false,
    storageError: null,
    storageWarning: null,
  })
}

function getTable() {
  return screen.getByRole("table")
}

beforeEach(() => {
  nav.searchParams = new URLSearchParams()
  nav.pathname = "/applications"
  nav.router.replace.mockClear()
  nav.router.push.mockClear()
  setDemoState()
})

afterEach(() => {
  useTrackora.setState({
    hasHydrated: false,
    applications: [],
    interviews: [],
    storageError: null,
    storageWarning: null,
  })
  window.localStorage.clear()
})

describe("applications list", () => {
  it("renders a responsive table with status, applied date, and detail links", () => {
    render(<ApplicationsView />)

    const table = getTable()
    const row = within(table).getByText(/Northstar Labs/).closest("tr")!
    expect(
      within(row).getByRole("link", { name: "Senior Product Designer" }),
    ).toHaveAttribute("href", `/applications/${demo.applications[0]!.id}`)
    expect(within(row).getByText("Applied")).toBeInTheDocument()
    expect(
      screen.getByText("Showing 1–14 of 14 applications"),
    ).toBeInTheDocument()
  })

  it("uses the saved page size preference", () => {
    useTrackora.setState({
      preferences: { ...demo.preferences, pageSize: 10 },
    })
    render(<ApplicationsView />)

    expect(
      screen.getByText("Showing 1–10 of 14 applications"),
    ).toBeInTheDocument()
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument()
  })

  it("filters from URL search params", () => {
    nav.searchParams = new URLSearchParams("status=offer")
    render(<ApplicationsView />)

    const table = getTable()
    expect(within(table).getByText(/Juniper Finance/)).toBeInTheDocument()
    expect(within(table).getByText(/Beacon Works/)).toBeInTheDocument()
    expect(within(table).queryByText(/Northstar Labs/)).not.toBeInTheDocument()
    expect(
      screen.getByText("Showing 1–2 of 2 applications"),
    ).toBeInTheDocument()
  })

  it("searches by company or position from the URL", () => {
    nav.searchParams = new URLSearchParams("q=cobalt")
    render(<ApplicationsView />)

    const table = getTable()
    expect(within(table).getByText(/Cobalt Systems/)).toBeInTheDocument()
    expect(within(table).queryByText(/Northstar Labs/)).not.toBeInTheDocument()
    expect(
      screen.getByText("Showing 1–1 of 1 application"),
    ).toBeInTheDocument()
  })

  it("applies company A–Z sorting from the URL", () => {
    nav.searchParams = new URLSearchParams("sort=company-asc")
    render(<ApplicationsView />)

    const rows = within(getTable()).getAllByRole("row")
    const expectedFirst = sortApplications(demo.applications, "company-asc")[0]!
    expect(rows[1]!.textContent).toContain(expectedFirst.company)
  })

  it("debounces search and writes the query to the URL", async () => {
    const user = userEvent.setup()
    render(<ApplicationsView />)

    await user.type(
      screen.getByRole("searchbox", {
        name: "Search applications by company or position",
      }),
      "cobalt",
    )

    await waitFor(
      () =>
        expect(nav.router.replace).toHaveBeenCalledWith(
          "/applications?q=cobalt",
          { scroll: false },
        ),
      { timeout: 1500 },
    )
  })

  it("writes filter changes to the URL and resets the page", async () => {
    const user = userEvent.setup()
    nav.searchParams = new URLSearchParams("page=2")
    render(<ApplicationsView />)

    await user.selectOptions(
      screen.getByLabelText("Filter by status"),
      "offer",
    )

    await waitFor(() =>
      expect(nav.router.replace).toHaveBeenCalledWith(
        "/applications?status=offer",
        { scroll: false },
      ),
    )
  })

  it("shows a distinct no-results state with a clear-filters action", async () => {
    const user = userEvent.setup()
    nav.searchParams = new URLSearchParams("q=zzzzz")
    render(<ApplicationsView />)

    expect(
      screen.getByText("No applications match these filters"),
    ).toBeInTheDocument()

    await user.click(screen.getAllByRole("button", { name: "Clear filters" })[0]!)

    await waitFor(() =>
      expect(nav.router.replace).toHaveBeenCalledWith("/applications", {
        scroll: false,
      }),
    )
  })

  it("shows the empty state when the workspace has no applications", () => {
    useTrackora.setState({ applications: [], interviews: [] })
    render(<ApplicationsView />)

    expect(screen.getByText("No applications yet")).toBeInTheDocument()
    expect(
      screen.getAllByRole("button", { name: /add application/i }).length,
    ).toBeGreaterThan(0)
  })
})

describe("application CRUD from the list", () => {
  it("adds an application through the shared labelled dialog", async () => {
    const user = userEvent.setup()
    render(<ApplicationsView />)

    const trigger = screen.getByRole("button", { name: "Add application" })
    await user.click(trigger)

    const dialog = await screen.findByRole("dialog", {
      name: "Add an application",
    })
    await user.type(within(dialog).getByLabelText("Company"), "Acme")
    await user.type(within(dialog).getByLabelText("Role"), "Staff Engineer")
    await user.type(within(dialog).getByLabelText("Location"), "Remote")
    await user.click(
      within(dialog).getByRole("button", { name: "Add application" }),
    )

    await waitFor(() =>
      expect(useTrackora.getState().applications).toHaveLength(15),
    )
    expect(
      useTrackora.getState().applications.at(-1),
    ).toMatchObject({
      company: "Acme",
      role: "Staff Engineer",
      location: "Remote",
      status: "applied",
    })
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  }, 15_000)

  it("edits an application and preserves its status history", async () => {
    const user = userEvent.setup()
    render(<ApplicationsView />)

    const original = useTrackora.getState().applications[0]!
    await user.click(
      within(getTable()).getByRole("button", {
        name: `Edit ${original.company} ${original.role}`,
      }),
    )

    const dialog = await screen.findByRole("dialog", {
      name: "Edit application",
    })
    const roleInput = within(dialog).getByLabelText("Role")
    await user.clear(roleInput)
    await user.type(roleInput, "Staff Product Designer")
    await user.click(
      within(dialog).getByRole("button", { name: "Save changes" }),
    )

    await waitFor(() =>
      expect(
        useTrackora
          .getState()
          .applications.find((application) => application.id === original.id)
          ?.role,
      ).toBe("Staff Product Designer"),
    )
    expect(
      useTrackora
        .getState()
        .applications.find((application) => application.id === original.id)
        ?.statusHistory,
    ).toEqual(original.statusHistory)
  })

  it("deletes an application and mentions the interview cascade", async () => {
    const user = userEvent.setup()
    render(<ApplicationsView />)

    const target = demo.applications.find(
      (application) => application.id === "demo-app-03",
    )!
    const linkedInterviews = useTrackora
      .getState()
      .interviews.filter((interview) => interview.applicationId === target.id)

    await user.click(
      within(getTable()).getByRole("button", {
        name: `Delete ${target.company} ${target.role}`,
      }),
    )

    const alert = await screen.findByRole("alertdialog")
    expect(
      within(alert).getByText(/also deletes 1 linked interview/i),
    ).toBeInTheDocument()
    expect(within(alert).getByText(/cannot be undone/i)).toBeInTheDocument()

    await user.click(
      within(alert).getByRole("button", { name: "Delete application" }),
    )

    await waitFor(() =>
      expect(
        useTrackora
          .getState()
          .applications.some((application) => application.id === target.id),
      ).toBe(false),
    )
    expect(
      useTrackora
        .getState()
        .interviews.some(
          (interview) => interview.applicationId === target.id,
        ),
    ).toBe(false)
    expect(linkedInterviews.length).toBeGreaterThan(0)
  })
})
