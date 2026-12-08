import { expect, test } from "@playwright/test"

import {
  expectNoHorizontalOverflow,
  seedWorkspace,
} from "./fixtures"

const ROUTES = [
  "/",
  "/applications",
  "/applications/demo-app-01",
  "/pipeline",
  "/interviews",
  "/analytics",
  "/settings",
] as const

test.describe("320px reflow", () => {
  test.use({ viewport: { width: 320, height: 800 } })

  for (const route of ROUTES) {
    test(`${route} does not overflow horizontally`, async ({ page }) => {
      await seedWorkspace(page)
      await page.goto(route)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      await expectNoHorizontalOverflow(page)
    })
  }

  test("the add application dialog fits the viewport", async ({ page }) => {
    await seedWorkspace(page)
    await page.goto("/applications")

    await page
      .getByRole("button", { name: "Add application" })
      .filter({ visible: true })
      .first()
      .click()
    await expect(
      page.getByRole("dialog", { name: "Add an application" }),
    ).toBeVisible()
    await expectNoHorizontalOverflow(page)
  })
})

test.describe("200% zoom equivalent", () => {
  test.use({ viewport: { width: 640, height: 400 } })

  for (const route of ROUTES) {
    test(`${route} remains usable at a 640px layout viewport`, async ({
      page,
    }) => {
      await seedWorkspace(page)
      await page.goto(route)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      await expectNoHorizontalOverflow(page)
    })
  }
})

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" })

  test("shortens animations and transitions", async ({ page }) => {
    await seedWorkspace(page)
    await page.goto("/")

    await expect
      .poll(() => page.evaluate(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches))
      .toBe(true)

    const durations = await page.evaluate(() => {
      const style = window.getComputedStyle(document.querySelector("main")!)
      return {
        animation: Number.parseFloat(style.animationDuration),
        transition: Number.parseFloat(style.transitionDuration),
      }
    })

    expect(durations.animation).toBeLessThan(0.05)
    expect(durations.transition).toBeLessThan(0.05)
  })
})

test("shows the application not-found page for an unknown record", async ({
  page,
}) => {
  await seedWorkspace(page)
  await page.goto("/applications/not-in-this-workspace")

  await expect(
    page.getByRole("heading", {
      name: "This application could not be found.",
    }),
  ).toBeVisible()
  await expect(
    page.getByRole("link", { name: "Back to applications" }),
  ).toBeVisible()
})

test("shows the global not-found page for an unknown route", async ({
  page,
}) => {
  await page.goto("/this-page-does-not-exist")

  await expect(
    page.getByRole("heading", { name: "This page is off the map." }),
  ).toBeVisible()
  await expect(
    page.getByRole("link", { name: "Back to dashboard" }),
  ).toBeVisible()
})
