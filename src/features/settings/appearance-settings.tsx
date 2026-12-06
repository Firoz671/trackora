"use client"

import type { ComponentType } from "react"
import {
  CheckCircle2Icon,
  MonitorIcon,
  MoonIcon,
  SunIcon,
} from "lucide-react"

import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { useTheme } from "@/providers/theme-provider"
import type { ThemePreference } from "@/types/domain"

function ThemePreview({ variant }: { variant: ThemePreference }) {
  if (variant === "system") {
    return (
      <div
        aria-hidden="true"
        className="flex h-16 overflow-hidden rounded-lg border border-border/80"
      >
        <div className="relative flex-1 bg-[#F5F7FB] p-2">
          <div className="h-full rounded-sm border border-[#E4E8F0] bg-white p-1.5">
            <div className="h-1.5 w-7 rounded-full bg-[#D9DFEA]" />
            <div className="mt-1 h-1 w-10 rounded-full bg-[#E9EDF4]" />
            <div className="mt-2 h-3 rounded-sm bg-[#574FDD]/15" />
          </div>
        </div>
        <div className="relative flex-1 bg-[#0B1020] p-2">
          <div className="h-full rounded-sm border border-white/10 bg-[#141B2D] p-1.5">
            <div className="h-1.5 w-7 rounded-full bg-white/15" />
            <div className="mt-1 h-1 w-10 rounded-full bg-white/10" />
            <div className="mt-2 h-3 rounded-sm bg-[#9A94F5]/25" />
          </div>
        </div>
      </div>
    )
  }

  const dark = variant === "dark"

  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-16 gap-1 overflow-hidden rounded-lg border p-1.5",
        dark
          ? "border-white/10 bg-[#0B1020]"
          : "border-[#E4E8F0] bg-[#F5F7FB]",
      )}
    >
      <div
        className={cn("w-4 rounded-sm", dark ? "bg-[#0F1629]" : "bg-white")}
      >
        <div className="mx-auto mt-2 size-1.5 rounded-full bg-[#574FDD]" />
        <div
          className={cn(
            "mx-auto mt-1.5 h-0.5 w-2 rounded-full",
            dark ? "bg-white/20" : "bg-[#D9DFEA]",
          )}
        />
        <div
          className={cn(
            "mx-auto mt-1 h-0.5 w-2 rounded-full",
            dark ? "bg-white/10" : "bg-[#E9EDF4]",
          )}
        />
      </div>
      <div className="flex-1">
        <div
          className={cn(
            "flex h-4 items-center rounded-sm border px-1",
            dark
              ? "border-white/10 bg-[#141B2D]"
              : "border-[#E4E8F0] bg-white",
          )}
        >
          <div
            className={cn(
              "h-0.5 w-6 rounded-full",
              dark ? "bg-white/20" : "bg-[#D9DFEA]",
            )}
          />
          <div className="ml-auto size-1.5 rounded-full bg-[#574FDD]" />
        </div>
        <div className="mt-1.5 flex gap-1">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className={cn(
                "h-7 flex-1 rounded-sm border",
                dark
                  ? "border-white/10 bg-[#141B2D]"
                  : "border-[#E4E8F0] bg-white",
              )}
            >
              <div
                className={cn(
                  "mx-1 mt-1 h-0.5 w-4 rounded-full",
                  dark ? "bg-white/15" : "bg-[#D9DFEA]",
                )}
              />
              <div
                className={cn(
                  "mx-1 mt-1 h-1 rounded-sm",
                  index === 0
                    ? "bg-[#574FDD]/30"
                    : dark
                      ? "bg-white/5"
                      : "bg-[#F0F3F9]",
                )}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const THEME_CHOICES: {
  value: ThemePreference
  label: string
  description: string
  icon: ComponentType<{
    className?: string
    "aria-hidden"?: boolean | "true" | "false"
  }>
}[] = [
  {
    value: "light",
    label: "Light",
    description: "Bright and focused for daytime work.",
    icon: SunIcon,
  },
  {
    value: "dark",
    label: "Dark",
    description: "Low-light comfort without losing clarity.",
    icon: MoonIcon,
  },
  {
    value: "system",
    label: "System",
    description: "Follows your device appearance.",
    icon: MonitorIcon,
  },
]

export function AppearanceSettings() {
  const { theme, resolvedTheme, setTheme } = useTheme()

  return (
    <Card aria-labelledby="settings-appearance-heading" className="gap-0">
      <div className="flex items-start gap-3 px-5 pt-5">
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/10">
          <SunIcon aria-hidden="true" className="size-4" />
        </span>
        <div>
          <h2
            id="settings-appearance-heading"
            className="text-base font-semibold tracking-[-0.01em]"
          >
            Appearance
          </h2>
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
            Choose how the workspace looks. System follows your device and
            updates automatically.
          </p>
        </div>
      </div>

      <div className="grid gap-3 px-5 pt-5 sm:grid-cols-3">
        {THEME_CHOICES.map((choice) => {
          const selected = theme === choice.value

          return (
            <button
              key={choice.value}
              type="button"
              aria-pressed={selected}
              onClick={() => setTheme(choice.value)}
              className={cn(
                "group rounded-xl border bg-card p-2.5 text-left transition-[border-color,box-shadow,background-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                selected
                  ? "border-primary/60 bg-primary/[0.035] shadow-xs ring-2 ring-primary/15"
                  : "border-border hover:border-foreground/20 hover:bg-muted/25",
              )}
            >
              <ThemePreview variant={choice.value} />
              <span className="mt-2.5 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  <choice.icon
                    aria-hidden="true"
                    className="size-3.5 text-muted-foreground"
                  />
                  {choice.label}
                </span>
                {selected ? (
                  <CheckCircle2Icon
                    aria-hidden="true"
                    className="size-3.5 text-primary"
                  />
                ) : null}
              </span>
              <span className="mt-0.5 block text-[11px] leading-5 text-muted-foreground">
                {choice.description}
              </span>
            </button>
          )
        })}
      </div>

      <p className="mt-4 border-t border-border/70 px-5 py-3 text-[11px] text-muted-foreground">
        Currently showing{" "}
        <span className="font-medium text-foreground">{resolvedTheme}</span>
        {theme === "system" ? " (from your system preference)" : ""}.
      </p>
    </Card>
  )
}
