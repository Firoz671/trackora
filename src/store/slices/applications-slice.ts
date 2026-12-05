import type { StateCreator } from "zustand"

import { systemClock, type Clock } from "@/lib/clock"
import { createId } from "@/lib/ids"
import {
  applicationInputSchema,
  applicationPatchSchema,
  statusSchema,
} from "@/lib/validation"
import type {
  Application,
  ApplicationInput,
  ApplicationPatch,
  ApplicationStatus,
} from "@/types/domain"
import type { TrackoraState } from "@/store/store-types"

export interface ApplicationsSlice {
  applications: Application[]
  replaceApplications: (applications: Application[]) => void
  addApplication: (input: ApplicationInput) => Application
  updateApplication: (id: string, patch: ApplicationPatch) => void
  deleteApplication: (id: string) => void
  changeApplicationStatus: (
    id: string,
    status: ApplicationStatus,
    note?: string,
  ) => void
}

export function createApplicationsSlice(
  clock: Clock = systemClock,
): StateCreator<TrackoraState, [], [], ApplicationsSlice> {
  return (set, get) => ({
    applications: [],

    replaceApplications: (applications) => {
      set({
        applications,
        lastMutationAt: clock().getTime(),
      })
    },

    addApplication: (input) => {
      const parsed = applicationInputSchema.parse(input)
      const now = clock()
      const createdAt = now.toISOString()
      const boardOrder = get().applications.reduce(
        (nextOrder, application) =>
          application.status === parsed.status
            ? Math.max(nextOrder, application.boardOrder + 1)
            : nextOrder,
        0,
      )

      const application: Application = {
        id: createId("app"),
        company: parsed.company,
        role: parsed.role,
        location: parsed.location,
        workMode: parsed.workMode,
        employmentType: parsed.employmentType,
        salary: parsed.salary,
        status: parsed.status,
        appliedAt: parsed.appliedAt,
        jobUrl: parsed.jobUrl,
        source: parsed.source,
        description: parsed.description,
        notes: parsed.notes,
        tags: parsed.tags,
        boardOrder,
        statusHistory: [
          {
            status: parsed.status,
            changedAt: createdAt,
            note: null,
          },
        ],
        createdAt,
        updatedAt: createdAt,
      }

      set((state) => ({
        applications: [...state.applications, application],
        lastMutationAt: now.getTime(),
      }))

      return application
    },

    updateApplication: (id, patch) => {
      const parsed = applicationPatchSchema.parse(patch)
      if (!get().applications.some((application) => application.id === id)) {
        return
      }

      const now = clock()
      const updatedAt = now.toISOString()

      set((state) => ({
        applications: state.applications.map((application) =>
          application.id === id
            ? { ...application, ...parsed, updatedAt }
            : application,
        ),
        lastMutationAt: now.getTime(),
      }))
    },

    deleteApplication: (id) => {
      if (!get().applications.some((application) => application.id === id)) {
        return
      }

      const now = clock()

      set((state) => ({
        applications: state.applications.filter(
          (application) => application.id !== id,
        ),
        interviews: state.interviews.filter(
          (interview) => interview.applicationId !== id,
        ),
        lastMutationAt: now.getTime(),
      }))
    },

    changeApplicationStatus: (id, status, note) => {
      const parsedStatus = statusSchema.parse(status)
      const application = get().applications.find(
        (candidate) => candidate.id === id,
      )

      if (!application || application.status === parsedStatus) {
        return
      }

      const now = clock()
      const lastChange =
        application.statusHistory[application.statusHistory.length - 1]
      const lastChangedAt = lastChange ? Date.parse(lastChange.changedAt) : NaN
      const changedAt = new Date(
        Math.max(
          now.getTime(),
          Number.isFinite(lastChangedAt) ? lastChangedAt + 1 : now.getTime(),
        ),
      ).toISOString()
      const boardOrder = get().applications.reduce(
        (nextOrder, candidate) =>
          candidate.status === parsedStatus
            ? Math.max(nextOrder, candidate.boardOrder + 1)
            : nextOrder,
        0,
      )
      const trimmedNote = note?.trim() || null

      set((state) => ({
        applications: state.applications.map((candidate) =>
          candidate.id === id
            ? {
                ...candidate,
                status: parsedStatus,
                boardOrder,
                statusHistory: [
                  ...candidate.statusHistory,
                  {
                    status: parsedStatus,
                    changedAt,
                    note: trimmedNote,
                  },
                ],
                updatedAt: changedAt,
              }
            : candidate,
        ),
        lastMutationAt: now.getTime(),
      }))
    },
  })
}
