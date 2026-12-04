import Link from "next/link"
import { ArrowLeftIcon, CompassIcon } from "lucide-react"

import { Brand } from "@/components/shared/brand"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default function NotFound() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-16">
      <div
        aria-hidden="true"
        className="surface-grid pointer-events-none absolute inset-0 opacity-60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-72 w-[44rem] max-w-full -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />
      <div className="relative w-full max-w-md">
        <Link
          href="/"
          className="mx-auto mb-8 flex w-fit rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          aria-label="Trackora dashboard"
        >
          <Brand showTagline />
        </Link>
        <div className="rounded-2xl bg-card p-8 text-center shadow-lg shadow-primary/5 ring-1 ring-foreground/10">
          <span className="mx-auto inline-flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/10">
            <CompassIcon aria-hidden="true" className="size-5" />
          </span>
          <p className="mt-4 text-[11px] font-semibold tracking-[0.16em] text-primary uppercase">
            404
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-[-0.02em]">
            This page is off the map.
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            The link may be old, or the page may not exist yet. Your workspace is
            safe — head back to the dashboard to keep going.
          </p>
          <Link
            href="/"
            className={cn(
              buttonVariants({ size: "sm" }),
              "mt-6 inline-flex",
            )}
          >
            <ArrowLeftIcon aria-hidden="true" />
            Back to dashboard
          </Link>
        </div>
      </div>
    </main>
  )
}
