import { describe, expect, it } from "vitest"
import type { StateStorage } from "zustand/middleware"

import { STORAGE_WRITE_WARNING } from "@/lib/storage"
import { createTrackoraStore } from "@/store/trackora-store"
import type { ApplicationInput, InterviewInput } from "@/types/domain"

function createMemoryStorage() {
  const values = new Map<string, string>()

  const storage: StateStorage = {
    getItem: (name) => values.get(name) ?? null,
    setItem: (name, value) => {
      values.set(name, value)
    },
    removeItem: (name) => {
      values.delete(name)
    },
  }

  return { storage, values }
}

function createFailingStorage() {
  const values = new Map<string, string>()
  let failing = true

  const storage: StateStorage = {
    getItem: (name) => values.get(name) ?? null,
    setItem: (name, value) => {
      if (failing) throw new Error("quota exceeded")
      values.set(name, value)
    },
    removeItem: (name) => {
      values.delete(name)
    },
  }

  return {
    storage,
    values,
    setFailing: (value: boolean) => {
      failing = value
    },
  }
}

function createClock(start = "2026-01-02T09:00:00.000Z") {
  let current = new Date(start)

  return {
    clock: () => current,
    advance: (value: string) => {
      current = new Date(value)
    },
  }
}

function makeApplicationInput(
  overrides: Partial<ApplicationInput> = {},
): ApplicationInput {
  return {
    company: "Acme",
    role: "Frontend Engineer",
    location: "Remote",
    workMode: "remote",
    employmentType: "full-time",
    salary: null,
    status: "applied",
    appliedAt: "2026-01-05",
    jobUrl: "https://example.com/jobs/frontend",
    source: "Referral",
    description: "Build the product.",
    notes: "A warm introduction.",
    tags: ["React", "Remote"],
    ...overrides,
  }
}

function makeInterviewInput(
  applicationId: string,
  overrides: Partial<InterviewInput> = {},
): InterviewInput {
  return {
    applicationId,
    type: "technical",
    scheduledAt: "2026-01-10T15:00:00.000Z",
    durationMinutes: 60,
    location: null,
    meetingUrl: "https://meet.example.com/acme-technical",
    interviewer: "Sam Rivera",
    notes: "Pairing exercise.",
    outcome: "pending",
    ...overrides,
  }
}

