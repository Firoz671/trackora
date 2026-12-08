import { expect, test, type Page } from "@playwright/test"

import { seedWorkspace } from "./fixtures"

async function scheduleInterview(
  page: Page,
  applicationName: string,
  dateTime: string,
) {
  await page
    .getByRole("button", { name: "Add interview" })
    .filter({ visible: true })
    .first()
    .click()

  const dialog = page.getByRole("dialog", { name: "Schedule an interview" })
  await dialog.getByLabel("Application").click()
  await page
    .getByRole("option", { name: new RegExp(applicationName) })
    .click()
  await dialog.getByLabel("Date and time").fill(dateTime)
  await dialog.getByLabel("Location").fill("Video call")
  await dialog.getByRole("button", { name: "Schedule interview" }).click()

  await expect(dialog).toBeHidden()
}

test("creates, edits, reloads, and deletes an interview", async ({ page }) => {
  await seedWorkspace(page)
  await page.goto("/interviews")

  await scheduleInterview(page, "Northstar Labs", "2026-12-10T15:30")

  const row = page
    .getByRole("listitem")
    .filter({ hasText: "Northstar Labs" })
    .filter({ hasText: "Dec 10, 2026 at 3:30 PM" })
  await expect(row).toBeVisible()

  await page.reload()
  await expect(row).toBeVisible()

  await row.getByRole("button", { name: /^Edit / }).click()
  const editDialog = page.getByRole("dialog", { name: "Edit interview" })
  await editDialog.getByLabel("Outcome").click()
  await page.getByRole("option", { name: "Passed" }).click()
  await editDialog.getByRole("button", { name: "Save changes" }).click()

  await expect(editDialog).toBeHidden()
  await expect(row.getByText("Passed", { exact: true })).toBeVisible()

  await page.reload()
  await expect(row.getByText("Passed", { exact: true })).toBeVisible()

  await row.getByRole("button", { name: /^Delete / }).click()
  const deleteAlert = page.getByRole("alertdialog", {
    name: "Delete this interview?",
  })
  await deleteAlert
    .getByRole("button", { name: "Delete interview" })
    .click()

  await expect(row).toHaveCount(0)
})

test("deletes linked interviews when an application is removed", async ({
  page,
}) => {
  await seedWorkspace(page)
  await page.goto("/interviews")

  await scheduleInterview(page, "Northstar Labs", "2026-12-11T10:00")
  const row = page
    .getByRole("listitem")
    .filter({ hasText: "Northstar Labs" })
    .filter({ hasText: "Dec 11, 2026 at 10:00 AM" })
  await expect(row).toBeVisible()

  await page.goto("/applications/demo-app-01")
  await page
    .getByRole("button", {
      name: "Delete Northstar Labs Senior Product Designer",
    })
    .click()

  const alert = page.getByRole("alertdialog", {
    name: "Delete the Northstar Labs application?",
  })
  await expect(alert).toContainText("also deletes 1 linked interview")
  await alert.getByRole("button", { name: "Delete application" }).click()

  await expect(page).toHaveURL(/\/applications$/)
  await page.goto("/interviews")
  await expect(
    page.getByRole("listitem").filter({ hasText: "Northstar Labs" }),
  ).toHaveCount(0)
})
