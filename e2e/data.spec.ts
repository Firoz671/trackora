import { readFile, writeFile } from "node:fs/promises"
import { expect, test } from "@playwright/test"

import { STORAGE_BACKUP_KEY, STORAGE_VERSION } from "@/lib/constants"
import { createExportEnvelope } from "@/lib/import-export"
import {
  buildPersistedPayload,
  demo,
  FIXED_NOW,
  readPersistedState,
  seedRawStorage,
  seedWorkspace,
  useFixedClock,
} from "./fixtures"

const source = {
  applications: demo.applications,
  interviews: demo.interviews,
  profile: demo.profile,
  preferences: demo.preferences,
}

test("exports, clears, and imports an identical workspace", async ({
  page,
}, testInfo) => {
  await seedWorkspace(page)
  await page.goto("/settings")

  const downloadPromise = page.waitForEvent("download")
  await page.getByRole("button", { name: "Export JSON" }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe(
    "trackora-backup-2026-12-02.json",
  )

  const backupPath = testInfo.outputPath("trackora-backup.json")
  await download.saveAs(backupPath)
  const exported = JSON.parse(await readFile(backupPath, "utf8")) as {
    applications: unknown[]
    interviews: unknown[]
    profile: unknown
    preferences: unknown
    exportedAt: string
  }

  expect(exported.exportedAt).toBe(FIXED_NOW.toISOString())
  expect(exported.applications).toHaveLength(14)
  expect(exported.interviews).toHaveLength(9)

  await page.getByRole("button", { name: "Clear workspace" }).click()
  const clearDialog = page.getByRole("alertdialog", {
    name: "Start fresh with an empty workspace?",
  })
  await clearDialog
    .getByRole("button", { name: "Clear everything" })
    .click()

  await page.goto("/applications")
  await expect(page.getByText("No applications yet")).toBeVisible()
  await page.goto("/settings")

  await page
    .getByLabel("Choose a Trackora JSON export")
    .setInputFiles(backupPath)

  const importDialog = page.getByRole("alertdialog", {
    name: "Replace this workspace?",
  })
  await expect(importDialog).toBeVisible()
  await expect(importDialog.getByText("14", { exact: true })).toBeVisible()
  await expect(importDialog.getByText("9", { exact: true })).toBeVisible()
  await importDialog
    .getByRole("button", { name: "Replace workspace" })
    .click()

  await page.goto("/applications")
  await expect(
    page.getByText("Showing 1–14 of 14 applications"),
  ).toBeVisible()

  const persisted = await readPersistedState(page)
  expect(persisted?.state).toMatchObject({
    applications: exported.applications,
    interviews: exported.interviews,
    profile: exported.profile,
    preferences: exported.preferences,
  })
})

const invalidImports = [
  {
    name: "corrupt JSON",
    payload: "{not json",
    message: /not valid JSON/i,
  },
  {
    name: "newer schema",
    payload: JSON.stringify({
      ...createExportEnvelope(source, FIXED_NOW),
      schemaVersion: STORAGE_VERSION + 1,
    }),
    message: /schema version|supports up to|newer version/i,
  },
  {
    name: "orphaned interview",
    payload: JSON.stringify({
      ...createExportEnvelope(source, FIXED_NOW),
      applications: [],
      interviews: [
        { ...demo.interviews[0]!, applicationId: "not-in-workspace" },
      ],
    }),
    message: /existing application/i,
  },
]

for (const invalid of invalidImports) {
  test(`rejects a ${invalid.name} import without touching the workspace`, async ({
    page,
  }, testInfo) => {
    await seedWorkspace(page)
    await page.goto("/settings")

    const filePath = testInfo.outputPath(`${invalid.name}.json`)
    await writeFile(filePath, invalid.payload, "utf8")
    await page
      .getByLabel("Choose a Trackora JSON export")
      .setInputFiles(filePath)

    await expect(
      page.getByRole("alert").filter({ hasText: invalid.message }),
    ).toBeVisible()
    await expect(page.getByRole("alertdialog")).toHaveCount(0)

    const persisted = await readPersistedState(page)
    expect(
      (persisted?.state as { applications: unknown[] }).applications,
    ).toHaveLength(14)
  })
}

test("recovers from corrupt storage without reseeding", async ({ page }) => {
  await seedRawStorage(page, "{not json")
  await page.goto("/")

  await expect(
    page.getByRole("alert").filter({ hasText: /not valid JSON/i }),
  ).toBeVisible()
  await expect(
    page.getByText("You are exploring a sample workspace"),
  ).toHaveCount(0)

  const backup = await page.evaluate(
    (key) => window.localStorage.getItem(key),
    STORAGE_BACKUP_KEY,
  )
  expect(backup).toBe("{not json")

  await page.goto("/applications")
  await expect(page.getByText("No applications yet")).toBeVisible()
})

test("recovers from a newer storage version without reseeding", async ({
  page,
}) => {
  await seedRawStorage(
    page,
    JSON.stringify({
      ...buildPersistedPayload(),
      version: STORAGE_VERSION + 1,
    }),
  )
  await page.goto("/")

  await expect(
    page.getByRole("alert").filter({ hasText: /newer version/i }),
  ).toBeVisible()
  await expect(
    page.getByText("You are exploring a sample workspace"),
  ).toHaveCount(0)

  await page.goto("/applications")
  await expect(page.getByText("No applications yet")).toBeVisible()
})

test("warns when browser storage is blocked", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("Storage is blocked", "SecurityError")
      },
    })
  })
  await useFixedClock(page)

  await page.goto("/")

  await expect(
    page.getByRole("status").filter({
      hasText: /Browser storage is unavailable/i,
    }),
  ).toBeVisible()
  await expect(
    page.getByText("You are exploring a sample workspace"),
  ).toBeVisible()

  await page.reload()
  await expect(
    page.getByRole("status").filter({
      hasText: /Browser storage is unavailable/i,
    }),
  ).toBeVisible()
})
