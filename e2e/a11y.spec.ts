import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

import { seedWorkspace } from "./fixtures"

const ROUTES = [
  { name: "dashboard", path: "/" },
  { name: "applications", path: "/applications" },
  { name: "application detail", path: "/applications/demo-app-01" },
  { name: "pipeline", path: "/pipeline" },
  { name: "interviews", path: "/interviews" },
  { name: "analytics", path: "/analytics" },
  { name: "settings", path: "/settings" },
  { name: "unknown route", path: "/this-page-does-not-exist" },
  { name: "unknown application", path: "/applications/not-in-this-workspace" },
] as const

const THEMES = ["light", "dark"] as const

for (const theme of THEMES) {
  for (const route of ROUTES) {
    test(`${theme} ${route.name} has no serious axe violations`, async ({
      page,
    }) => {
      await seedWorkspace(page, { preferences: { theme } })
      await page.goto(route.path)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

      if (theme === "dark") {
        await expect(page.locator("html")).toHaveClass(/dark/)
      } else {
        await expect(page.locator("html")).not.toHaveClass(/dark/)
      }

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze()

      const blocking = results.violations.filter(
        (violation) =>
          violation.impact === "serious" || violation.impact === "critical",
      )
      const report = blocking
        .map(
          (violation) =>
            `${violation.id} (${violation.impact}): ${violation.help}\n${violation.nodes
              .slice(0, 4)
              .map((node) => `  ${node.target.join(" ")}`)
              .join("\n")}`,
        )
        .join("\n\n")

      expect(blocking, report).toEqual([])
    })
  }
}
