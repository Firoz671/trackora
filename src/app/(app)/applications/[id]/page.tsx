import type { Metadata } from "next"

import { ApplicationDetailView } from "@/features/applications/application-detail-view"

export const instant = false

export const metadata: Metadata = {
  title: "Application",
  description:
    "The full story for one application: status history, interviews, notes, and next steps.",
}

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <ApplicationDetailView applicationId={id} />
}
