import { render, screen } from "@testing-library/react"
import { cloneElement, isValidElement, type ReactElement } from "react"
import { describe, expect, it, vi } from "vitest"

import { ChartTable } from "@/features/analytics/chart-table"
import {
  ApplicationsOverTimeChart,
  FunnelChart,
  StatusDistributionChart,
} from "@/features/analytics/analytics-charts"
import type { FunnelStage, StatusDistributionPoint } from "@/types/analytics"

vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>()

  return {
    ...actual,
    ResponsiveContainer: ({
      children,
    }: {
      children: ReactElement<{ width?: number; height?: number }>
    }) =>
      isValidElement(children)
        ? cloneElement(children, { width: 480, height: 260 })
        : null,
  }
})

const timeSeries = [
  {
    date: "2026-01-05",
    label: "Jan 5",
    applications: 3,
    interviews: 1,
  },
  {
    date: "2026-01-12",
    label: "Jan 12",
    applications: 2,
    interviews: 0,
  },
]

const funnel: FunnelStage[] = [
  {
    status: "applied",
    label: "Applied",
    count: 5,
    conversionFromPrevious: 100,
  },
  {
    status: "screening",
    label: "Screening",
    count: 3,
    conversionFromPrevious: 60,
  },
]

const statuses: StatusDistributionPoint[] = [
  {
    status: "applied",
    label: "Applied",
    count: 3,
    percentage: 60,
  },
  {
    status: "offer",
    label: "Offer",
    count: 2,
    percentage: 40,
  },
]

describe("analytics charts", () => {
  it("renders the applications-over-time chart", () => {
    const { container } = render(
      <ApplicationsOverTimeChart data={timeSeries} />,
    )

    expect(container.querySelector("svg")).toBeInTheDocument()
  })

  it("renders the funnel with stage labels", () => {
    render(<FunnelChart data={funnel} />)

    expect(screen.getAllByText("Applied").length).toBeGreaterThan(0)
    expect(screen.getAllByText("Screening").length).toBeGreaterThan(0)
  })

  it("renders the status distribution", () => {
    const { container } = render(
      <StatusDistributionChart data={statuses} />,
    )

    expect(container.querySelector("svg")).toBeInTheDocument()
  })
})

describe("chart table fallback", () => {
  it("exposes the same data as an accessible table", () => {
    render(
      <ChartTable
        caption="Applications by period"
        columns={["Period", "Applications"]}
        rows={[
          ["Jan 5", 3],
          ["Jan 12", 2],
        ]}
      />,
    )

    expect(screen.getByText("View as table")).toBeInTheDocument()
    expect(
      screen.getByRole("table", { name: "Applications by period" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("rowheader", { name: "Jan 5" })).toBeInTheDocument()
    expect(screen.getByRole("cell", { name: "3" })).toBeInTheDocument()
  })
})
