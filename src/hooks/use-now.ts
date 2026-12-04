"use client"

import { useSyncExternalStore } from "react"

const MINUTE = 60_000

function subscribe(callback: () => void) {
  const interval = window.setInterval(callback, MINUTE)
  return () => window.clearInterval(interval)
}

function getSnapshot(): number {
  return Math.floor(Date.now() / MINUTE) * MINUTE
}

function getServerSnapshot(): null {
  return null
}

/**
 * Returns the current time after hydration, quantized to the minute. The
 * server snapshot is null so date-sensitive markup is never rendered on the
 * server.
 */
export function useNow(): Date | null {
  const timestamp = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  )

  return timestamp === null ? null : new Date(timestamp)
}
