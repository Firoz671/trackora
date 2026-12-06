import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { DataSettings } from "@/features/settings/data-settings"
import { SettingsView } from "@/features/settings/settings-view"
import { createExportEnvelope } from "@/lib/import-export"
import { createDemoData } from "@/lib/seed"
import { ThemeProvider } from "@/providers/theme-provider"
import { useTrackora } from "@/store/trackora-store"

const demo = createDemoData(new Date())

function renderSettings() {
  return render(
    <ThemeProvider>
      <SettingsView />
    </ThemeProvider>,
  )
}

function setWorkspace(
  applications = demo.applications,
  interviews = demo.interviews,
) {
  useTrackora.setState({
    hasHydrated: true,
    applications,
    interviews,
    profile: demo.profile,
    preferences: demo.preferences,
    initialized: true,
    isDemoData: false,
    importBackup: null,
    storageError: null,
    storageWarning: null,
  })
}

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })

  setWorkspace()
})

afterEach(() => {
  vi.restoreAllMocks()
  useTrackora.setState({
    hasHydrated: false,
    applications: [],
    interviews: [],
    importBackup: null,
    storageError: null,
    storageWarning: null,
  })
  window.localStorage.clear()
})

describe("settings view", () => {
  it("renders one accessible heading and named controls across every section", () => {
    renderSettings()

    const headings = screen.getAllByRole("heading", { level: 1 })
    expect(headings).toHaveLength(1)
    expect(headings[0]).toHaveAccessibleName(/make trackora feel like yours/i)

    for (const heading of [
      "Workspace profile",
      "Appearance",
      "Preferences",
      "Data & storage",
      "About Trackora",
    ]) {
      expect(
        screen.getByRole("heading", { name: heading }),
      ).toBeInTheDocument()
    }

    for (const button of screen.queryAllByRole("button")) {
      expect(button).toHaveAccessibleName()
    }
  })

  it("validates the profile before saving and persists valid changes", async () => {
    const user = userEvent.setup()
    renderSettings()

    const name = screen.getByLabelText("Name")
    const save = screen.getByRole("button", { name: "Save profile" })

    await user.clear(name)
    await user.click(save)

    expect(screen.getByText("Enter your name.")).toBeInTheDocument()
    expect(useTrackora.getState().profile.name).toBe(demo.profile.name)

    await user.type(name, "Jordan Lee")
    await user.clear(screen.getByLabelText("Email"))
    await user.type(screen.getByLabelText("Email"), "jordan@example.com")
    await user.clear(screen.getByLabelText("Headline"))
    await user.type(screen.getByLabelText("Headline"), "Staff engineer")
    await user.click(save)

    expect(useTrackora.getState().profile).toEqual({
      name: "Jordan Lee",
      email: "jordan@example.com",
      headline: "Staff engineer",
    })
  })

  it("saves the theme through the existing preferences provider", async () => {
    const user = userEvent.setup()
    renderSettings()

    await user.click(screen.getByRole("button", { name: /^Dark/ }))

    expect(useTrackora.getState().preferences.theme).toBe("dark")
  })

  it("saves the default applications view preference", async () => {
    const user = userEvent.setup({ delay: null })
    renderSettings()

    await user.click(screen.getByLabelText("Default applications view"))
    await user.click(await screen.findByRole("option", { name: "Board" }))

    expect(useTrackora.getState().preferences.defaultView).toBe("board")
  })

  it("saves the week start preference", async () => {
    const user = userEvent.setup({ delay: null })
    renderSettings()

    await user.click(screen.getByLabelText("Week starts on"))
    await user.click(await screen.findByRole("option", { name: "Sunday" }))

    expect(useTrackora.getState().preferences.weekStartsOn).toBe(0)
  })

  it("saves the page size preference", async () => {
    const user = userEvent.setup({ delay: null })
    renderSettings()

    await user.click(screen.getByLabelText("Applications per page"))
    await user.click(
      await screen.findByRole("option", { name: "50 per page" }),
    )

    expect(useTrackora.getState().preferences.pageSize).toBe(50)
  })
})

