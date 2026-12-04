import type { Metadata } from "next"

import { DashboardView } from "@/features/dashboard/dashboard-view"

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Your job search at a glance: application activity, pipeline health, recent roles, and upcoming interviews.",
}

export default function DashboardPage() {
  return <DashboardView />
}
