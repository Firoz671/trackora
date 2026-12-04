import type { Metadata } from "next"

import { SettingsView } from "@/features/settings/settings-view"

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Appearance, workspace profile, and local data controls for Trackora.",
}

export default function SettingsPage() {
  return <SettingsView />
}
