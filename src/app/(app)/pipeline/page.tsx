import type { Metadata } from "next"

import { PipelineView } from "@/features/pipeline/pipeline-view"

export const metadata: Metadata = {
  title: "Pipeline",
  description:
    "A read-only preview of your application pipeline by stage. Interactive drag-and-drop arrives in Phase III.",
}

export default function PipelinePage() {
  return <PipelineView />
}
