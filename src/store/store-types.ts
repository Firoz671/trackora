import type { ApplicationsSlice } from "@/store/slices/applications-slice"
import type { InterviewsSlice } from "@/store/slices/interviews-slice"
import type { MetaSlice } from "@/store/slices/meta-slice"
import type { SettingsSlice } from "@/store/slices/settings-slice"

export type TrackoraState = ApplicationsSlice &
  InterviewsSlice &
  MetaSlice &
  SettingsSlice
