import type { Metadata } from "next"

import { PipelineView } from "@/features/pipeline/pipeline-view"

export const metadata: Metadata = {
  title: "Pipeline",
  description:
    "Move roles through six stages with accessible drag and drop, and keep every status change in the application history.",
}

export default function PipelinePage() {
  return <PipelineView />
}
