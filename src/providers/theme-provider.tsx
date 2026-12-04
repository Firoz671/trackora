"use client"

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"

import {
  resolveTheme,
  THEME_COLORS,
  type ResolvedTheme,
} from "@/lib/theme"
import { useTrackora } from "@/store/trackora-store"
import type { ThemePreference } from "@/types/domain"

interface ThemeContextValue {
  theme: ThemePreference
  resolvedTheme: ResolvedTheme
  setTheme: (theme: ThemePreference) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useTrackora((state) => state.preferences.theme)
  const updatePreferences = useTrackora(
    (state) => state.updatePreferences,
  )
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light")

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")

    const applyTheme = () => {
      const nextTheme = resolveTheme(theme, mediaQuery.matches)
      const root = document.documentElement

      root.classList.toggle("dark", nextTheme === "dark")
      root.style.colorScheme = nextTheme
      setResolvedTheme(nextTheme)

      document
        .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
        .forEach((meta) => {
          meta.setAttribute("content", THEME_COLORS[nextTheme])
        })
    }

    applyTheme()
    mediaQuery.addEventListener("change", applyTheme)

    return () => {
      mediaQuery.removeEventListener("change", applyTheme)
    }
  }, [theme])

  const setTheme = (nextTheme: ThemePreference) => {
    updatePreferences({ theme: nextTheme })
  }

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider.")
  }

  return context
}
