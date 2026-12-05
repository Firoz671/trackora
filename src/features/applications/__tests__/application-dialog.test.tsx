import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it } from "vitest"

import { Button } from "@/components/ui/button"
import { ApplicationFormDialog } from "@/features/applications/application-form-dialog"
import { formatDateOnly } from "@/lib/dates"
import { useTrackora } from "@/store/trackora-store"

beforeEach(() => {
  useTrackora.setState({
    hasHydrated: true,
    applications: [],
    interviews: [],
    storageError: null,
    storageWarning: null,
  })
})

describe("application form dialog accessibility", () => {
  it("opens with an accessible name, labels its fields, shows inline errors, and returns focus", async () => {
    const user = userEvent.setup()
    render(
      <ApplicationFormDialog
        trigger={<Button>Add application</Button>}
      />,
    )

    const trigger = screen.getByRole("button", { name: "Add application" })
    trigger.focus()
    await user.keyboard("{Enter}")

    const dialog = await screen.findByRole("dialog", {
      name: "Add an application",
    })
    expect(dialog).toHaveAccessibleName("Add an application")
    expect(within(dialog).getByLabelText("Company")).toHaveAttribute(
      "id",
      "application-company",
    )
    expect(within(dialog).getByLabelText("Applied on")).toHaveValue(
      formatDateOnly(new Date()),
    )

    await user.click(
      within(dialog).getByRole("button", { name: "Add application" }),
    )

    expect(
      await within(dialog).findByText("Enter a company."),
    ).toBeInTheDocument()
    expect(within(dialog).getByLabelText("Company")).toHaveAttribute(
      "aria-invalid",
      "true",
    )
    expect(
      within(dialog).getByLabelText("Company"),
    ).toHaveAttribute("aria-describedby", "application-company-error")

    await user.keyboard("{Escape}")

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    )
    await waitFor(() => expect(trigger).toHaveFocus())
  })
})