describe("application CRUD actions", () => {
  it("adds applications with ids, clock timestamps, history, and board order", () => {
    const { storage, values } = createMemoryStorage()
    const { clock } = createClock()
    const store = createTrackoraStore("trackora-crud-add", storage, clock)

    const first = store.getState().addApplication(makeApplicationInput())
    const second = store
      .getState()
      .addApplication(makeApplicationInput({ company: "Beta", status: "screening" }))
    const third = store
      .getState()
      .addApplication(makeApplicationInput({ company: "Gamma" }))

    expect(first.id).toMatch(/^app-/)
    expect(first.createdAt).toBe("2026-01-02T09:00:00.000Z")
    expect(first.updatedAt).toBe("2026-01-02T09:00:00.000Z")
    expect(first.statusHistory).toEqual([
      {
        status: "applied",
        changedAt: "2026-01-02T09:00:00.000Z",
        note: null,
      },
    ])
    expect(first.boardOrder).toBe(0)
    expect(second.boardOrder).toBe(0)
    expect(third.boardOrder).toBe(1)
    expect(store.getState().applications).toHaveLength(3)
    expect(values.get("trackora-crud-add")).toContain(first.id)
  })

  it("updates application fields and updatedAt without rewriting history", () => {
    const { storage } = createMemoryStorage()
    const { clock, advance } = createClock()
    const store = createTrackoraStore("trackora-crud-update", storage, clock)
    const created = store.getState().addApplication(makeApplicationInput())
    const history = created.statusHistory

    advance("2026-01-04T12:30:00.000Z")
    store.getState().updateApplication(created.id, {
      role: "Senior Frontend Engineer",
      notes: "Updated notes.",
      salary: { min: 100_000, max: 120_000, currency: "USD", period: "year" },
    })

    const updated = store.getState().applications[0]!
    expect(updated.role).toBe("Senior Frontend Engineer")
    expect(updated.notes).toBe("Updated notes.")
    expect(updated.salary).toEqual({
      min: 100_000,
      max: 120_000,
      currency: "USD",
      period: "year",
    })
    expect(updated.updatedAt).toBe("2026-01-04T12:30:00.000Z")
    expect(updated.statusHistory).toEqual(history)
  })

  it("ignores updates for unknown applications", () => {
    const { storage } = createMemoryStorage()
    const { clock } = createClock()
    const store = createTrackoraStore("trackora-crud-update-missing", storage, clock)
    store.getState().addApplication(makeApplicationInput())
    const before = store.getState()

    store.getState().updateApplication("missing", { role: "Nope" })

    expect(store.getState().applications).toBe(before.applications)
    expect(store.getState().lastMutationAt).toBe(before.lastMutationAt)
  })

  it("appends status history, reindexes board order, and is a no-op for the same status", () => {
    const { storage } = createMemoryStorage()
    const { clock, advance } = createClock()
    const store = createTrackoraStore("trackora-crud-status", storage, clock)
    const first = store.getState().addApplication(makeApplicationInput())
    store.getState().addApplication(
      makeApplicationInput({ company: "Beta", status: "screening" }),
    )

    advance("2026-01-06T10:00:00.000Z")
    store.getState().changeApplicationStatus(first.id, "screening", "  Recruiter call  ")

    const moved = store
      .getState()
      .applications.find((application) => application.id === first.id)!
    expect(moved.status).toBe("screening")
    expect(moved.updatedAt).toBe("2026-01-06T10:00:00.000Z")
    expect(moved.statusHistory).toHaveLength(2)
    expect(moved.statusHistory[1]).toEqual({
      status: "screening",
      changedAt: "2026-01-06T10:00:00.000Z",
      note: "Recruiter call",
    })
    expect(moved.boardOrder).toBe(1)

    const beforeNoop = store.getState()
    store.getState().changeApplicationStatus(first.id, "screening")

    expect(store.getState().applications).toBe(beforeNoop.applications)
    expect(store.getState().lastMutationAt).toBe(beforeNoop.lastMutationAt)
  })

  it("keeps status history chronological when the clock moves backwards", () => {
    const { storage } = createMemoryStorage()
    const { clock, advance } = createClock("2026-01-10T10:00:00.000Z")
    const store = createTrackoraStore("trackora-crud-status-clock", storage, clock)
    const created = store.getState().addApplication(makeApplicationInput())

    advance("2026-01-01T10:00:00.000Z")
    store.getState().changeApplicationStatus(created.id, "screening")

    const moved = store.getState().applications[0]!
    expect(Date.parse(moved.statusHistory[1]!.changedAt)).toBeGreaterThan(
      Date.parse(moved.statusHistory[0]!.changedAt),
    )
  })

  it("deletes an application and cascades to its interviews", () => {
    const { storage } = createMemoryStorage()
    const { clock } = createClock()
    const store = createTrackoraStore("trackora-crud-delete", storage, clock)
    const target = store.getState().addApplication(makeApplicationInput())
    const survivor = store
      .getState()
      .addApplication(makeApplicationInput({ company: "Beta" }))
    store.getState().addInterview(makeInterviewInput(target.id))
    store.getState().addInterview(makeInterviewInput(target.id, { type: "final" }))
    store.getState().addInterview(makeInterviewInput(survivor.id))

    store.getState().deleteApplication(target.id)

    expect(
      store.getState().applications.map((application) => application.id),
    ).toEqual([survivor.id])
    expect(
      store.getState().interviews.map((interview) => interview.applicationId),
    ).toEqual([survivor.id])
  })
})

