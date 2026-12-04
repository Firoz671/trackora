import type { Metadata } from "next"

import { ApplicationsView } from "@/features/applications/applications-view"

export const metadata: Metadata = {
  title: "Applications",
  description:
    "A preview of every role tracked in Trackora. The full applications workspace arrives in Phase III.",
}

export default function ApplicationsPage() {
  return <ApplicationsView />
}
