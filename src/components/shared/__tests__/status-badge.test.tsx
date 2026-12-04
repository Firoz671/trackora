import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { StatusBadge } from "@/components/shared/status-badge"

describe("StatusBadge", () => {
  it("renders the human label and status data attribute", () => {
    render(<StatusBadge status="technical-test" />)

    const badge = screen.getByText("Technical Test")

    expect(badge).toHaveAttribute("data-status", "technical-test")
    expect(badge).toHaveClass("border-[var(--status-border)]")
  })

  it("can hide the decorative dot", () => {
    const { container } = render(
      <StatusBadge status="offer" withDot={false} />,
    )

    expect(screen.getByText("Offer")).toHaveAttribute("data-status", "offer")
    expect(
      container.querySelector('[data-status] > span[aria-hidden="true"]'),
    ).toBeNull()
  })
})
