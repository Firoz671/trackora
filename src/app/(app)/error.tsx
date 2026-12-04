"use client"

import { useEffect } from "react"
import Link from "next/link"
import { ArrowLeftIcon, RefreshCwIcon, TriangleAlertIcon } from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default function AppError({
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
    <div className="flex min-h-[60vh] items-center justify-center py-12">
      <div className="w-full max-w-md rounded-2xl bg-card p-8 text-center shadow-xs ring-1 ring-foreground/10">
        <span className="mx-auto inline-flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive ring-1 ring-destructive/15">
          <TriangleAlertIcon aria-hidden="true" className="size-5" />
        </span>
        <h1 className="mt-4 text-lg font-semibold tracking-[-0.01em]">
          Something went sideways.
        </h1>
        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
          This part of the workspace could not be rendered. Your saved data is
          still in this browser.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={reset} size="sm">
            <RefreshCwIcon aria-hidden="true" />
            Try again
          </Button>
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
