import type { Metadata } from "next"

import { AnalyticsView } from "@/features/analytics/analytics-view"

export const metadata: Metadata = {
  title: "Analytics",
  description:
    "A preview of the deeper analytics planned for Trackora. Advanced, outcome-aware insight is deferred to Phase IV.",
}

export default function AnalyticsPage() {
  return <AnalyticsView />
}
