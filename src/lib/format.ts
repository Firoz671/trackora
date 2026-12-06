import {
  differenceInCalendarDays,
  format,
  formatDistanceToNowStrict,
  isSameYear,
  isValid,
} from "date-fns"

import { INTERVIEW_TYPE_META, WORK_MODE_META } from "@/lib/constants"
import { parseDateOnly } from "@/lib/dates"
import type {
  InterviewType,
  SalaryRange,
  WorkMode,
} from "@/types/domain"

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value)
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value)
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B"

  const units = ["B", "KB", "MB", "GB"] as const
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  )
  const value = bytes / 1024 ** exponent
  const formatted =
    value >= 10 || exponent === 0
      ? value.toFixed(0)
      : value.toFixed(1)

  return `${formatted} ${units[exponent]}`
}

export function formatSalary(salary: SalaryRange | null): string {
  if (!salary || (salary.min === null && salary.max === null)) {
    return "Not disclosed"
  }

  const formatAmount = (value: number) => {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: salary.currency,
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(value)
    } catch {
      return `${salary.currency} ${formatCompactNumber(value)}`
    }
  }

  const suffix =
    salary.period === "year" ? "/yr" : salary.period === "month" ? "/mo" : "/hr"

  if (salary.min !== null && salary.max !== null) {
    return `${formatAmount(salary.min)} – ${formatAmount(salary.max)}${suffix}`
  }

  if (salary.min !== null) {
    return `${formatAmount(salary.min)}+${suffix}`
  }

  return `Up to ${formatAmount(salary.max ?? 0)}${suffix}`
}

export function formatDateOnly(
  value: string,
  pattern = "MMM d, yyyy",
): string {
  return format(parseDateOnly(value), pattern)
}

export function formatShortDate(value: string, now: Date): string {
  const date = parseDateOnly(value)
  return format(date, isSameYear(date, now) ? "MMM d" : "MMM d, yyyy")
}

export function formatFullDate(date: Date): string {
  return format(date, "EEEE, MMMM d, yyyy")
}

export function formatCompactDate(date: Date): string {
  return format(date, "MMM d, yyyy")
}

export function formatTime(date: Date): string {
  return format(date, "h:mm a")
}

export function formatDateTime(isoInstant: string): string {
  const date = new Date(isoInstant)
  if (!isValid(date)) return "Date unavailable"
  return `${format(date, "MMM d, yyyy")} at ${format(date, "h:mm a")}`
}

export function formatRelativeToNow(
  isoInstant: string,
  now: Date,
): string {
  const date = new Date(isoInstant)
  if (!isValid(date)) return "Date unavailable"

  const calendarDifference = differenceInCalendarDays(date, now)
  if (calendarDifference === 0) return "Today"
  if (calendarDifference === 1) return "Tomorrow"
  if (calendarDifference === -1) return "Yesterday"

  const distance = formatDistanceToNowStrict(date, { addSuffix: true })
  return distance.replace("about ", "")
}

export function formatInterviewType(type: InterviewType): string {
  return INTERVIEW_TYPE_META[type].label
}

export function formatWorkMode(workMode: WorkMode | null): string {
  return workMode ? WORK_MODE_META[workMode].label : "Work mode not set"
}

export function getGreeting(now: Date): string {
  const hour = now.getHours()
  if (hour < 12) return "Good morning"
  if (hour < 18) return "Good afternoon"
  return "Good evening"
}

export function getFirstName(name: string): string | null {
  const first = name.trim().split(/\s+/)[0]
  return first ? first : null
}

export function getCompanyMonogram(company: string): string {
  const parts = company
    .trim()
    .split(/\s+/)
    .filter((part) => /[a-zA-Z0-9]/.test(part))

  if (parts.length === 0) return "·"
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase()
}

export function getInitials(name: string, fallback = "TR"): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (parts.length === 0) return fallback
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase()
}

export function pluralize(
  count: number,
  singular: string,
  plural = `${singular}s`,
): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`
}
