"use client"

import { useEffect } from "react"
import { RefreshCwIcon, TriangleAlertIcon } from "lucide-react"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "1.5rem",
          background: "#f5f7fb",
          color: "#101828",
          fontFamily:
            "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: "28rem",
            border: "1px solid #e4e8f0",
            borderRadius: "1rem",
            background: "#ffffff",
            padding: "2rem",
            textAlign: "center",
            boxShadow: "0 12px 40px rgba(16, 24, 40, 0.08)",
          }}
        >
          <span
            aria-hidden="true"
            style={{
              display: "inline-grid",
              width: "2.75rem",
              height: "2.75rem",
              placeItems: "center",
              borderRadius: "0.75rem",
              background: "rgba(180, 35, 24, 0.1)",
              color: "#b42318",
            }}
          >
            <TriangleAlertIcon style={{ width: "1.25rem", height: "1.25rem" }} />
          </span>
          <h1
            style={{
              margin: "1rem 0 0",
              fontSize: "1.25rem",
              lineHeight: 1.3,
              letterSpacing: "-0.01em",
            }}
          >
            Trackora hit an unexpected error.
          </h1>
          <p
            style={{
              margin: "0.5rem 0 0",
              fontSize: "0.875rem",
              lineHeight: 1.6,
              color: "#5f6b7a",
            }}
          >
            Your saved workspace is still in this browser. Reload the app to try
            again. If the problem continues, export a backup after reopening
            Trackora.
          </p>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              gap: "0.5rem",
              marginTop: "1.5rem",
            }}
          >
            <button
              type="button"
              onClick={reset}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.375rem",
                minHeight: "2rem",
                padding: "0 0.875rem",
                borderRadius: "0.5rem",
                border: "1px solid transparent",
                background: "#574fdd",
                color: "#ffffff",
                fontSize: "0.8125rem",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              <RefreshCwIcon
                aria-hidden="true"
                style={{ width: "0.875rem", height: "0.875rem" }}
              />
              Try again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minHeight: "2rem",
                padding: "0 0.75rem",
                borderRadius: "0.5rem",
                border: "1px solid #dfe4ee",
                background: "#ffffff",
                color: "#101828",
                fontSize: "0.8125rem",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Reload Trackora
            </button>
          </div>
        </main>
      </body>
    </html>
  )
}
