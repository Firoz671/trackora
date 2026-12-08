import { expect, test } from "@playwright/test"

import { seedWorkspace } from "./fixtures"

test("changes status with the keyboard", async ({ page }) => {
  await seedWorkspace(page)
  await page.goto("/pipeline")

  const trigger = page.getByRole("button", {
    name: "Change status for Northstar Labs Senior Product Designer, currently Applied",
  })
  await expect(trigger).toBeVisible()
  await trigger.focus()
  await page.keyboard.press("Enter")

  await expect(page.getByRole("menu")).toBeVisible()
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Enter")

  await expect(page.getByText("Moved to Screening").first()).toBeVisible()
  await expect(
    page.getByRole("button", {
      name: "Change status for Northstar Labs Senior Product Designer, currently Screening",
    }),
  ).toBeVisible()
  await expect(
    page.getByRole("group", { name: /Screening column, 4 applications/ }),
  ).toBeVisible()

  await page.reload()
  await expect(
    page.getByRole("button", {
      name: "Change status for Northstar Labs Senior Product Designer, currently Screening",
    }),
  ).toBeVisible()
})

test("drags a card to another column with the pointer", async ({
  page,
}, testInfo) => {
  test.skip(
    testInfo.project.name === "mobile",
    "Pointer dragging is covered on the desktop layout.",
  )

  await seedWorkspace(page)
  await page.goto("/pipeline")

  const grip = page.getByRole("button", {
    name: "Move Northstar Labs Senior Product Designer",
  })
  const screeningColumn = page.getByRole("group", {
    name: /Screening column/,
  })

  await expect(grip).toBeVisible()
  await grip.scrollIntoViewIfNeeded()
  await screeningColumn.scrollIntoViewIfNeeded()

  const source = await grip.boundingBox()
  const target = await screeningColumn.boundingBox()
  if (!source || !target) throw new Error("Drag geometry was not available.")

  await page.mouse.move(
    source.x + source.width / 2,
    source.y + source.height / 2,
  )
  await page.mouse.down()
  await page.mouse.move(
    source.x + source.width / 2 + 14,
    source.y + source.height / 2 + 8,
    { steps: 4 },
  )
  await page.mouse.move(
    target.x + target.width / 2,
    target.y + Math.min(target.height / 2, 220),
    { steps: 12 },
  )
  await page.mouse.up()

  await expect(page.getByText("Moved to Screening").first()).toBeVisible()
  await expect(
    page.getByRole("group", { name: /Screening column, 4 applications/ }),
  ).toBeVisible()
})
