import type { Metadata } from "next"

import { SettingsView } from "@/features/settings/settings-view"

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Manage your Trackora profile, appearance, preferences, exports, imports, and local workspace data.",
}

export default function SettingsPage() {
  return <SettingsView />
}
