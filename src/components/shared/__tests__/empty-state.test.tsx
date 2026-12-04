import { render, screen } from "@testing-library/react"
import { SparklesIcon } from "lucide-react"
import { describe, expect, it } from "vitest"

import { EmptyState } from "@/components/shared/empty-state"

describe("EmptyState", () => {
  it("explains the empty state and renders its actions", () => {
    render(
      <EmptyState
        icon={SparklesIcon}
        title="No applications yet"
        description="Add the first role to start shaping your search."
        action={<button type="button">Add application</button>}
      />,
    )

    expect(
      screen.getByRole("heading", { level: 3, name: "No applications yet" }),
    ).toBeInTheDocument()
    expect(
      screen.getByText("Add the first role to start shaping your search."),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Add application" }),
    ).toBeInTheDocument()
  })

  it("omits the action row when no actions are provided", () => {
    const { container } = render(
      <EmptyState
        icon={SparklesIcon}
        title="Nothing here"
        description="A calm placeholder."
        compact
      />,
    )

    expect(container.querySelector(".mt-5")).toBeNull()
  })
})