describe("data settings", () => {
  it("shows storage counts and reports read-only storage honestly", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded")
    })

    render(<DataSettings />)

    expect(screen.getByText("Read-only")).toBeInTheDocument()
    expect(
      screen.getByText(/Changes are kept for this tab/i),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        new RegExp(`${demo.applications.length} applications`, "i"),
      ),
    ).toBeInTheDocument()
  })

  it("restores sample data after confirmation", async () => {
    const user = userEvent.setup()
    setWorkspace([], [])
    render(<DataSettings />)

    await user.click(
      screen.getByRole("button", { name: "Restore sample data" }),
    )

    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByText("Replace with sample data?"),
    ).toBeInTheDocument()

    await user.click(
      within(dialog).getByRole("button", { name: "Restore sample data" }),
    )

    expect(useTrackora.getState().applications).toHaveLength(
      demo.applications.length,
    )
    expect(useTrackora.getState().isDemoData).toBe(true)
  })

  it("downloads a JSON backup even when storage writes are blocked", async () => {
    const user = userEvent.setup()
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded")
    })
    const createObjectURL = vi.fn(() => "blob:trackora")
    const revokeObjectURL = vi.fn()
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: createObjectURL,
    })
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: revokeObjectURL,
    })
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
      () => undefined,
    )

    render(<DataSettings />)
    await user.click(screen.getByRole("button", { name: "Export JSON" }))

    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledTimes(1)
    expect(
      screen.getByText(/JSON backup downloaded: trackora-backup-/),
    ).toBeInTheDocument()
  })

  it("previews and confirms a replacement import, then undoes it", async () => {
    const user = userEvent.setup()
    setWorkspace(demo.applications.slice(0, 1), [])
    const imported = {
      ...createExportEnvelope(
        {
          applications: demo.applications,
          interviews: demo.interviews,
          profile: { ...demo.profile, name: "Imported Person" },
          preferences: demo.preferences,
        },
        new Date("2026-12-01T09:00:00.000Z"),
      ),
    }
    const file = new File([JSON.stringify(imported)], "backup.json", {
      type: "application/json",
    })

    render(<DataSettings />)

    const importButton = screen.getByRole("button", { name: "Import JSON" })
    await user.click(importButton)
    await user.upload(
      screen.getByLabelText("Choose a Trackora JSON export"),
      file,
    )

    const dialog = await screen.findByRole("alertdialog")
    expect(
      within(dialog).getByText("Replace this workspace?"),
    ).toBeInTheDocument()
    expect(within(dialog).getByText("14")).toBeInTheDocument()
    expect(within(dialog).getByText("Imported Person")).toBeInTheDocument()

    await user.click(
      within(dialog).getByRole("button", { name: "Replace workspace" }),
    )

    expect(useTrackora.getState().applications).toHaveLength(
      demo.applications.length,
    )
    expect(useTrackora.getState().profile.name).toBe("Imported Person")
    expect(useTrackora.getState().importBackup?.applications).toHaveLength(1)

    await user.click(screen.getByRole("button", { name: "Undo import" }))

    expect(useTrackora.getState().applications).toHaveLength(1)
    expect(useTrackora.getState().profile.name).toBe(demo.profile.name)
  })

  it("returns focus to the import trigger after canceling the confirmation", async () => {
    const user = userEvent.setup()
    const file = new File(
      [
        JSON.stringify(
          createExportEnvelope(
            {
              applications: demo.applications,
              interviews: demo.interviews,
              profile: demo.profile,
              preferences: demo.preferences,
            },
            new Date("2026-12-01T09:00:00.000Z"),
          ),
        ),
      ],
      "backup.json",
      { type: "application/json" },
    )

    render(<DataSettings />)

    const importButton = screen.getByRole("button", { name: "Import JSON" })
    await user.click(importButton)
    await user.upload(
      screen.getByLabelText("Choose a Trackora JSON export"),
      file,
    )

    const dialog = await screen.findByRole("alertdialog")
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }))

    expect(importButton).toHaveFocus()
  })

  it("rejects corrupt JSON, newer schemas, and orphaned interviews without changing data", async () => {
    const user = userEvent.setup()
    setWorkspace(demo.applications.slice(0, 2), [])
    render(<DataSettings />)

    const input = screen.getByLabelText("Choose a Trackora JSON export")

    await user.upload(
      input,
      new File(["{not json"], "corrupt.json", {
        type: "application/json",
      }),
    )

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/not valid JSON/i),
    )
    expect(useTrackora.getState().applications).toHaveLength(2)

    const newer = createExportEnvelope(
      {
        applications: demo.applications,
        interviews: demo.interviews,
        profile: demo.profile,
        preferences: demo.preferences,
      },
      new Date("2026-12-01T09:00:00.000Z"),
    )

    await user.upload(
      input,
      new File(
        [JSON.stringify({ ...newer, schemaVersion: 2 })],
        "newer.json",
        { type: "application/json" },
      ),
    )

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/supports up to 1/i),
    )
    expect(useTrackora.getState().applications).toHaveLength(2)

    await user.upload(
      input,
      new File(
        [
          JSON.stringify({
            ...newer,
            interviews: [
              {
                ...demo.interviews[0],
                id: "orphan",
                applicationId: "missing",
              },
            ],
          }),
        ],
        "orphan.json",
        { type: "application/json" },
      ),
    )

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        /existing application/i,
      ),
    )
    expect(useTrackora.getState().applications).toHaveLength(2)
    expect(useTrackora.getState().interviews).toHaveLength(0)
  })
})
