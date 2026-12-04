import { render, screen } from "@testing-library/react"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import ApplicationDetailPage from "@/app/(app)/applications/[id]/page"
import ApplicationNotFound from "@/app/(app)/applications/[id]/not-found"
import { ApplicationDetailView } from "@/features/applications/application-detail-view"
import { createDemoData } from "@/lib/seed"
import { useTrackora } from "@/store/trackora-store"

const { notFound } = vi.hoisted(() => ({ notFound: vi.fn() }))

vi.mock("next/navigation", () => ({ notFound }))
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

const demo = createDemoData(new Date(2026, 11, 2, 9, 0, 0))
const application = demo.applications[0]!

beforeEach(() => {
  window.localStorage.clear()
  notFound.mockReset()
  useTrackora.setState({
    hasHydrated: true,
    applications: demo.applications,
    interviews: demo.interviews,
    storageError: null,
    storageWarning: null,
  })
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

describe("application detail placeholder", () => {
  it("renders a local record with a single page heading", () => {
    render(<ApplicationDetailView applicationId={application.id} />)

    expect(
      screen.getByRole("heading", { level: 1, name: application.role }),
    ).toBeInTheDocument()
    expect(screen.getByText("Role snapshot")).toBeInTheDocument()
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1)

    const backLink = screen.getByRole("link", { name: /back to applications/i })
    expect(backLink).toHaveAttribute("href", "/applications")
    expect(backLink).toHaveAccessibleName()
  })

  it("shows the loading skeleton before hydration", () => {
    useTrackora.setState({ hasHydrated: false })

    render(<ApplicationDetailView applicationId={application.id} />)

    expect(screen.getByLabelText("Loading page")).toHaveAttribute(
      "aria-busy",
      "true",
    )
    expect(notFound).not.toHaveBeenCalled()
  })

  it("renders the local not-found boundary when the record is missing", () => {
    render(<ApplicationNotFound />)

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /could not be found/i,
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: /back to applications/i }),
    ).toHaveAttribute("href", "/applications")
  })

  it("calls notFound for an unknown record", () => {
    notFound.mockImplementation(() => {
      throw new Error("NEXT_NOT_FOUND")
    })

    expect(() =>
      render(<ApplicationDetailView applicationId="missing-record" />),
    ).toThrow("NEXT_NOT_FOUND")
    expect(notFound).toHaveBeenCalled()
  })

  it("passes the route parameter to the detail view", async () => {
    const element = await ApplicationDetailPage({
      params: Promise.resolve({ id: application.id }),
    })

    render(element)

    expect(
      screen.getByRole("heading", { level: 1, name: application.role }),
    ).toBeInTheDocument()
  })
})
