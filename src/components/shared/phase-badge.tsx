import type { ReactNode } from "react"
import { LockKeyholeIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export function PhaseBadge({
  phase,
  className,
}: {
  phase: "III" | "IV"
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-1 text-[10px] font-semibold tracking-[0.08em] text-primary uppercase",
        className,
      )}
    >
      <LockKeyholeIcon aria-hidden="true" className="size-3" />
      Phase {phase}
    </span>
  )
}

export function RoadmapCard({
  title,
  description,
  icon,
  items,
  footer,
  className,
}: {
  title: string
  description: string
  icon?: ReactNode
  items: { title: string; description: string }[]
  footer?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-5 shadow-xs",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        {icon ? (
          <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/10">
            {icon}
          </span>
        ) : null}
        <div>
          <h2 className="text-base font-semibold tracking-[-0.01em]">
            {title}
          </h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      <ul className="mt-5 space-y-3.5">
        {items.map((item) => (
          <li key={item.title} className="flex gap-2.5">
            <span
              aria-hidden="true"
              className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/60"
            />
            <span>
              <span className="block text-sm font-medium">{item.title}</span>
              <span className="block text-xs leading-5 text-muted-foreground">
                {item.description}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {footer ? (
        <div className="mt-5 border-t border-border/70 pt-4">{footer}</div>
      ) : null}
    </div>
  )
}
