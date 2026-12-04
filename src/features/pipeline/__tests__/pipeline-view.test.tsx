import { render, screen, within } from "@testing-library/react"
import type { AnchorHTMLAttributes } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { PipelineView } from "@/features/pipeline/pipeline-view"
import { createDemoData } from "@/lib/seed"
import { useTrackora } from "@/store/trackora-store"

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
const base = demo.applications[0]!
const offerThenRejected = {
  ...base,
  id: "offer-then-rejected",
  status: "rejected" as const,
  statusHistory: [
    {
      status: "applied" as const,
      changedAt: "2026-10-01T09:00:00.000Z",
      note: null,
    },
    {
      status: "offer" as const,
      changedAt: "2026-10-20T09:00:00.000Z",
      note: null,
    },
    {
      status: "rejected" as const,
      changedAt: "2026-11-01T09:00:00.000Z",
      note: null,
    },
  ],
}

beforeEach(() => {
  useTrackora.setState({
    hasHydrated: true,
    applications: [offerThenRejected],
    interviews: [],
  })
})

describe("PipelineView offers summary", () => {
  it("uses the same ever-reached offers definition as the dashboard", () => {
    const { container } = render(<PipelineView />)

    const offersCard = screen.getByText("Offers").closest("div")
    expect(offersCard).not.toBeNull()
    expect(within(offersCard!).getByText("1")).toBeInTheDocument()

    const offerColumn = container.querySelector('[data-status="offer"]')
    const rejectedColumn = container.querySelector('[data-status="rejected"]')
    expect(offerColumn).not.toBeNull()
    expect(rejectedColumn).not.toBeNull()
    expect(within(offerColumn as HTMLElement).getByText("0")).toBeInTheDocument()
    expect(
      within(rejectedColumn as HTMLElement).getByText("1"),
    ).toBeInTheDocument()
  })
})
