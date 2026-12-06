"use client"

import { toast } from "sonner"

import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useTrackora } from "@/store/trackora-store"
import type {
  DefaultView,
  PageSize,
} from "@/types/domain"

const DEFAULT_VIEW_OPTIONS: { value: DefaultView; label: string }[] = [
  { value: "list", label: "List" },
  { value: "board", label: "Board" },
]

const WEEK_START_OPTIONS = [
  { value: "1", label: "Monday" },
  { value: "0", label: "Sunday" },
] as const

const PAGE_SIZE_OPTIONS: { value: PageSize; label: string }[] = [
  { value: 10, label: "10 per page" },
  { value: 25, label: "25 per page" },
  { value: 50, label: "50 per page" },
]

export function PreferencesForm() {
  const preferences = useTrackora((state) => state.preferences)
  const updatePreferences = useTrackora(
    (state) => state.updatePreferences,
  )

  const save = (
    patch: Parameters<typeof updatePreferences>[0],
    message: string,
  ) => {
    updatePreferences(patch)
    toast.success(message, { duration: 1800 })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="preferences-default-view">Default applications view</Label>
        <Select
          items={DEFAULT_VIEW_OPTIONS}
          value={preferences.defaultView}
          onValueChange={(value) => {
            if (value === "list" || value === "board") {
              save({ defaultView: value }, "Default view saved")
            }
          }}
        >
          <SelectTrigger id="preferences-default-view" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {DEFAULT_VIEW_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="preferences-week-start">Week starts on</Label>
          <Select
            items={[...WEEK_START_OPTIONS]}
            value={String(preferences.weekStartsOn)}
            onValueChange={(value) => {
              if (value === "0" || value === "1") {
                save(
                  { weekStartsOn: value === "0" ? 0 : 1 },
                  "Week start saved",
                )
              }
            }}
          >
            <SelectTrigger id="preferences-week-start" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WEEK_START_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="preferences-page-size">Applications per page</Label>
          <Select
            items={PAGE_SIZE_OPTIONS.map((option) => ({
              value: String(option.value),
              label: option.label,
            }))}
            value={String(preferences.pageSize)}
            onValueChange={(value) => {
              const parsed = Number(value)
              if (parsed === 10 || parsed === 25 || parsed === 50) {
                save({ pageSize: parsed }, "Page size saved")
              }
            }}
          >
            <SelectTrigger id="preferences-page-size" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_SIZE_OPTIONS.map((option) => (
                <SelectItem
                  key={option.value}
                  value={String(option.value)}
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <p
        role="status"
        aria-live="polite"
        className="text-[11px] leading-5 text-muted-foreground"
      >
        Preferences save automatically in this browser.
      </p>
    </div>
  )
}
