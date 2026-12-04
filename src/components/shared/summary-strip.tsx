import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export function SummaryStrip({
  items,
  className,
}: {
  items: {
    label: string
    value: string | number
    hint?: string
    icon?: LucideIcon
  }[]
  className?: string
}) {
  return (
    <dl
      className={cn(
        "grid gap-3 sm:grid-cols-2 lg:grid-cols-4",
        className,
      )}
    >
      {items.map((item) => {
        const Icon = item.icon

        return (
          <div
            key={item.label}
            className="rounded-xl bg-card p-4 shadow-xs ring-1 ring-foreground/10"
          >
            <dt className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
              {Icon ? (
                <Icon aria-hidden="true" className="size-3.5 text-primary" />
              ) : null}
              {item.label}
            </dt>
            <dd className="mt-1.5 text-2xl leading-none font-semibold tracking-[-0.03em] tabular-nums">
              {item.value}
            </dd>
            {item.hint ? (
              <dd className="mt-1.5 text-[11px] text-muted-foreground">
                {item.hint}
              </dd>
            ) : null}
          </div>
        )
      })}
    </dl>
  )
}
