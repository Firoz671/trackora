import type { StateCreator } from "zustand"

import type { Application } from "@/types/domain"
import type { TrackoraState } from "@/store/store-types"

export interface ApplicationsSlice {
  applications: Application[]
  replaceApplications: (applications: Application[]) => void
}

export const createApplicationsSlice: StateCreator<
  TrackoraState,
  [],
  [],
  ApplicationsSlice
> = (set) => ({
  applications: [],
  replaceApplications: (applications) => {
    set({
      applications,
      lastMutationAt: Date.now(),
    })
  },
})
