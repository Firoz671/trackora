import packageJson from "../../package.json"

import { STORAGE_VERSION } from "@/lib/constants"
import { formatDateOnly } from "@/lib/dates"
import { importEnvelopeSchema } from "@/lib/validation"
import type {
  Application,
  Interview,
  Preferences,
  Profile,
} from "@/types/domain"

export const APP_VERSION = packageJson.version
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024
const MAX_ERROR_LENGTH = 320

export interface ExportSource {
  applications: Application[]
  interviews: Interview[]
  profile: Profile
  preferences: Preferences
}

export interface ExportEnvelope extends ExportSource {
  app: "trackora"
  appVersion: string
  schemaVersion: number
  exportedAt: string
}

export type ImportedWorkspace = Pick<
  ExportEnvelope,
  "applications" | "interviews" | "profile" | "preferences"
>

export interface ImportPreview {
  applicationCount: number
  interviewCount: number
  exportedAt: string
  appVersion: string
  schemaVersion: number
  profileName: string
}

export type ImportErrorCode =
  | "file-type"
  | "file-size"
  | "invalid-json"
  | "invalid-envelope"
  | "unsupported-version"
  | "invalid-records"
  | "unreadable"

export class ImportValidationError extends Error {
  readonly code: ImportErrorCode

  constructor(code: ImportErrorCode, message: string) {
    super(message)
    this.name = "ImportValidationError"
    this.code = code
  }
}

export interface DownloadResult {
  filename: string
  ok: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function capMessage(message: string): string {
  const normalized = message.replace(/\s+/g, " ").trim()
  return normalized.length > MAX_ERROR_LENGTH
    ? `${normalized.slice(0, MAX_ERROR_LENGTH - 3)}...`
    : normalized
}

function createEnvelope(
  data: ExportSource,
  now: Date,
): ExportEnvelope {
  return {
    app: "trackora",
    appVersion: APP_VERSION,
    schemaVersion: STORAGE_VERSION,
    exportedAt: now.toISOString(),
    applications: data.applications,
    interviews: data.interviews,
    profile: data.profile,
    preferences: data.preferences,
  }
}

export function createExportEnvelope(
  data: ExportSource,
  now: Date,
): ExportEnvelope {
  return createEnvelope(data, now)
}

export function serializeExportEnvelope(envelope: ExportEnvelope): string {
  return `${JSON.stringify(envelope, null, 2)}\n`
}

export function exportFilename(
  kind: "json" | "applications-csv" | "interviews-csv",
  now: Date,
): string {
  const date = formatDateOnly(now)

  switch (kind) {
    case "json":
      return `trackora-backup-${date}.json`
    case "applications-csv":
      return `trackora-applications-${date}.csv`
    case "interviews-csv":
      return `trackora-interviews-${date}.csv`
  }
}

function downloadFile(
  content: string,
  mimeType: string,
  filename: string,
): boolean {
  if (
    typeof document === "undefined" ||
    typeof URL === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    return false
  }

  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)

  try {
    const link = document.createElement("a")
    link.href = url
    link.download = filename
    link.rel = "noopener"
    document.body.appendChild(link)
    link.click()
    link.remove()
    return true
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function downloadJsonExport(
  data: ExportSource,
  now: Date,
): DownloadResult {
  const filename = exportFilename("json", now)
  const envelope = createExportEnvelope(data, now)

  return {
    filename,
    ok: downloadFile(
      serializeExportEnvelope(envelope),
      "application/json;charset=utf-8",
      filename,
    ),
  }
}

function csvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value)
  // Spreadsheet applications treat these leading characters as formulas.
  const protectedText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text

