import Link from "next/link"
import { ArrowLeftIcon, FileQuestionIcon } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default function ApplicationNotFound() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="w-full max-w-md rounded-2xl bg-card p-8 text-center shadow-sm ring-1 ring-foreground/10">
        <span className="mx-auto inline-flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/10">
          <FileQuestionIcon aria-hidden="true" className="size-5" />
        </span>
        <p className="mt-4 text-[11px] font-semibold tracking-[0.16em] text-primary uppercase">
          Not in this workspace
        </p>
        <h1 className="mt-1 text-xl font-semibold tracking-[-0.02em]">
          This application could not be found.
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          The record may have been removed, or the link may point to a different
          browser profile. Head back to the applications preview to see what is
          tracked here.
        </p>
        <Link
          href="/applications"
          className={cn(buttonVariants({ size: "sm" }), "mt-6 inline-flex")}
        >
          <ArrowLeftIcon aria-hidden="true" />
          Back to applications
        </Link>
      </div>
    </div>
  )
}
