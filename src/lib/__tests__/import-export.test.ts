import { afterEach, describe, expect, it, vi } from "vitest"

import { STORAGE_VERSION } from "@/lib/constants"
import {
  APP_VERSION,
  createApplicationsCsv,
  createExportEnvelope,
  createInterviewsCsv,
  downloadCsvExport,
  downloadJsonExport,
  exportFilename,
  getImportPreview,
  ImportValidationError,
  MAX_IMPORT_BYTES,
  parseImportFile,
  parseImportText,
  serializeExportEnvelope,
} from "@/lib/import-export"
import { createDemoData } from "@/lib/seed"
import type { Application } from "@/types/domain"

const NOW = new Date(2026, 11, 5, 9, 30, 0)
const demo = createDemoData(new Date(2026, 11, 2, 9, 0, 0))
const source = {
  applications: demo.applications,
  interviews: demo.interviews,
  profile: demo.profile,
  preferences: demo.preferences,
}

function makeApplication(
  overrides: Partial<Application> = {},
): Application {
  return {
    id: "app-1",
    company: "Acme, Inc.",
    role: 'Senior "Frontend" Engineer',
    location: "Remote",
    workMode: "remote",
    employmentType: "full-time",
    salary: null,
    status: "applied",
    appliedAt: "2026-01-05",
    jobUrl: null,
    source: "=SUM(A1:A2)",
    description: "Line one\nLine two",
    notes: "Notes",
    tags: ["React", "TypeScript"],
    boardOrder: 0,
    statusHistory: [
      {
        status: "applied",
        changedAt: "2026-01-05T09:00:00.000Z",
        note: null,
      },
    ],
    createdAt: "2026-01-05T09:00:00.000Z",
    updatedAt: "2026-01-05T09:00:00.000Z",
    ...overrides,
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe("export envelope", () => {
  it("includes the app, versions, export date, and workspace records", () => {
    const envelope = createExportEnvelope(source, NOW)

    expect(envelope).toMatchObject({
      app: "trackora",
      appVersion: APP_VERSION,
      schemaVersion: STORAGE_VERSION,
      exportedAt: NOW.toISOString(),
    })
    expect(envelope.applications).toEqual(source.applications)
    expect(envelope.interviews).toEqual(source.interviews)
    expect(envelope.profile).toEqual(source.profile)
    expect(envelope.preferences).toEqual(source.preferences)
  })

  it("round-trips through JSON without losing records", () => {
    const envelope = createExportEnvelope(source, NOW)
    const parsed = parseImportText(serializeExportEnvelope(envelope))

    expect(parsed.applications).toEqual(source.applications)
    expect(parsed.interviews).toEqual(source.interviews)
    expect(parsed.profile).toEqual(source.profile)
    expect(parsed.preferences).toEqual(source.preferences)
    expect(parsed.schemaVersion).toBe(STORAGE_VERSION)
  })

  it("uses dated filenames for every export kind", () => {
    expect(exportFilename("json", NOW)).toBe(
      "trackora-backup-2026-12-05.json",
    )
    expect(exportFilename("applications-csv", NOW)).toBe(
      "trackora-applications-2026-12-05.csv",
    )
    expect(exportFilename("interviews-csv", NOW)).toBe(
      "trackora-interviews-2026-12-05.csv",
    )
  })
})

describe("CSV export", () => {
  it("escapes quotes, commas, and newlines", () => {
    const csv = createApplicationsCsv([makeApplication()])

    expect(csv).toContain('"Acme, Inc."')
    expect(csv).toContain('"Senior ""Frontend"" Engineer"')
    expect(csv).toContain('"Line one\nLine two"')
    expect(csv).toContain("React; TypeScript")
    expect(csv.endsWith("\r\n")).toBe(true)
  })

  it("protects spreadsheet formula prefixes", () => {
    const csv = createApplicationsCsv([
      makeApplication({
        id: "formula",
        source: "=SUM(A1:A2)",
        notes: "+1",
        description: "-2",
        role: "@cmd",
      }),
    ])

    expect(csv).toContain("'=SUM(A1:A2)")
    expect(csv).toContain("'+1")
    expect(csv).toContain("'-2")
    expect(csv).toContain("'@cmd")
  })

  it("includes application details on interviews", () => {
    const application = makeApplication()
    const csv = createInterviewsCsv(
      [
        {
          id: "int-1",
          applicationId: application.id,
          type: "technical",
          scheduledAt: "2026-01-10T15:00:00.000Z",
          durationMinutes: 60,
          location: null,
          meetingUrl: null,
          interviewer: "Sam",
          notes: "",
          outcome: "pending",
          createdAt: "2026-01-05T09:00:00.000Z",
          updatedAt: "2026-01-05T09:00:00.000Z",
        },
      ],
      [application],
    )

    expect(csv).toContain("applicationCompany")
    expect(csv).toContain('"Acme, Inc."')
    expect(csv).toContain('"Senior ""Frontend"" Engineer"')
  })
})

describe("downloads", () => {
  it("creates and revokes an object URL for JSON and CSV", () => {
    const createObjectURL = vi.fn(() => "blob:trackora")
    const revokeObjectURL = vi.fn()
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined)

    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: createObjectURL,
    })
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: revokeObjectURL,
    })

    const json = downloadJsonExport(source, NOW)
    const csv = downloadCsvExport(
      "applications",
      source.applications,
      source.interviews,
      NOW,
    )

    expect(json).toEqual({
      filename: "trackora-backup-2026-12-05.json",
      ok: true,
    })
    expect(csv).toEqual({
      filename: "trackora-applications-2026-12-05.csv",
      ok: true,
    })
    expect(createObjectURL).toHaveBeenCalledTimes(2)
    expect(revokeObjectURL).toHaveBeenCalledTimes(2)
    expect(click).toHaveBeenCalledTimes(2)
  })

  it("reports when the browser cannot create an object URL", () => {
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: undefined,
    })

    expect(downloadJsonExport(source, NOW).ok).toBe(false)
  })
})