  if (/[",\n\r]/.test(protectedText)) {
    return `"${protectedText.replace(/"/g, '""')}"`
  }

  return protectedText
}

function toCsv(
  headers: string[],
  rows: (string | number | null | undefined)[][],
): string {
  const lines = [headers, ...rows].map((row) =>
    row.map((value) => csvCell(value)).join(","),
  )

  return `${lines.join("\r\n")}\r\n`
}

export function createApplicationsCsv(applications: Application[]): string {
  const headers = [
    "id",
    "company",
    "role",
    "location",
    "workMode",
    "employmentType",
    "status",
    "appliedAt",
    "source",
    "jobUrl",
    "salaryMin",
    "salaryMax",
    "salaryCurrency",
    "salaryPeriod",
    "tags",
    "description",
    "notes",
    "createdAt",
    "updatedAt",
  ]

  const rows = applications.map((application) => [
    application.id,
    application.company,
    application.role,
    application.location,
    application.workMode,
    application.employmentType,
    application.status,
    application.appliedAt,
    application.source,
    application.jobUrl,
    application.salary?.min ?? null,
    application.salary?.max ?? null,
    application.salary?.currency ?? null,
    application.salary?.period ?? null,
    application.tags.join("; "),
    application.description,
    application.notes,
    application.createdAt,
    application.updatedAt,
  ])

  return toCsv(headers, rows)
}

export function createInterviewsCsv(
  interviews: Interview[],
  applications: Application[],
): string {
  const applicationsById = new Map(
    applications.map((application) => [application.id, application]),
  )
  const headers = [
    "id",
    "applicationId",
    "applicationCompany",
    "applicationRole",
    "type",
    "scheduledAt",
    "durationMinutes",
    "location",
    "meetingUrl",
    "interviewer",
    "outcome",
    "notes",
    "createdAt",
    "updatedAt",
  ]

  const rows = interviews.map((interview) => {
    const application = applicationsById.get(interview.applicationId)

    return [
      interview.id,
      interview.applicationId,
      application?.company ?? null,
      application?.role ?? null,
      interview.type,
      interview.scheduledAt,
      interview.durationMinutes,
      interview.location,
      interview.meetingUrl,
      interview.interviewer,
      interview.outcome,
      interview.notes,
      interview.createdAt,
      interview.updatedAt,
    ]
  })

  return toCsv(headers, rows)
}

export function downloadCsvExport(
  kind: "applications" | "interviews",
  applications: Application[],
  interviews: Interview[],
  now: Date,
): DownloadResult {
  const filename = exportFilename(
    kind === "applications" ? "applications-csv" : "interviews-csv",
    now,
  )
  const content =
    kind === "applications"
      ? createApplicationsCsv(applications)
      : createInterviewsCsv(interviews, applications)

  return {
    filename,
    ok: downloadFile(content, "text/csv;charset=utf-8", filename),
  }
}

function migrateImportEnvelope(
  envelope: Record<string, unknown>,
  version: number,
): Record<string, unknown> {
  if (version < 1) {
    // Version 0 was the pre-release envelope. It used the same top-level
    // fields; normalization upgrades it to the current schema.
    return { ...envelope, schemaVersion: STORAGE_VERSION }
  }

  return envelope
}

function formatIssues(issues: { path: PropertyKey[]; message: string }[]) {
  const visible = issues.slice(0, 3).map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "export"
    return `${path}: ${issue.message}`
  })
  const remaining = issues.length - visible.length

  return `${visible.join("; ")}${remaining > 0 ? ` (and ${remaining} more)` : ""}`
}

export function parseImportText(text: string): ExportEnvelope {
  let raw: unknown

  try {
    raw = JSON.parse(text)
  } catch {
    throw new ImportValidationError(
      "invalid-json",
      "This file is not valid JSON. Choose a Trackora JSON export.",
    )
  }

  if (!isRecord(raw)) {
    throw new ImportValidationError(
      "invalid-envelope",
      "This file does not contain a Trackora export. Choose a JSON file created by Trackora.",
    )
  }

  if (raw.app !== "trackora") {
    throw new ImportValidationError(
      "invalid-envelope",
      "This does not look like a Trackora export. Choose a JSON file created by Trackora.",
    )
  }

  const schemaVersion = raw.schemaVersion

  if (
    typeof schemaVersion !== "number" ||
    !Number.isInteger(schemaVersion) ||
    schemaVersion < 0
  ) {
    throw new ImportValidationError(
      "invalid-envelope",
      "This export is missing a valid schema version.",
    )
  }

  if (schemaVersion > STORAGE_VERSION) {
    throw new ImportValidationError(
      "unsupported-version",
      `This export uses schema version ${schemaVersion}, but this version of Trackora supports up to ${STORAGE_VERSION}. Update Trackora before importing it.`,
    )
  }

  if (
    typeof raw.appVersion !== "string" ||
    typeof raw.exportedAt !== "string" ||
    !Array.isArray(raw.applications) ||
    !Array.isArray(raw.interviews) ||
    !isRecord(raw.profile) ||
    !isRecord(raw.preferences)
  ) {
    throw new ImportValidationError(
      "invalid-envelope",
      "This export is incomplete. It needs applications, interviews, a profile, preferences, an export date, and an app version.",
    )
  }

  const migrated = migrateImportEnvelope(raw, schemaVersion)
  const parsed = importEnvelopeSchema.safeParse(migrated)

  if (!parsed.success) {
    throw new ImportValidationError(
      "invalid-records",
      capMessage(
        `Some records in this export are invalid. ${formatIssues(
          parsed.error.issues,
        )}.`,
      ),
    )
  }

  return parsed.data
}

export async function parseImportFile(file: File): Promise<ExportEnvelope> {
  if (!file.name.toLocaleLowerCase().endsWith(".json")) {
    throw new ImportValidationError(
      "file-type",
      "Choose a .json file created by Trackora.",
    )
  }

  if (file.size > MAX_IMPORT_BYTES) {
    throw new ImportValidationError(
      "file-size",
      "This file is larger than 5 MB. Choose a smaller Trackora export.",
    )
  }

  let text: string

  try {
    text = await file.text()
  } catch {
    throw new ImportValidationError(
      "unreadable",
      "This file could not be read. Try choosing it again.",
    )
  }

  if (new TextEncoder().encode(text).byteLength > MAX_IMPORT_BYTES) {
    throw new ImportValidationError(
      "file-size",
      "This file is larger than 5 MB. Choose a smaller Trackora export.",
    )
  }

  return parseImportText(text)
}

export function getImportPreview(envelope: ExportEnvelope): ImportPreview {
  return {
    applicationCount: envelope.applications.length,
    interviewCount: envelope.interviews.length,
    exportedAt: envelope.exportedAt,
    appVersion: envelope.appVersion,
    schemaVersion: envelope.schemaVersion,
    profileName: envelope.profile.name,
  }
}
