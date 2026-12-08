import { expect, type Locator, type Page } from "@playwright/test"

import { STORAGE_KEY, STORAGE_VERSION } from "@/lib/constants"
import { createDemoData } from "@/lib/seed"
import type {
  Application,
  Interview,
  Preferences,
  Profile,
} from "@/types/domain"

export const FIXED_NOW = new Date("2026-12-02T09:00:00.000Z")
export const demo = createDemoData(FIXED_NOW)

const SEED_MARKER = "trackora.e2e.seeded"

export interface SeedOptions {
  applications?: Application[]
  interviews?: Interview[]
  profile?: Profile
  preferences?: Partial<Preferences>
  isDemoData?: boolean
}

export function buildPersistedPayload(options: SeedOptions = {}) {
  return {
    state: {
      applications: options.applications ?? demo.applications,
      interviews: options.interviews ?? demo.interviews,
      profile: options.profile ?? demo.profile,
      preferences: {
        ...demo.preferences,
        ...options.preferences,
      },
      initialized: true,
      isDemoData: options.isDemoData ?? false,
    },
    version: STORAGE_VERSION,
  }
}

/**
 * Seeds localStorage before the first application script runs. The session
 * marker keeps the seed from resetting the workspace on reload.
 */
export async function seedWorkspace(
  page: Page,
  options: SeedOptions = {},
): Promise<void> {
  const value = JSON.stringify(buildPersistedPayload(options))

  await page.addInitScript(
    ({ key, marker, raw }) => {
      try {
        if (window.sessionStorage.getItem(marker) === "1") return
        window.localStorage.setItem(key, raw)
        window.sessionStorage.setItem(marker, "1")
      } catch {
        // Storage may be blocked; the test that blocked it handles the result.
      }
    },
    { key: STORAGE_KEY, marker: SEED_MARKER, raw: value },
  )
  await page.clock.setFixedTime(FIXED_NOW)
}

export async function seedRawStorage(
  page: Page,
  raw: string,
): Promise<void> {
  await page.addInitScript(
    ({ key, marker, value }) => {
      try {
        if (window.sessionStorage.getItem(marker) === "1") return
        window.localStorage.setItem(key, value)
        window.sessionStorage.setItem(marker, "1")
      } catch {
        // Storage may be blocked; the test that blocked it handles the result.
      }
    },
    { key: STORAGE_KEY, marker: SEED_MARKER, value: raw },
  )
  await page.clock.setFixedTime(FIXED_NOW)
}

export async function useFixedClock(page: Page): Promise<void> {
  await page.clock.setFixedTime(FIXED_NOW)
}

/** Only matches rendered elements, ignoring the responsive duplicate table/cards. */
export function visible(locator: Locator): Locator {
  return locator.filter({ visible: true })
}

export async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  )

  expect(overflow).toBeLessThanOrEqual(1)
}

export async function readPersistedState(page: Page) {
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as { state: unknown; version: number }) : null
  }, STORAGE_KEY)
}
