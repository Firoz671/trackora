import { afterEach, describe, expect, it, vi } from "vitest"

import { STORAGE_KEY } from "@/lib/constants"
import { resolveTheme, THEME_COLORS, themeInitScript } from "@/lib/theme"

function mockMatchMedia(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

afterEach(() => {
  window.localStorage.clear()
  document.documentElement.classList.remove("dark")
  document.documentElement.style.colorScheme = ""
  vi.restoreAllMocks()
})

describe("theme resolution", () => {
  it("uses an explicit preference over the system theme", () => {
    expect(resolveTheme("light", true)).toBe("light")
    expect(resolveTheme("dark", false)).toBe("dark")
  })

  it("follows the system theme when set to system", () => {
    expect(resolveTheme("system", true)).toBe("dark")
    expect(resolveTheme("system", false)).toBe("light")
  })

  it("exposes the correct browser chrome colors", () => {
    expect(THEME_COLORS.light).toBe("#F5F7FB")
    expect(THEME_COLORS.dark).toBe("#0B1020")
  })
})

describe("pre-paint theme script", () => {
  it("applies a saved dark preference before React renders", () => {
    mockMatchMedia(false)
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        state: { preferences: { theme: "dark" } },
        version: 1,
      }),
    )

    window.eval(themeInitScript)

    expect(document.documentElement.classList.contains("dark")).toBe(true)
    expect(document.documentElement.style.colorScheme).toBe("dark")
  })

  it("resolves the system preference when no choice is saved", () => {
    mockMatchMedia(true)

    window.eval(themeInitScript)

    expect(document.documentElement.classList.contains("dark")).toBe(true)
    expect(document.documentElement.style.colorScheme).toBe("dark")
  })

  it("falls back to the system preference when storage contains invalid JSON", () => {
    mockMatchMedia(true)
    window.localStorage.setItem(STORAGE_KEY, "{invalid")

    window.eval(themeInitScript)

    expect(document.documentElement.classList.contains("dark")).toBe(true)
    expect(document.documentElement.style.colorScheme).toBe("dark")
  })

  it("falls back to light when storage and the system preference both fail", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation(() => {
        throw new Error("matchMedia blocked")
      }),
    })
    window.localStorage.setItem(STORAGE_KEY, "{invalid")

    window.eval(themeInitScript)

    expect(document.documentElement.classList.contains("dark")).toBe(false)
    expect(document.documentElement.style.colorScheme).toBe("light")
  })
})
