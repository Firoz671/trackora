import type { Metadata } from "next"
import { Suspense } from "react"

import { PageSkeleton } from "@/components/shared/page-skeleton"
import { AnalyticsView } from "@/features/analytics/analytics-view"

export const metadata: Metadata = {
  title: "Analytics",
  description:
    "Response and interview rates, stage conversion, application trends, and source breakdowns from your local Trackora workspace.",
}

export default function AnalyticsPage() {
  return (
    <Suspense fallback={<PageSkeleton cards={4} blocks={2} />}>
      <AnalyticsView />
    </Suspense>
  )
}
