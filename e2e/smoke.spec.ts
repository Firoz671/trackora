import { expect, test } from "@playwright/test"

import { useFixedClock } from "./fixtures"

test("first run seeds the sample workspace", async ({ page }) => {
  await useFixedClock(page)

  await page.goto("/")

  await expect(
    page.getByText("You are exploring a sample workspace"),
  ).toBeVisible()
  await page.goto("/applications")
  await expect(
    page.getByText("Showing 1–14 of 14 applications"),
  ).toBeVisible()
})
