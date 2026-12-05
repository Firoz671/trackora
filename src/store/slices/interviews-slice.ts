import type { StateCreator } from "zustand"

import { systemClock, type Clock } from "@/lib/clock"
import { createId } from "@/lib/ids"
import { interviewInputSchema, interviewPatchSchema } from "@/lib/validation"
import type {
  Interview,
  InterviewInput,
  InterviewPatch,
} from "@/types/domain"
import type { TrackoraState } from "@/store/store-types"

export interface InterviewsSlice {
  interviews: Interview[]
  replaceInterviews: (interviews: Interview[]) => void
  addInterview: (input: InterviewInput) => Interview
  updateInterview: (id: string, patch: InterviewPatch) => void
  deleteInterview: (id: string) => void
}

export function createInterviewsSlice(
  clock: Clock = systemClock,
): StateCreator<TrackoraState, [], [], InterviewsSlice> {
  return (set, get) => ({
    interviews: [],

    replaceInterviews: (interviews) => {
      set({
        interviews,
        lastMutationAt: clock().getTime(),
      })
    },

    addInterview: (input) => {
      const parsed = interviewInputSchema.parse(input)

      if (
        !get().applications.some(
          (application) => application.id === parsed.applicationId,
        )
      ) {
        throw new Error("Interview must reference an existing application.")
      }

      const now = clock()
      const timestamp = now.toISOString()
      const interview: Interview = {
        id: createId("int"),
        applicationId: parsed.applicationId,
        type: parsed.type,
        scheduledAt: parsed.scheduledAt,
        durationMinutes: parsed.durationMinutes,
        location: parsed.location,
        meetingUrl: parsed.meetingUrl,
        interviewer: parsed.interviewer,
        notes: parsed.notes,
        outcome: parsed.outcome,
        createdAt: timestamp,
        updatedAt: timestamp,
      }

      set((state) => ({
        interviews: [...state.interviews, interview],
        lastMutationAt: now.getTime(),
      }))

      return interview
    },

    updateInterview: (id, patch) => {
      const parsed = interviewPatchSchema.parse(patch)
      if (!get().interviews.some((interview) => interview.id === id)) {
        return
      }

      const now = clock()
      const updatedAt = now.toISOString()

      set((state) => ({
        interviews: state.interviews.map((interview) =>
          interview.id === id
            ? { ...interview, ...parsed, updatedAt }
            : interview,
        ),
        lastMutationAt: now.getTime(),
      }))
    },

    deleteInterview: (id) => {
      if (!get().interviews.some((interview) => interview.id === id)) {
        return
      }

      const now = clock()

      set((state) => ({
        interviews: state.interviews.filter((interview) => interview.id !== id),
        lastMutationAt: now.getTime(),
      }))
    },
  })
}
