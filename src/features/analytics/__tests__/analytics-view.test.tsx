import { fireEvent, render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { AnalyticsView } from "@/features/analytics/analytics-view"
import { createDemoData } from "@/lib/seed"
import { useTrackora } from "@/store/trackora-store"

const mocks = vi.hoisted(() => ({
  now: new Date(),
  replace: vi.fn(),
  searchParams: new URLSearchParams(),
}))

vi.mock("next/dynamic", () => ({
  default: () => () => <div data-testid="deferred-chart" />,
}))

vi.mock("next/navigation", () => ({
  usePathname: () => "/analytics",
  useRouter: () => ({ replace: mocks.replace }),
  useSearchParams: () => mocks.searchParams,
}))

vi.mock("@/hooks/use-now", () => ({
  useNow: () => mocks.now,
}))

const demo = createDemoData(mocks.now)

function setWorkspace(
  applications = demo.applications,
  interviews = demo.interviews,
) {
  useTrackora.setState({
    hasHydrated: true,
    applications,
    interviews,
    profile: demo.profile,
    preferences: demo.preferences,
    initialized: true,
    isDemoData: false,
    importBackup: null,
    storageError: null,
    storageWarning: null,
  })
}

beforeEach(() => {
  mocks.replace.mockReset()
  mocks.searchParams = new URLSearchParams()
  setWorkspace()
})

describe("analytics view", () => {
  it("renders one accessible heading, KPI labels, charts, and named controls", () => {
    render(<AnalyticsView />)

    const headings = screen.getAllByRole("heading", { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveAccessibleName(/shape of your search/i)

    for (const label of [
      "Applications",
      "Response rate",
      "Interview rate",
      "Offer rate",
      "Rejection rate",
      "Avg. first response",
      "Interviews",
      "Applications over time",
      "Pipeline funnel",
      "Current status",
      "Where the roles sit",
      "What stands out",
    ]) {
      expect(
        screen.getByText(label, { selector: "p, h2, h3" }),
      ).toBeInTheDocument()
    }

    for (const button of screen.queryAllByRole("button")) {
      expect(button).toHaveAccessibleName()
    }

    expect(screen.getAllByTestId("deferred-chart").length).toBeGreaterThan(0)
    expect(
      screen.getByRole("button", { name: "90 days" }),
    ).toHaveAttribute("aria-pressed", "true")
    expect(
      screen.getByRole("button", { name: "Weekly" }),
    ).toHaveAttribute("aria-pressed", "true")
  })

  it("writes range and granularity changes to the URL", () => {
    render(<AnalyticsView />)

    fireEvent.click(screen.getByRole("button", { name: "30 days" }))
    expect(mocks.replace).toHaveBeenLastCalledWith("/analytics?range=30d", {
      scroll: false,
    })

    fireEvent.click(screen.getByRole("button", { name: "Monthly" }))
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/analytics?granularity=month",
      { scroll: false },
    )
  })

  it("honors range and granularity from the URL", () => {
    mocks.searchParams = new URLSearchParams("range=all&granularity=month")
    render(<AnalyticsView />)

    expect(screen.getByRole("button", { name: "All time" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
    expect(screen.getByRole("button", { name: "Monthly" })).toHaveAttribute(
      "aria-pressed",
      "true",
    )
  })

  it("shows an empty state and can load the sample workspace", () => {
    setWorkspace([], [])
    render(<AnalyticsView />)

    expect(
      screen.getByText("No applications to analyze yet."),
    ).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole("button", { name: "Load sample workspace" }),
    )

    expect(useTrackora.getState().applications).toHaveLength(
      demo.applications.length,
    )
    expect(
      screen.getByRole("heading", { name: "Applications over time" }),
    ).toBeInTheDocument()
  })

  it("explains when a populated workspace has no records in the range", () => {
    const older = {
      ...demo.applications[0]!,
      appliedAt: "2024-01-01",
    }
    setWorkspace([older], [])
    render(<AnalyticsView />)

    expect(screen.getByText("No activity in this range.")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Show all time" }))

    expect(mocks.replace).toHaveBeenLastCalledWith("/analytics?range=all", {
      scroll: false,
    })
  })
})
