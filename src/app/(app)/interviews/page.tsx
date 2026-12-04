import type { Metadata } from "next"

import { InterviewsView } from "@/features/interviews/interviews-view"

export const metadata: Metadata = {
  title: "Interviews",
  description:
    "A read-only preview of upcoming interviews and recent outcomes. Full interview management arrives in Phase III.",
}

export default function InterviewsPage() {
  return <InterviewsView />
}
