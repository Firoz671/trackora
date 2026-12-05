import { render, screen } from "@testing-library/react"
import type { AnchorHTMLAttributes, ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import AnalyticsPage from "@/app/(app)/analytics/page"
import ApplicationsPage from "@/app/(app)/applications/page"
import DashboardPage from "@/app/(app)/page"
import InterviewsPage from "@/app/(app)/interviews/page"
import PipelinePage from "@/app/(app)/pipeline/page"
import SettingsPage from "@/app/(app)/settings/page"
import { AppShell } from "@/components/layout/app-shell"
import { TooltipProvider } from "@/components/ui/tooltip"
import { createDemoData } from "@/lib/seed"
import { ThemeProvider } from "@/providers/theme-provider"
import { useTrackora } from "@/store/trackora-store"

vi.mock("next/dynamic", () => ({
  default: () => () => <div data-testid="deferred-chart" />,
}))
vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))
vi.mock("next/navigation", () => ({
  notFound: vi.fn(),
  usePathname: () => "/",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

const demo = createDemoData(new Date(2026, 11, 2, 9, 0, 0))

function renderRoute(element: ReactNode) {
  return render(<ThemeProvider>{element}</ThemeProvider>)
}

function renderShell(element: ReactNode) {
  return render(
    <ThemeProvider>
      <TooltipProvider>
        <AppShell>{element}</AppShell>
      </TooltipProvider>
    </ThemeProvider>,
  )
}

function expectAccessiblePage() {
  const headings = screen.getAllByRole("heading", { level: 1 })
  expect(headings).toHaveLength(1)
  expect(headings[0]).toHaveAccessibleName()

  for (const button of screen.queryAllByRole("button")) {
    expect(button).toHaveAccessibleName()
  }

  for (const link of screen.queryAllByRole("link")) {
    expect(link).toHaveAccessibleName()
  }
}

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })

  useTrackora.setState({
    hasHydrated: true,
    applications: demo.applications,
    interviews: demo.interviews,
    profile: demo.profile,
    preferences: demo.preferences,
    initialized: true,
    isDemoData: false,
    storageError: null,
    storageWarning: null,
  })
})

describe("route placeholders", () => {
  it("renders the dashboard with one accessible heading", () => {
    renderRoute(<DashboardPage />)

    expectAccessiblePage()
  })

  it("renders the applications preview with one accessible heading", () => {
    renderRoute(<ApplicationsPage />)

    expectAccessiblePage()
  })

  it("renders the interviews preview with one accessible heading", () => {
    renderRoute(<InterviewsPage />)

    expectAccessiblePage()
  })

  it("renders the pipeline preview with one accessible heading", () => {
    renderRoute(<PipelinePage />)

    expectAccessiblePage()
  })

  it("renders the analytics preview with one accessible heading", () => {
    renderRoute(<AnalyticsPage />)

    expectAccessiblePage()
  })

  it("renders the settings page with one accessible heading", () => {
    renderRoute(<SettingsPage />)

    expectAccessiblePage()
  })
})

describe("app shell accessibility", () => {
  it("exposes the skip link and landmark regions", () => {
    renderShell(<h1>Dashboard</h1>)

    expect(
      screen.getByRole("link", { name: "Skip to content" }),
    ).toHaveAttribute("href", "#main-content")
    expect(screen.getByRole("banner")).toBeInTheDocument()
    expect(
      screen.getByRole("navigation", { name: "Primary" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content")
    expect(screen.getByRole("contentinfo")).toBeInTheDocument()
  })
})
