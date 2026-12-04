import { fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it } from "vitest"

import { StorageNotice } from "@/components/layout/storage-notice"
import { STORAGE_BACKUP_KEY } from "@/lib/constants"
import { STORAGE_WRITE_WARNING } from "@/lib/storage"
import { useTrackora } from "@/store/trackora-store"

beforeEach(() => {
  window.localStorage.clear()
  useTrackora.setState({ storageError: null, storageWarning: null })
})

afterEach(() => {
  useTrackora.setState({ storageError: null, storageWarning: null })
  window.localStorage.clear()
})

describe("StorageNotice", () => {
  it("renders nothing when storage is healthy", () => {
    const { container } = render(<StorageNotice />)

    expect(container).toBeEmptyDOMElement()
  })

  it("shows one persistent write warning", () => {
    useTrackora.getState().setStorageWarning(STORAGE_WRITE_WARNING)

    render(<StorageNotice />)

    expect(screen.getAllByRole("status")).toHaveLength(1)
    expect(screen.getByRole("status")).toHaveTextContent(
      /latest changes could not be saved/i,
    )
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("offers backup download and dismissal for a recovery error", () => {
    window.localStorage.setItem(STORAGE_BACKUP_KEY, "{corrupt")
    useTrackora.setState({
      storageError:
        "We couldn't read your saved workspace because the stored data is not valid JSON.",
    })

    render(<StorageNotice />)

    expect(screen.getByRole("alert")).toHaveTextContent(/not valid JSON/i)
    expect(
      screen.getByRole("button", { name: /download backup/i }),
    ).toBeInTheDocument()

    fireEvent.click(
      screen.getByRole("button", { name: /dismiss recovery notice/i }),
    )

    expect(useTrackora.getState().storageError).toBeNull()
  })
})