describe("import validation", () => {
  function envelope(overrides: Record<string, unknown> = {}) {
    return {
      ...createExportEnvelope(source, NOW),
      ...overrides,
    }
  }

  it("rejects invalid JSON with a specific capped error", () => {
    expect(() => parseImportText("{not json")).toThrowError(
      ImportValidationError,
    )

    try {
      parseImportText("{not json")
    } catch (error) {
      expect(error).toBeInstanceOf(ImportValidationError)
      expect((error as ImportValidationError).code).toBe("invalid-json")
      expect((error as Error).message.length).toBeLessThanOrEqual(320)
    }
  })

  it("rejects files that are not Trackora exports", () => {
    expect(() => parseImportText("{}")).toThrowError(
      /does not look like a Trackora export/i,
    )
    expect(() =>
      parseImportText(JSON.stringify({ ...envelope(), app: "other" })),
    ).toThrowError(/does not look like a Trackora export/i)
  })

  it("rejects a newer schema version", () => {
    expect(() =>
      parseImportText(
        JSON.stringify(envelope({ schemaVersion: STORAGE_VERSION + 1 })),
      ),
    ).toThrowError(/newer version|supports up to/i)

    try {
      parseImportText(
        JSON.stringify(envelope({ schemaVersion: STORAGE_VERSION + 1 })),
      )
    } catch (error) {
      expect((error as ImportValidationError).code).toBe(
        "unsupported-version",
      )
    }
  })

  it("migrates an older pre-release envelope to the current version", () => {
    const parsed = parseImportText(
      JSON.stringify(envelope({ schemaVersion: 0 })),
    )

    expect(parsed.schemaVersion).toBe(STORAGE_VERSION)
    expect(parsed.applications).toHaveLength(source.applications.length)
  })

  it("accepts legacy preferences that still include the removed default view", () => {
    const parsed = parseImportText(
      JSON.stringify(
        envelope({
          preferences: { ...source.preferences, defaultView: "board" },
        }),
      ),
    )

    expect(parsed.preferences).toEqual(source.preferences)
    expect(parsed.preferences).not.toHaveProperty("defaultView")
  })

  it("rejects duplicate application ids", () => {
    const duplicate = makeApplication({ id: "duplicate" })

    expect(() =>
      parseImportText(
        JSON.stringify(
          envelope({ applications: [duplicate, duplicate], interviews: [] }),
        ),
      ),
    ).toThrowError(/unique/i)
  })

  it("rejects duplicate interview ids and orphaned interviews", () => {
    const application = makeApplication()
    const interview = {
      id: "int-1",
      applicationId: application.id,
      type: "technical",
      scheduledAt: "2026-01-10T15:00:00.000Z",
      durationMinutes: 60,
      location: null,
      meetingUrl: null,
      interviewer: null,
      notes: "",
      outcome: "pending",
      createdAt: "2026-01-05T09:00:00.000Z",
      updatedAt: "2026-01-05T09:00:00.000Z",
    }

    expect(() =>
      parseImportText(
        JSON.stringify(
          envelope({
            applications: [application],
            interviews: [interview, interview],
          }),
        ),
      ),
    ).toThrowError(/unique/i)

    expect(() =>
      parseImportText(
        JSON.stringify(
          envelope({
            applications: [application],
            interviews: [
              { ...interview, id: "int-2", applicationId: "missing" },
            ],
          }),
        ),
      ),
    ).toThrowError(/existing application/i)
  })

  it("rejects invalid dates and caps record error details", () => {
    const application = makeApplication({ appliedAt: "2026-02-30" })

    try {
      parseImportText(
        JSON.stringify(
          envelope({ applications: [application], interviews: [] }),
        ),
      )
    } catch (error) {
      expect(error).toBeInstanceOf(ImportValidationError)
      expect((error as ImportValidationError).code).toBe("invalid-records")
      expect((error as Error).message).toMatch(/appliedAt/i)
      expect((error as Error).message.length).toBeLessThanOrEqual(320)
    }
  })

  it("rejects files that are too large or not JSON", async () => {
    await expect(
      parseImportFile(
        new File(["{}"], "backup.txt", { type: "text/plain" }),
      ),
    ).rejects.toMatchObject({ code: "file-type" })

    await expect(
      parseImportFile(
        new File(["x".repeat(MAX_IMPORT_BYTES + 1)], "backup.json", {
          type: "application/json",
        }),
      ),
    ).rejects.toMatchObject({ code: "file-size" })
  })

  it("previews counts, export date, and versions", () => {
    const preview = getImportPreview(
      createExportEnvelope(source, NOW),
    )

    expect(preview).toEqual({
      applicationCount: source.applications.length,
      interviewCount: source.interviews.length,
      exportedAt: NOW.toISOString(),
      appVersion: APP_VERSION,
      schemaVersion: STORAGE_VERSION,
      profileName: source.profile.name,
    })
  })
})
