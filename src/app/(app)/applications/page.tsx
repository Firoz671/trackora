import type { Metadata } from "next"
import { Suspense } from "react"

import { PageSkeleton } from "@/components/shared/page-skeleton"
import { ApplicationsView } from "@/features/applications/applications-view"

export const metadata: Metadata = {
  title: "Applications",
  description:
    "Search, filter, and manage every role tracked in Trackora, with a complete detail view for each application.",
}

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<PageSkeleton cards={2} blocks={1} />}>
      <ApplicationsView />
    </Suspense>
  )
}
