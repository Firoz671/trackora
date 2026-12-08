import { expect, test } from "@playwright/test"

import { seedWorkspace, visible } from "./fixtures"

test("keeps the analytics range and granularity in the URL", async ({
  page,
}) => {
  await seedWorkspace(page)
  await page.goto("/analytics")

  await expect(
    page.getByRole("heading", { name: "See the shape of your search." }),
  ).toBeVisible()
  await expect(page.getByRole("button", { name: "90 days" })).toHaveAttribute(
    "aria-pressed",
    "true",
  )
  await expect(page.getByRole("button", { name: "Weekly" })).toHaveAttribute(
    "aria-pressed",
    "true",
  )

  await page.getByRole("button", { name: "All time" }).click()
  await expect(page).toHaveURL(/range=all/)
  await expect(page.getByRole("button", { name: "All time" })).toHaveAttribute(
    "aria-pressed",
    "true",
  )

  await page.getByRole("button", { name: "Monthly" }).click()
  await expect(page).toHaveURL(/granularity=month/)
  await expect(page.getByRole("button", { name: "Monthly" })).toHaveAttribute(
    "aria-pressed",
    "true",
  )

  await page.reload()
  await expect(page.getByRole("button", { name: "All time" })).toHaveAttribute(
    "aria-pressed",
    "true",
  )
  await expect(page.getByRole("button", { name: "Monthly" })).toHaveAttribute(
    "aria-pressed",
    "true",
  )

  const shared = await page.context().newPage()
  await shared.goto(page.url())
  await expect(
    shared.getByRole("button", { name: "All time" }),
  ).toHaveAttribute("aria-pressed", "true")
  await expect(
    visible(shared.getByRole("heading", { name: "See the shape of your search." })),
  ).toBeVisible()
  await shared.close()
})
