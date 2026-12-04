"use client"

import type { ReactNode } from "react"

import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { StoreHydrator } from "@/providers/store-hydrator"
import {
  ThemeProvider,
  useTheme,
} from "@/providers/theme-provider"

function ThemedToaster() {
  const { resolvedTheme } = useTheme()

  return (
    <Toaster
      theme={resolvedTheme}
      position="bottom-right"
      closeButton
      richColors={false}
    />
  )
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <TooltipProvider delay={350}>
        <StoreHydrator />
        {children}
        <ThemedToaster />
      </TooltipProvider>
    </ThemeProvider>
  )
}
