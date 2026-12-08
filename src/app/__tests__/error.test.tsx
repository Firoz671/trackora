import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { AnchorHTMLAttributes } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

import AppError from "@/app/(app)/error"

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

afterEach(() => {
  vi.restoreAllMocks()
})

describe("AppError", () => {
  it("explains the failure and offers recovery actions", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const reset = vi.fn()
    const user = userEvent.setup()

    render(<AppError error={new Error("Render failed")} reset={reset} />)

    expect(
      screen.getByRole("heading", { name: "Something went sideways." }),
    ).toBeVisible()
    expect(
      screen.getByText(/Your saved data is still in this browser/i),
    ).toBeVisible()
    expect(
      screen.getByRole("link", { name: /Back to dashboard/i }),
    ).toHaveAttribute("href", "/")

    await user.click(screen.getByRole("button", { name: /Try again/i }))

    expect(reset).toHaveBeenCalledOnce()
  })
})
