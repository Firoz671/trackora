import type { StateCreator } from "zustand"

import type { Interview } from "@/types/domain"
import type { TrackoraState } from "@/store/store-types"

export interface InterviewsSlice {
  interviews: Interview[]
  replaceInterviews: (interviews: Interview[]) => void
}

export const createInterviewsSlice: StateCreator<
  TrackoraState,
  [],
  [],
  InterviewsSlice
> = (set) => ({
  interviews: [],
  replaceInterviews: (interviews) => {
    set({
      interviews,
      lastMutationAt: Date.now(),
    })
  },
})
