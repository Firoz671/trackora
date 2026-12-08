import { chromium } from "playwright"

const baseURL = process.env.TRACKORA_URL ?? "http://127.0.0.1:3100"
const widths = [360, 768, 1024, 1440]
const routes = [
  ["Dashboard", "/"],
  ["Applications", "/applications"],
  ["Application detail", "/applications/demo-app-01"],
  ["Pipeline", "/pipeline"],
  ["Interviews", "/interviews"],
  ["Analytics", "/analytics"],
  ["Settings", "/settings"],
]

const browser = await chromium.launch()
let checks = 0

for (const width of widths) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    locale: "en-US",
    timezoneId: "UTC",
  })
  const page = await context.newPage()

  for (const [name, path] of routes) {
    await page.goto(`${baseURL}${path}`, { waitUntil: "networkidle" })
    await page.getByRole("heading", { level: 1 }).first().waitFor({
      timeout: 30_000,
    })

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    )

    if (overflow > 1) {
      throw new Error(`${name} overflows by ${overflow}px at ${width}px`)
    }

    checks++
  }

  await context.close()
  console.log(`${width}px: ${routes.length} routes, no horizontal overflow`)
}

await browser.close()
console.log(`${checks} responsive route checks passed`)
