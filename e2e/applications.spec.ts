import { expect, test } from "@playwright/test"

import { demo, seedWorkspace, visible } from "./fixtures"

test("adds, edits, reloads, and deletes an application", async ({ page }) => {
  await seedWorkspace(page)
  await page.goto("/applications")

  await expect(
    page.getByText("Showing 1–14 of 14 applications"),
  ).toBeVisible()

  await visible(
    page.getByRole("button", { name: "Add application" }),
  )
    .first()
    .click()

  const createDialog = page.getByRole("dialog", {
    name: "Add an application",
  })
  await createDialog.getByLabel("Company").fill("Phase Five Labs")
  await createDialog
    .getByLabel("Role", { exact: true })
    .fill("Staff Reliability Engineer")
  await createDialog.getByLabel("Location").fill("Remote")
  await createDialog
    .getByRole("button", { name: "Add application" })
    .click()

  await expect(createDialog).toBeHidden()
  await expect(
    visible(page.getByRole("main").getByText(/Phase Five Labs/)),
  ).toHaveCount(1)
  await page.reload()
  await expect(
    visible(page.getByRole("main").getByText(/Phase Five Labs/)),
  ).toHaveCount(1)

  await visible(
    page.getByRole("button", {
      name: "Edit Phase Five Labs Staff Reliability Engineer",
    }),
  ).click()

  const editDialog = page.getByRole("dialog", { name: "Edit application" })
  await editDialog
    .getByLabel("Role", { exact: true })
    .fill("Principal Reliability Engineer")
  await editDialog.getByRole("button", { name: "Save changes" }).click()

  await expect(editDialog).toBeHidden()
  await page.reload()
  await expect(
    visible(page.getByText("Principal Reliability Engineer", { exact: true })),
  ).toBeVisible()

  await visible(
    page.getByRole("button", {
      name: "Delete Phase Five Labs Principal Reliability Engineer",
    }),
  ).click()

  const alert = page.getByRole("alertdialog")
  await expect(alert).toContainText("cannot be undone")
  await alert.getByRole("button", { name: "Delete application" }).click()

  await expect(
    visible(page.getByRole("main").getByText(/Phase Five Labs/)),
  ).toHaveCount(0)
  await page.reload()
  await expect(
    visible(page.getByRole("main").getByText(/Phase Five Labs/)),
  ).toHaveCount(0)
  await expect(
    page.getByText("Showing 1–14 of 14 applications"),
  ).toBeVisible()
})

test("keeps search, filters, sort, and pagination in a shareable URL", async ({
  page,
}) => {
  await seedWorkspace(page, { preferences: { pageSize: 10 } })
  await page.goto("/applications")

  await expect(
    page.getByText("Showing 1–10 of 14 applications"),
  ).toBeVisible()
  await expect(page.getByText("Page 1 of 2")).toBeVisible()

  const search = page.getByRole("searchbox", {
    name: "Search applications by company or position",
  })
  await search.fill("cobalt")

  await expect(page).toHaveURL(/\/applications\?q=cobalt$/)
  await expect(
    page.getByText("Showing 1–1 of 1 application"),
  ).toBeVisible()
  await expect(visible(page.getByText("Cobalt Systems"))).toBeVisible()

  const shared = await page.context().newPage()
  await shared.goto(page.url())
  await expect(
    shared.getByRole("searchbox", {
      name: "Search applications by company or position",
    }),
  ).toHaveValue("cobalt")
  await expect(visible(shared.getByText("Cobalt Systems"))).toBeVisible()
  await shared.close()

  await search.fill("zzzzz")
  await expect(page).toHaveURL(/q=zzzzz/)
  await expect(
    page.getByText("No applications match these filters"),
  ).toBeVisible()
  await visible(page.getByRole("button", { name: "Clear filters" }))
    .first()
    .click()
  await expect(page).toHaveURL(/\/applications$/)
  await expect(
    page.getByText("Showing 1–10 of 14 applications"),
  ).toBeVisible()

  await page.getByLabel("Filter by status").selectOption("offer")
  await expect(page).toHaveURL(/status=offer/)
  await expect(
    page.getByText("Showing 1–2 of 2 applications"),
  ).toBeVisible()
  await expect(
    visible(page.getByText("Juniper Finance")),
  ).toBeVisible()

  await page.goto("/applications?sort=company-asc")
  await expect(page).toHaveURL(/sort=company-asc/)
  if (test.info().project.name === "desktop") {
    await expect(visible(page.getByRole("row")).nth(1)).toContainText(
      "Atlas & Co",
    )
  } else {
    await expect(visible(page.getByText("Atlas & Co"))).toBeVisible()
  }

  await page.goto("/applications?page=2")
  await expect(
    page.getByText("Showing 11–14 of 14 applications"),
  ).toBeVisible()
  await expect(page.getByText("Page 2 of 2")).toBeVisible()
  await page.getByRole("button", { name: "Previous" }).click()
  await expect(page).toHaveURL(/\/applications$/)
  await expect(
    page.getByText("Showing 1–10 of 14 applications"),
  ).toBeVisible()
  await page.getByRole("button", { name: "Next" }).click()
  await expect(page).toHaveURL(/page=2$/)
  await expect(page.getByText("Page 2 of 2")).toBeVisible()

  await visible(
    page.getByRole("button", { name: "Add application" }),
  )
    .first()
    .click()
  await expect(
    page.getByRole("dialog", { name: "Add an application" }),
  ).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)

  expect(demo.applications).toHaveLength(14)
})
