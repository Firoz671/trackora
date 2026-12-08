import { chromium } from "playwright"
import { mkdir } from "node:fs/promises"
import { join } from "node:path"

const baseURL = process.env.TRACKORA_URL ?? "http://127.0.0.1:3100"
const outputDir = join(process.cwd(), "docs/screenshots")
const fixedNow = new Date("2026-12-02T09:00:00.000Z")

const routes = [
  ["dashboard", "/"],
  ["applications", "/applications"],
  ["pipeline", "/pipeline"],
  ["interviews", "/interviews"],
  ["analytics", "/analytics"],
  ["settings", "/settings"],
]

await mkdir(outputDir, { recursive: true })

const browser = await chromium.launch()

async function capture({
  colorScheme,
  viewport,
  suffix,
  names = routes.map(([name]) => name),
  filePrefix = "",
}) {
  const context = await browser.newContext({
    colorScheme,
    viewport,
    deviceScaleFactor: 1,
    locale: "en-US",
    timezoneId: "UTC",
    reducedMotion: "reduce",
  })
  const page = await context.newPage()
  await page.clock.setFixedTime(fixedNow)

  for (const [name, path] of routes) {
    if (!names.includes(name)) continue

    await page.goto(`${baseURL}${path}`, { waitUntil: "networkidle" })
    await page.getByRole("heading", { level: 1 }).first().waitFor()
    await page
      .locator("html")
      .evaluate((element, theme) => {
        if (theme === "dark" && !element.classList.contains("dark")) {
          throw new Error("Expected the dark theme to be applied")
        }
        if (theme === "light" && element.classList.contains("dark")) {
          throw new Error("Expected the light theme to be applied")
        }
      }, colorScheme)

    if (path === "/" || path === "/analytics") {
      await page.locator(".recharts-surface").first().waitFor()
    }

    await page.screenshot({
      path: join(outputDir, `${filePrefix}${name}-${suffix}.jpg`),
      type: "jpeg",
      quality: 72,
      fullPage: false,
    })
  }

  await context.close()
}

await capture({
  colorScheme: "light",
  viewport: { width: 1280, height: 800 },
  suffix: "light",
})
await capture({
  colorScheme: "dark",
  viewport: { width: 1280, height: 800 },
  suffix: "dark",
})
await capture({
  colorScheme: "light",
  viewport: { width: 390, height: 844 },
  suffix: "light",
  names: ["dashboard", "applications", "pipeline"],
  filePrefix: "mobile-",
})
await capture({
  colorScheme: "dark",
  viewport: { width: 390, height: 844 },
  suffix: "dark",
  names: ["dashboard", "analytics", "settings"],
  filePrefix: "mobile-",
})

await browser.close()
console.log("Screenshots written to docs/screenshots")
