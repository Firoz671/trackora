import { INTERVIEW_OUTCOME_META } from "@/lib/constants"
import { cn } from "@/lib/utils"
import type { InterviewOutcome } from "@/types/domain"

const OUTCOME_STYLES: Record<InterviewOutcome, string> = {
  pending:
    "border-[var(--status-screening-border)] bg-[var(--status-screening-tint)] text-[var(--status-screening-text)]",
  passed:
    "border-[var(--status-offer-border)] bg-[var(--status-offer-tint)] text-[var(--status-offer-text)]",
  failed:
    "border-[var(--status-rejected-border)] bg-[var(--status-rejected-tint)] text-[var(--status-rejected-text)]",
  cancelled: "border-border bg-muted text-muted-foreground",
}

export function InterviewOutcomeBadge({
  outcome,
  className,
}: {
  outcome: InterviewOutcome
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full border px-2.5 text-[10px] font-semibold whitespace-nowrap",
        OUTCOME_STYLES[outcome],
        className,
      )}
    >
      {INTERVIEW_OUTCOME_META[outcome].label}
    </span>
  )
}
