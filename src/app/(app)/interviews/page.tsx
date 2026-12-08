import type { Metadata } from "next"

import { InterviewsView } from "@/features/interviews/interviews-view"

export const metadata: Metadata = {
  title: "Interviews",
  description:
    "Schedule, reschedule, and record outcomes for every conversation, linked to its application.",
}

export default function InterviewsPage() {
  return <InterviewsView />
}