describe("interview CRUD actions", () => {
  it("adds interviews linked to an existing application", () => {
    const { storage, values } = createMemoryStorage()
    const { clock } = createClock()
    const store = createTrackoraStore("trackora-crud-interview-add", storage, clock)
    const application = store.getState().addApplication(makeApplicationInput())

    const interview = store
      .getState()
      .addInterview(makeInterviewInput(application.id))

    expect(interview.id).toMatch(/^int-/)
    expect(interview.createdAt).toBe("2026-01-02T09:00:00.000Z")
    expect(interview.updatedAt).toBe("2026-01-02T09:00:00.000Z")
    expect(interview.applicationId).toBe(application.id)
    expect(values.get("trackora-crud-interview-add")).toContain(interview.id)
  })

  it("rejects interviews for an unknown application", () => {
    const { storage } = createMemoryStorage()
    const { clock } = createClock()
    const store = createTrackoraStore("trackora-crud-interview-orphan", storage, clock)

    expect(() =>
      store.getState().addInterview(makeInterviewInput("missing")),
    ).toThrow(/existing application/i)
    expect(store.getState().interviews).toHaveLength(0)
  })

  it("updates and deletes interviews without touching the application", () => {
    const { storage } = createMemoryStorage()
    const { clock, advance } = createClock()
    const store = createTrackoraStore("trackora-crud-interview-update", storage, clock)
    const application = store.getState().addApplication(makeApplicationInput())
    const interview = store
      .getState()
      .addInterview(makeInterviewInput(application.id))

    advance("2026-01-08T08:00:00.000Z")
    store.getState().updateInterview(interview.id, {
      outcome: "passed",
      notes: "Strong conversation.",
    })

    const updated = store.getState().interviews[0]!
    expect(updated.outcome).toBe("passed")
    expect(updated.notes).toBe("Strong conversation.")
    expect(updated.updatedAt).toBe("2026-01-08T08:00:00.000Z")
    expect(store.getState().applications[0]!.id).toBe(application.id)

    store.getState().deleteInterview(interview.id)
    expect(store.getState().interviews).toHaveLength(0)
    expect(store.getState().applications).toHaveLength(1)
  })
})

describe("CRUD persistence", () => {
  it("survives a reload after create, update, status change, and interview creation", async () => {
    const { storage } = createMemoryStorage()
    const name = "trackora-crud-rehydrate"
    const { clock, advance } = createClock()
    const store = createTrackoraStore(name, storage, clock)
    const application = store.getState().addApplication(makeApplicationInput())

    advance("2026-01-03T09:00:00.000Z")
    store.getState().updateApplication(application.id, { notes: "Persisted." })
    store.getState().changeApplicationStatus(application.id, "screening")
    const interview = store
      .getState()
      .addInterview(makeInterviewInput(application.id))

    const nextLaunch = createTrackoraStore(name, storage, clock)
    await nextLaunch.persist.rehydrate()

    const restored = nextLaunch.getState()
    expect(restored.applications).toHaveLength(1)
    expect(restored.applications[0]!.status).toBe("screening")
    expect(restored.applications[0]!.statusHistory).toHaveLength(2)
    expect(restored.applications[0]!.notes).toBe("Persisted.")
    expect(restored.interviews).toHaveLength(1)
    expect(restored.interviews[0]!.id).toBe(interview.id)
  })

  it("raises the storage warning when a CRUD write fails and clears it after recovery", () => {
    const { storage, setFailing } = createFailingStorage()
    const { clock } = createClock()
    const store = createTrackoraStore("trackora-crud-warning", storage, clock)

    const application = store.getState().addApplication(makeApplicationInput())
    expect(store.getState().storageWarning).toBe(STORAGE_WRITE_WARNING)

    store.getState().updateApplication(application.id, { notes: "Still local." })
    expect(store.getState().storageWarning).toBe(STORAGE_WRITE_WARNING)

    store.getState().changeApplicationStatus(application.id, "screening")
    expect(store.getState().storageWarning).toBe(STORAGE_WRITE_WARNING)

    const interview = store
      .getState()
      .addInterview(makeInterviewInput(application.id))
    expect(store.getState().storageWarning).toBe(STORAGE_WRITE_WARNING)

    store.getState().updateInterview(interview.id, { outcome: "passed" })
    expect(store.getState().storageWarning).toBe(STORAGE_WRITE_WARNING)

    setFailing(false)
    store.getState().deleteInterview(interview.id)
    expect(store.getState().storageWarning).toBeNull()
  })
})
