import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { AnchorHTMLAttributes } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  resolveDragTransition,
  resolveDropStatus,
} from "@/features/pipeline/pipeline-dnd"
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
    applications: [base, offerThenRejected],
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

describe("pipeline columns and status controls", () => {
  it("renders all six columns with counts and empty states", () => {
    const { container } = render(<PipelineView />)

    for (const status of [
      "applied",
      "screening",
      "interview",
      "technical-test",
      "offer",
      "rejected",
    ]) {
      expect(
        container.querySelector(`[data-status="${status}"]`),
      ).toBeInTheDocument()
    }

    const appliedColumn = container.querySelector(
      '[data-status="applied"]',
    ) as HTMLElement
    expect(within(appliedColumn).getByText(base.company)).toBeInTheDocument()
    expect(
      within(appliedColumn).getByRole("button", {
        name: `Move ${base.company} ${base.role}`,
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByText(/no roles in this stage/i)).toHaveLength(4)
  })

  it("changes status through the keyboard-accessible card menu", async () => {
    const user = userEvent.setup()
    render(<PipelineView />)

    const trigger = screen.getByRole("button", {
      name: new RegExp(
        `change status for ${base.company} ${base.role}, currently applied`,
        "i",
      ),
    })
    trigger.focus()
    await user.keyboard("{Enter}")

    const option = await screen.findByRole("menuitemradio", {
      name: "Screening",
    })
    option.focus()
    await user.keyboard("{Enter}")

    await waitFor(() => {
      const updated = useTrackora
        .getState()
        .applications.find((candidate) => candidate.id === base.id)!
      expect(updated.status).toBe("screening")
      expect(updated.statusHistory.at(-1)?.status).toBe("screening")
    })
  })
})

describe("resolveDropStatus", () => {
  it("resolves a column id or column data status", () => {
    expect(resolveDropStatus("offer")).toBe("offer")
    expect(resolveDropStatus("unknown")).toBeNull()
    expect(resolveDropStatus(null)).toBeNull()
    expect(resolveDropStatus("card-id", "technical-test")).toBe(
      "technical-test",
    )
    expect(resolveDropStatus("card-id", "not-a-status")).toBeNull()
  })
})

describe("resolveDragTransition", () => {
  it("returns a real status change and ignores no-op drops", () => {
    expect(
      resolveDragTransition([base], base.id, "screening", "screening"),
    ).toEqual({ application: base, status: "screening" })

    expect(resolveDragTransition([base], base.id, "applied")).toBeNull()
    expect(resolveDragTransition([base], base.id, null)).toBeNull()
    expect(resolveDragTransition([base], "missing", "offer")).toBeNull()
    expect(
      resolveDragTransition([base], base.id, "card-id", "not-a-status"),
    ).toBeNull()
  })
})
