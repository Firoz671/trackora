import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ReactNode } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import ApplicationDetailPage from "@/app/(app)/applications/[id]/page"
import ApplicationNotFound from "@/app/(app)/applications/[id]/not-found"
import { ApplicationDetailView } from "@/features/applications/application-detail-view"
import { INTERVIEW_TYPE_META } from "@/lib/constants"
import { createDemoData } from "@/lib/seed"
import { useTrackora } from "@/store/trackora-store"

const { notFound, replace } = vi.hoisted(() => ({
  notFound: vi.fn(),
  replace: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  notFound,
  useRouter: () => ({ replace, push: vi.fn() }),
}))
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
  replace.mockReset()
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

  it("renders the status timeline and changes status through the menu", async () => {
    const user = userEvent.setup()
    render(<ApplicationDetailView applicationId={application.id} />)

    expect(
      screen.getByRole("list", { name: "Status history" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Status history" })).toBeInTheDocument()

    await user.click(
      screen.getByRole("button", {
        name: new RegExp(
          `change status for ${application.company} ${application.role}`,
          "i",
        ),
      }),
    )

    const option = await screen.findByRole("menuitemradio", {
      name: "Screening",
    })
    await user.click(option)

    await waitFor(() => {
      const updated = useTrackora
        .getState()
        .applications.find((candidate) => candidate.id === application.id)!
      expect(updated.status).toBe("screening")
      expect(updated.statusHistory).toHaveLength(
        application.statusHistory.length + 1,
      )
    })
  })

  it("adds a preselected interview from the detail page", async () => {
    const user = userEvent.setup()
    render(<ApplicationDetailView applicationId={application.id} />)

    await user.click(
      screen.getAllByRole("button", { name: "Add interview" })[0]!,
    )

    const dialog = await screen.findByRole("dialog", {
      name: "Schedule an interview",
    })
    expect(within(dialog).getByLabelText("Application")).toHaveTextContent(
      application.company,
    )
    await user.click(
      within(dialog).getByRole("button", { name: "Schedule interview" }),
    )

    await waitFor(() =>
      expect(useTrackora.getState().interviews).toHaveLength(
        demo.interviews.length + 1,
      ),
    )
    expect(useTrackora.getState().interviews.at(-1)?.applicationId).toBe(
      application.id,
    )
  })

  it("renders interviews with a safely opened meeting link", () => {
    const interview = {
      ...demo.interviews[0]!,
      applicationId: application.id,
      meetingUrl: "https://meet.example.com/room",
      notes: "Bring the portfolio.",
    }
    useTrackora.setState({ interviews: [interview] })

    render(<ApplicationDetailView applicationId={application.id} />)

    const link = screen.getByRole("link", { name: /join meeting/i })
    expect(link).toHaveAttribute("href", interview.meetingUrl)
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
    expect(screen.getByText("Bring the portfolio.")).toBeInTheDocument()
  })

  it("deletes a linked interview without deleting the application", async () => {
    const user = userEvent.setup()
    const linkedApplication = useTrackora
      .getState()
      .applications.find((candidate) => candidate.id === "demo-app-03")!
    const linked = useTrackora
      .getState()
      .interviews.find(
        (interview) => interview.applicationId === linkedApplication.id,
      )!
    render(<ApplicationDetailView applicationId={linkedApplication.id} />)

    await user.click(
      screen.getByRole("button", {
        name: `Delete ${INTERVIEW_TYPE_META[linked.type].label} interview`,
      }),
    )
    const alert = await screen.findByRole("alertdialog")
    await user.click(
      within(alert).getByRole("button", { name: "Delete interview" }),
    )

    await waitFor(() =>
      expect(
        useTrackora
          .getState()
          .interviews.some((interview) => interview.id === linked.id),
      ).toBe(false),
    )
    expect(
      useTrackora
        .getState()
        .applications.some(
          (candidate) => candidate.id === linkedApplication.id,
        ),
    ).toBe(true)
  })

  it("deletes the application and returns to the list", async () => {
    const user = userEvent.setup()
    render(<ApplicationDetailView applicationId={application.id} />)

    await user.click(
      screen.getByRole("button", {
        name: `Delete ${application.company} ${application.role}`,
      }),
    )
    const alert = await screen.findByRole("alertdialog")
    await user.click(
      within(alert).getByRole("button", { name: "Delete application" }),
    )

    await waitFor(() =>
      expect(
        useTrackora
          .getState()
          .applications.some((candidate) => candidate.id === application.id),
      ).toBe(false),
    )
    expect(replace).toHaveBeenCalledWith("/applications")
  })
})
