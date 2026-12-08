import { expect, test } from "@playwright/test"

import { seedWorkspace } from "./fixtures"

test("applies the persisted theme before the app paints", async ({ page }) => {
  await seedWorkspace(page, { preferences: { theme: "dark" } })

  await page.goto("/", { waitUntil: "domcontentloaded" })

  await expect(page.locator("html")).toHaveClass(/dark/)
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.colorScheme))
    .toBe("dark")
  await expect(
    page.locator('meta[name="theme-color"][content="#0B1020"]').first(),
  ).toHaveAttribute("content", "#0B1020")
})

test("switches theme and keeps it across reloads", async ({ page }) => {
  await seedWorkspace(page, { preferences: { theme: "light" } })
  await page.goto("/")

  await page
    .getByRole("button", { name: "Change theme (currently light)" })
    .click()
  await page.getByRole("menu").getByText("Dark", { exact: true }).click()

  await expect(page.locator("html")).toHaveClass(/dark/)
  await expect(
    page.getByRole("button", { name: "Change theme (currently dark)" }),
  ).toBeVisible()

  await page.reload({ waitUntil: "domcontentloaded" })
  await expect(page.locator("html")).toHaveClass(/dark/)
  await expect(
    page.getByRole("button", { name: "Change theme (currently dark)" }),
  ).toBeVisible()
})
