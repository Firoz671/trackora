import {
  DEFAULT_PREFERENCES,
  DEFAULT_PROFILE,
  STORAGE_VERSION,
} from "@/lib/constants"
import { persistedTrackoraSchema } from "@/lib/validation"
import type {
  Application,
  Interview,
  Preferences,
  Profile,
} from "@/types/domain"

export interface PersistedTrackoraState {
  applications: Application[]
  interviews: Interview[]
  profile: Profile
  preferences: Preferences
  initialized: boolean
  isDemoData: boolean
}

export class InvalidPersistedStateError extends Error {
  constructor(message = "Saved workspace could not be validated.") {
    super(message)
    this.name = "InvalidPersistedStateError"
  }
}

export class UnsupportedStorageVersionError extends Error {
  constructor() {
    super("This workspace was saved by a newer version of Trackora.")
    this.name = "UnsupportedStorageVersionError"
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function withDefaults(input: unknown) {
  if (!isRecord(input)) {
    throw new InvalidPersistedStateError(
      "Saved workspace is not a valid object.",
    )
  }

  return {
    applications: input.applications,
    interviews: input.interviews,
    profile: {
      ...DEFAULT_PROFILE,
      ...(isRecord(input.profile) ? input.profile : {}),
    },
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...(isRecord(input.preferences) ? input.preferences : {}),
    },
    initialized:
      typeof input.initialized === "boolean" ? input.initialized : true,
    isDemoData:
      typeof input.isDemoData === "boolean" ? input.isDemoData : false,
  }
}

export function normalizePersistedState(
  input: unknown,
): PersistedTrackoraState {
  const parsed = persistedTrackoraSchema.safeParse(withDefaults(input))

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]
    const path = firstIssue?.path.join(".") || "workspace"
    throw new InvalidPersistedStateError(
      firstIssue
        ? `Saved workspace could not be validated (${path}: ${firstIssue.message}).`
        : "Saved workspace could not be validated.",
    )
  }

  return parsed.data
}

export function migratePersistedState(
  persisted: unknown,
  fromVersion: number,
): PersistedTrackoraState {
  if (fromVersion > STORAGE_VERSION) {
    throw new UnsupportedStorageVersionError()
  }

  // Version 1 is the initial schema. This branch is intentionally present so
  // future persisted-shape changes add a focused migration step here.
  if (fromVersion < 1) {
    return normalizePersistedState(persisted)
  }

  return normalizePersistedState(persisted)
}
