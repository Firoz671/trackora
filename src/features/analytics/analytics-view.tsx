import Link from "next/link"
import {
  ArrowRightIcon,
  BarChart3Icon,
  ChartNoAxesCombinedIcon,
  GaugeIcon,
  GitMergeIcon,
  SparklesIcon,
} from "lucide-react"

import { PageHeader } from "@/components/shared/page-header"
import { PhaseBadge } from "@/components/shared/phase-badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

const PREVIEWS = [
  {
    icon: GaugeIcon,
    title: "Response rate",
    description:
      "See how often applications turn into a reply, by source and role type.",
    visual: (
      <div className="flex items-center gap-4">
        <div className="relative grid size-20 place-items-center rounded-full border-4 border-dashed border-border">
          <span className="text-xs font-medium text-muted-foreground">—</span>
        </div>
        <div className="flex-1 space-y-2">
          <div className="h-2 w-3/4 rounded-full bg-muted" />
          <div className="h-2 w-1/2 rounded-full bg-muted" />
          <div className="h-2 w-2/3 rounded-full bg-muted" />
        </div>
      </div>
    ),
  },
  {
    icon: GitMergeIcon,
    title: "Stage conversion",
    description:
      "Follow the drop-off between applied, screening, interview, and offer.",
    visual: (
      <div className="flex h-20 items-end gap-1.5">
        {[90, 68, 50, 34, 18].map((height, index) => (
          <div
            key={index}
            style={{ height: `${height}%` }}
            className="flex-1 rounded-t-sm bg-muted"
          />
        ))}
      </div>
    ),
  },
  {
    icon: ChartNoAxesCombinedIcon,
    title: "Source performance",
    description:
      "Learn which channels consistently lead to real conversations.",
    visual: (
      <div className="space-y-2.5">
        {[80, 55, 35, 20].map((width, index) => (
          <div key={index} className="flex items-center gap-2">
            <div className="h-6 w-6 rounded bg-muted" />
            <div
              style={{ width: `${width}%` }}
              className="h-2.5 rounded-full bg-muted"
            />
          </div>
        ))}
      </div>
    ),
  },
] as const

export function AnalyticsView() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Analytics"
        title="Understand the shape of your search."
        description="Deeper insight is deliberately deferred until the workspace can capture richer outcomes. The dashboard already surfaces the signals you have today."
        actions={<PhaseBadge phase="IV" />}
      />

      <Card className="relative overflow-hidden border-0 gap-0 py-0 ring-1 ring-foreground/10">
        <div
          aria-hidden="true"
          className="surface-grid pointer-events-none absolute inset-0 opacity-40"
        />
        <div className="relative flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/10">
            <BarChart3Icon aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold tracking-[-0.01em]">
              Advanced analytics, without invented trends
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">
              Phase II focuses on a trustworthy foundation. Charts and summaries
              only use real workspace data — no fabricated comparisons or
              placeholder percentages.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-fit shrink-0"
            render={<Link href="/" />}
          >
            See today&apos;s signals
            <ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
          </Button>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {PREVIEWS.map((preview) => (
          <Card key={preview.title} className="gap-0 py-0">
            <div className="flex items-start gap-3 px-5 pt-5">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <preview.icon aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">{preview.title}</h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {preview.description}
                </p>
              </div>
            </div>
            <div className="px-5 py-6">{preview.visual}</div>
            <div className="mt-auto flex items-center justify-between border-t border-border/70 px-5 py-3">
              <span className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                Preview only
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                <SparklesIcon aria-hidden="true" className="size-2.5" />
                Phase IV
              </span>
            </div>
          </Card>
        ))}
      </div>

      <Card className="gap-0 p-5">
        <h2 className="text-sm font-semibold">What you can see now</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {[
            {
              title: "Application activity",
              text: "Eight weeks of submissions on the dashboard.",
            },
            {
              title: "Pipeline distribution",
              text: "Where every tracked role stands today.",
            },
            {
              title: "Upcoming interviews",
              text: "The next conversations, ordered by time.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-lg border border-border/70 bg-muted/25 p-3"
            >
              <p className="text-xs font-medium">{item.title}</p>
              <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
                {item.text}
              </p>
            </div>
          ))}
        </div>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80"
        >
          Back to dashboard
          <ArrowRightIcon aria-hidden="true" className="size-3.5" />
        </Link>
      </Card>
    </div>
  )
}
