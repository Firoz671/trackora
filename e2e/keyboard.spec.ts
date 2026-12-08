import { expect, test } from "@playwright/test"

import { seedWorkspace } from "./fixtures"

test("activates the skip link and opens dialogs from the keyboard", async ({
  page,
}) => {
  await seedWorkspace(page)
  await page.goto("/")

  await page.keyboard.press("Tab")
  const skipLink = page.getByRole("link", { name: "Skip to content" })
  await expect(skipLink).toBeFocused()
  await expect(skipLink).toBeVisible()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/#main-content$/)

  await page.goto("/applications")
  const addButton = page
    .getByRole("button", { name: "Add application" })
    .filter({ visible: true })
    .first()
  await addButton.focus()
  await page.keyboard.press("Enter")

  const dialog = page.getByRole("dialog", { name: "Add an application" })
  await expect(dialog).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(addButton).toBeFocused()
})

test("changes the page size with the keyboard", async ({ page }) => {
  await seedWorkspace(page)
  await page.goto("/settings")

  const pageSize = page.getByLabel("Applications per page")
  await pageSize.focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("listbox")).toBeVisible()

  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Enter")
  await expect(page.getByText("Page size saved")).toBeVisible()

  await page.goto("/applications")
  await expect(
    page.getByText("Showing up to 50 roles per page."),
  ).toBeVisible()
})

test("reaches every primary page with the keyboard", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name === "mobile",
    "The persistent sidebar is a desktop-only navigation surface.",
  )

  await seedWorkspace(page)
  await page.goto("/")

  const destinations = [
    { link: "Applications", heading: "Every role, in one clear view." },
    { link: "Pipeline", heading: "A calmer way to move work forward." },
    { link: "Interviews", heading: "Be ready for the conversations ahead." },
    { link: "Analytics", heading: "See the shape of your search." },
    { link: "Settings", heading: "Make Trackora feel like yours." },
  ]

  for (const destination of destinations) {
    const link = page
      .getByRole("link", { name: destination.link, exact: true })
      .filter({ visible: true })
      .first()
    await link.focus()
    await page.keyboard.press("Enter")
    await expect(
      page.getByRole("heading", { name: destination.heading }),
    ).toBeVisible()
  }
})
