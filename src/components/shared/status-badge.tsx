import { STATUS_META } from "@/lib/constants"
import { cn } from "@/lib/utils"
import type { ApplicationStatus } from "@/types/domain"

export function StatusBadge({
  status,
  className,
  withDot = true,
}: {
  status: ApplicationStatus
  className?: string
  withDot?: boolean
}) {
  const meta = STATUS_META[status]

  return (
    <span
      data-status={status}
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] leading-none font-semibold whitespace-nowrap",
        "border-[var(--status-border)] bg-[var(--status-tint)] text-[var(--status-text)]",
        className,
      )}
    >
      {withDot ? (
        <span
          aria-hidden="true"
          className="size-1.5 rounded-full bg-[var(--status-accent)]"
        />
      ) : null}
      {meta.label}
    </span>
  )
}
