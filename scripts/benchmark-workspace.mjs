import { chromium } from "playwright"

const baseURL = process.env.TRACKORA_URL ?? "http://127.0.0.1:3100"
const coldRuns = Number(process.env.COLD_RUNS ?? 3)

const statuses = [
  "applied",
  "screening",
  "interview",
  "technical-test",
  "offer",
  "rejected",
]
const sources = ["LinkedIn", "Referral", "Company site", "", "Job board"]
const types = ["phone-screen", "technical", "behavioral", "panel", "final", "other"]
const outcomes = ["pending", "passed", "failed", "cancelled"]

function makeWorkspace(appCount, interviewCount) {
  const applications = []
  const interviews = []

  for (let index = 0; index < appCount; index++) {
    const status = statuses[index % statuses.length]
    const day = String((index % 27) + 1).padStart(2, "0")
    const month = String(((index * 3) % 12) + 1).padStart(2, "0")
    const year = 2025 + (index % 2)
    const appliedAt = `${year}-${month}-${day}`
    const createdAt = `${appliedAt}T10:00:00.000Z`
    const history = [
      { status: "applied", changedAt: createdAt, note: null },
    ]
    if (status !== "applied") {
      history.push({
        status,
        changedAt: `${appliedAt}T15:00:00.000Z`,
        note: "Benchmark status change",
      })
    }

    applications.push({
      id: `bench-app-${index + 1}`,
      company: `Company ${index + 1}`,
      role: "Senior Reliability Engineer",
      location: index % 3 === 0 ? null : "Remote",
      workMode: ["remote", "hybrid", "onsite"][index % 3],
      employmentType: ["full-time", "contract", "part-time"][index % 3],
      salary: null,
      status,
      appliedAt,
      jobUrl: null,
      source: sources[index % sources.length] || null,
      description: "Benchmark application record.",
      notes: "Measured with 1,000 applications and 3,000 interviews.",
      tags: ["benchmark"],
      boardOrder: index,
      statusHistory: history,
      createdAt,
      updatedAt: createdAt,
    })
  }

  for (let index = 0; index < interviewCount; index++) {
    const application = applications[index % applications.length]
    const offsetDays = (index % 90) - 30
    const date = new Date("2026-12-02T09:00:00.000Z")
    date.setUTCDate(date.getUTCDate() + offsetDays)
    date.setUTCHours(9 + (index % 8), 0, 0, 0)

    interviews.push({
      id: `bench-interview-${index + 1}`,
      applicationId: application.id,
      type: types[index % types.length],
      scheduledAt: date.toISOString(),
      durationMinutes: 45,
      location: null,
      meetingUrl: null,
      interviewer: `Interviewer ${index + 1}`,
      notes: "Benchmark interview record.",
      outcome: outcomes[index % outcomes.length],
      createdAt: "2026-01-01T10:00:00.000Z",
      updatedAt: "2026-01-01T10:00:00.000Z",
    })
  }

  return { applications, interviews }
}

const workspace = makeWorkspace(1000, 3000)
const payload = JSON.stringify({
  state: {
    applications: workspace.applications,
    interviews: workspace.interviews,
    profile: { name: "Benchmark User", email: "bench@example.com", headline: "Staff Engineer" },
    preferences: {
      theme: "light",
      weekStartsOn: 1,
      pageSize: 25,
      demoBannerDismissed: true,
    },
    initialized: true,
    isDemoData: false,
  },
  version: 1,
})

const routes = [
  {
    name: "dashboard",
    path: "/",
    marker: "Total applications",
    waitForCharts: true,
  },
  {
    name: "applications",
    path: "/applications",
    marker: "Showing 1–25 of 1,000 applications",
  },
  {
    name: "pipeline",
    path: "/pipeline",
    marker: "Company 1000",
  },
  {
    name: "analytics",
    path: "/analytics",
    marker: "Response rate",
    waitForCharts: true,
  },
]

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

const browser = await chromium.launch()

async function newBenchPage() {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    timezoneId: "UTC",
    locale: "en-US",
  })
  await context.addInitScript(
    ({ key, raw }) => {
      window.localStorage.setItem(key, raw)
      window.__benchLongTasks = []
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            window.__benchLongTasks.push({
              start: entry.startTime,
              duration: entry.duration,
            })
          }
        }).observe({ type: "longtask", buffered: true })
      } catch {
        // Long task timing is best effort.
      }
    },
    { key: "trackora.store.v1", raw: payload },
  )
  const page = await context.newPage()
  return { context, page }
}

console.log(`Large workspace: ${workspace.applications.length} applications, ${workspace.interviews.length} interviews`)

for (const route of routes) {
  const samples = []

  for (let run = 0; run < coldRuns; run++) {
    const { context, page } = await newBenchPage()
    const started = Date.now()
    await page.goto(`${baseURL}${route.path}`, { waitUntil: "load" })
    await page.getByText(route.marker, { exact: false }).first().waitFor({ timeout: 60000 })
    if (route.waitForCharts) {
      await page.locator(".recharts-surface").first().waitFor({ timeout: 60000 })
    }
    const readyAt = await page.evaluate(() => performance.now())
    await page.waitForTimeout(750)
    const metrics = await page.evaluate(() => {
      const navigation = performance.getEntriesByType("navigation")[0]
      const longTasks = window.__benchLongTasks ?? []
      return {
        ready: performance.now(),
        ttfb: navigation ? navigation.responseStart : 0,
        domContentLoaded: navigation ? navigation.domContentLoadedEventEnd : 0,
        load: navigation ? navigation.loadEventEnd : 0,
        longTaskCount: longTasks.length,
        longTaskTotal: longTasks.reduce((total, task) => total + task.duration, 0),
      }
    })
    samples.push({
      wall: Date.now() - started,
      ready: readyAt,
      ...metrics,
    })
    await context.close()
  }

  console.log(
    `${route.name}: app-ready median ${median(samples.map((sample) => sample.ready)).toFixed(0)} ms · wall ${median(samples.map((sample) => sample.wall)).toFixed(0)} ms · long tasks ${median(samples.map((sample) => sample.longTaskCount))} / ${median(samples.map((sample) => sample.longTaskTotal)).toFixed(0)} ms`,
  )
}

console.log("First-load JS by route (cold context, encoded / decoded)")

for (const route of routes) {
  const { context, page } = await newBenchPage()
  await page.goto(`${baseURL}${route.path}`, { waitUntil: "networkidle" })
  await page.getByText(route.marker, { exact: false }).first().waitFor({ timeout: 60000 })
  const summary = await page.evaluate(() => {
    const scripts = performance
      .getEntriesByType("resource")
      .filter((entry) => entry.name.includes("/_next/static/") && entry.name.endsWith(".js"))
    return {
      count: scripts.length,
      encoded: scripts.reduce((total, entry) => total + (entry.encodedBodySize ?? 0), 0),
      decoded: scripts.reduce((total, entry) => total + (entry.decodedBodySize ?? 0), 0),
    }
  })
  console.log(
    `${route.name}: ${summary.count} chunks · ${(summary.encoded / 1024).toFixed(0)} KiB encoded / ${(summary.decoded / 1024).toFixed(0)} KiB decoded`,
  )
  await context.close()
}

await browser.close()
