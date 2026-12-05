import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { AnchorHTMLAttributes } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { InterviewsView } from "@/features/interviews/interviews-view"
import { createDemoData } from "@/lib/seed"
import { useTrackora } from "@/store/trackora-store"
import type { Interview } from "@/types/domain"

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
const application = demo.applications[0]!
const baseInterview = demo.interviews[0]!

function interviewAt(
  id: string,
  scheduledAt: Date,
  outcome: Interview["outcome"],
  overrides: Partial<Interview> = {},
): Interview {
  return {
    ...baseInterview,
    id,
    applicationId: application.id,
    scheduledAt: scheduledAt.toISOString(),
    outcome,
    meetingUrl: "https://meet.example.com/room",
    notes: `Notes for ${id}`,
    ...overrides,
  }
}

function setInterviews(interviews: Interview[]) {
  useTrackora.setState({
    hasHydrated: true,
    applications: [application],
    interviews,
    storageError: null,
    storageWarning: null,
  })
}

beforeEach(() => {
  setInterviews([])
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

describe("interview grouping", () => {
  it("splits upcoming, past awaiting outcome, and completed conversations", () => {
    const now = Date.now()
    setInterviews([
      interviewAt("upcoming", new Date(now + 86_400_000), "pending"),
      interviewAt("past-pending", new Date(now - 86_400_000), "pending"),
      interviewAt("completed", new Date(now - 172_800_000), "passed"),
    ])

    render(<InterviewsView />)

    const upcomingHeading = screen.getByRole("heading", {
      name: "Upcoming",
    })
    const pastHeading = screen.getByRole("heading", {
      name: "Past — awaiting outcome",
    })
    const completedHeading = screen.getByRole("heading", {
      name: "Completed",
    })

    expect(upcomingHeading).toBeInTheDocument()
    expect(pastHeading).toBeInTheDocument()
    expect(completedHeading).toBeInTheDocument()

    const upcomingCard = upcomingHeading.closest("[data-slot='card']")!
    const pastCard = pastHeading.closest("[data-slot='card']")!
    const completedCard = completedHeading.closest("[data-slot='card']")!

    expect(within(upcomingCard as HTMLElement).getByText("Tomorrow")).toBeInTheDocument()
    expect(
      within(pastCard as HTMLElement).getByText("Notes for past-pending"),
    ).toBeInTheDocument()
    expect(
      within(completedCard as HTMLElement).getByText("Passed"),
    ).toBeInTheDocument()
  })

  it("renders meeting links with safe external attributes", () => {
    setInterviews([
      interviewAt("upcoming", new Date(Date.now() + 86_400_000), "pending"),
    ])

    render(<InterviewsView />)

    const link = screen.getByRole("link", { name: /join meeting/i })
    expect(link).toHaveAttribute("href", "https://meet.example.com/room")
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
  })
})

describe("interview CRUD", () => {
  it("shows the empty states when there are no applications or interviews", () => {
    useTrackora.setState({ applications: [], interviews: [] })
    const { unmount } = render(<InterviewsView />)

    expect(screen.getByText("Add an application first")).toBeInTheDocument()
    unmount()

    setInterviews([])
    render(<InterviewsView />)
    expect(screen.getByText("No interviews yet")).toBeInTheDocument()
  })

  it("adds an interview from the interviews page", async () => {
    const user = userEvent.setup()
    setInterviews([])
    render(<InterviewsView />)

    await user.click(
      screen.getAllByRole("button", { name: "Add interview" })[0]!,
    )
    const dialog = await screen.findByRole("dialog", {
      name: "Schedule an interview",
    })

    await user.click(within(dialog).getByLabelText("Application"))
    await user.click(
      await screen.findByRole("option", {
        name: `${application.company} — ${application.role}`,
      }),
    )
    await user.click(
      within(dialog).getByRole("button", { name: "Schedule interview" }),
    )

    await waitFor(() => expect(useTrackora.getState().interviews).toHaveLength(1))
    expect(useTrackora.getState().interviews[0]?.applicationId).toBe(
      application.id,
    )
  }, 15_000)

  it("edits and deletes an interview", async () => {
    const user = userEvent.setup()
    const interview = interviewAt(
      "editable",
      new Date(Date.now() + 86_400_000),
      "pending",
    )
    setInterviews([interview])
    render(<InterviewsView />)

    await user.click(
      screen.getByRole("button", {
        name: new RegExp(`edit .* interview with ${application.company}`, "i"),
      }),
    )
    const dialog = await screen.findByRole("dialog", {
      name: "Edit interview",
    })
    const notes = within(dialog).getByLabelText("Notes")
    await user.clear(notes)
    await user.type(notes, "Updated note")
    await user.click(
      within(dialog).getByRole("button", { name: "Save changes" }),
    )

    await waitFor(() =>
      expect(useTrackora.getState().interviews[0]?.notes).toBe("Updated note"),
    )

    await user.click(
      screen.getByRole("button", {
        name: new RegExp(`delete .* interview with ${application.company}`, "i"),
      }),
    )
    const alert = await screen.findByRole("alertdialog")
    await user.click(
      within(alert).getByRole("button", { name: "Delete interview" }),
    )

    await waitFor(() =>
      expect(useTrackora.getState().interviews).toHaveLength(0),
    )
  }, 15_000)
})
