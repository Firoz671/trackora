import { describe, expect, it } from "vitest"

import {
  dateAtLocalTime,
  formatDateOnly,
  isUpcoming,
  localDateTimeOffset,
  parseDateOnly,
  startOfLocalWeek,
} from "@/lib/dates"

describe("date helpers", () => {
  it("formats date-only values in local time without shifting the day", () => {
    const lateEvening = new Date(2026, 4, 9, 23, 30)

    expect(formatDateOnly(lateEvening)).toBe("2026-05-09")
  })

  it("parses date-only values at local midnight", () => {
    const parsed = parseDateOnly("2026-05-09")

    expect(parsed.getFullYear()).toBe(2026)
    expect(parsed.getMonth()).toBe(4)
    expect(parsed.getDate()).toBe(9)
    expect(parsed.getHours()).toBe(0)
    expect(parsed.getMinutes()).toBe(0)
  })

  it("builds local timestamps relative to a reference date", () => {
    const now = new Date(2026, 11, 2, 9, 0)
    const result = localDateTimeOffset(now, 2, 14, 30)

    expect(formatDateOnly(result)).toBe("2026-12-04")
    expect(result.getHours()).toBe(14)
    expect(result.getMinutes()).toBe(30)
  })

  it("applies an explicit local time to a calendar date", () => {
    const result = dateAtLocalTime(new Date(2026, 11, 2, 18, 45), 8, 15)

    expect(result.getHours()).toBe(8)
    expect(result.getMinutes()).toBe(15)
    expect(result.getSeconds()).toBe(0)
  })

  it("starts weeks on the configured weekday", () => {
    const wednesday = new Date(2026, 11, 2, 12, 0)

    expect(formatDateOnly(startOfLocalWeek(wednesday, 1))).toBe("2026-11-30")
    expect(formatDateOnly(startOfLocalWeek(wednesday, 0))).toBe("2026-11-29")
  })

  it("treats only pending, non-past interviews as upcoming", () => {
    const now = new Date(2026, 11, 2, 9, 0).toISOString()
    const yesterday = new Date(2026, 11, 1, 9, 0).toISOString()
    const tomorrow = new Date(2026, 11, 3, 9, 0).toISOString()

    expect(isUpcoming(tomorrow, "pending", new Date(now))).toBe(true)
    expect(isUpcoming(now, "pending", new Date(now))).toBe(true)
    expect(isUpcoming(yesterday, "pending", new Date(now))).toBe(false)
    expect(isUpcoming(tomorrow, "passed", new Date(now))).toBe(false)
  })
})
