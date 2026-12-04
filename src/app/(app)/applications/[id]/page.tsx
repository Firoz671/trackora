import type { Metadata } from "next"

import { ApplicationDetailView } from "@/features/applications/application-detail-view"

export const instant = false

export const metadata: Metadata = {
  title: "Application",
  description:
    "A read-only preview of a single application. The full detail workspace arrives in Phase III.",
}

export default async function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <ApplicationDetailView applicationId={id} />
}
