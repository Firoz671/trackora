import { addDays, startOfWeek } from "date-fns"

/** Formats a Date as a local date-only value, without converting through UTC. */
export function formatDateOnly(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/**
 * Parses a local date-only value. Never use `new Date("yyyy-MM-dd")`, which
 * treats the value as UTC midnight and can shift the calendar day.
 */
export function parseDateOnly(value: string): Date {
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day, 0, 0, 0, 0)
}

export function toIsoInstant(date: Date): string {
  return date.toISOString()
}

/** Formats a Date as a browser `datetime-local` value in local time. */
export function formatDateTimeLocal(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0")
  const minutes = String(date.getMinutes()).padStart(2, "0")
  return `${formatDateOnly(date)}T${hours}:${minutes}`
}

export function dateAtLocalTime(
  date: Date,
  hours: number,
  minutes = 0,
): Date {
  const result = new Date(date)
  result.setHours(hours, minutes, 0, 0)
  return result
}

export function localDayOffset(now: Date, days: number): Date {
  const date = new Date(now)
  date.setDate(date.getDate() + days)
  date.setHours(0, 0, 0, 0)
  return date
}

export function localDateTimeOffset(
  now: Date,
  days: number,
  hours: number,
  minutes = 0,
): Date {
  const date = localDayOffset(now, days)
  date.setHours(hours, minutes, 0, 0)
  return date
}

export function startOfLocalWeek(
  date: Date,
  weekStartsOn: 0 | 1 = 1,
): Date {
  return startOfWeek(date, { weekStartsOn })
}

export function addLocalDays(date: Date, days: number): Date {
  return addDays(date, days)
}

export function isUpcoming(
  scheduledAt: string,
  outcome: string,
  now: Date,
): boolean {
  return outcome === "pending" && Date.parse(scheduledAt) >= now.getTime()
}
