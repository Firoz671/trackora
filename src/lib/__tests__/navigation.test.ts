import { describe, expect, it } from "vitest"

import { isNavItemActive } from "@/lib/navigation"

describe("navigation active state", () => {
  it("matches the dashboard only at the root", () => {
    expect(isNavItemActive("/", "/")).toBe(true)
    expect(isNavItemActive("/applications", "/")).toBe(false)
  })

  it("matches a section and its child routes", () => {
    expect(isNavItemActive("/applications", "/applications")).toBe(true)
    expect(isNavItemActive("/applications/demo-app-01", "/applications")).toBe(
      true,
    )
    expect(isNavItemActive("/pipeline", "/pipeline")).toBe(true)
    expect(isNavItemActive("/settings/appearance", "/settings")).toBe(true)
  })

  it("does not match routes that merely share a prefix", () => {
    expect(isNavItemActive("/applications-archive", "/applications")).toBe(
      false,
    )
    expect(isNavItemActive("/interviewing", "/interviews")).toBe(false)
  })
})
