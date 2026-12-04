"use client"

import {
  ArrowRightIcon,
  CalendarCheck2Icon,
  CheckCircle2Icon,
  Columns3Icon,
  PlusIcon,
  RouteIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

const NEXT_PHASE_FEATURES = [
  {
    icon: RouteIcon,
    title: "A guided application form",
    description: "Capture the role, source, salary, and notes in one calm flow.",
  },
  {
    icon: Columns3Icon,
    title: "Every application, organized",
    description: "Search, filter, and edit the roles already in your workspace.",
  },
  {
    icon: CalendarCheck2Icon,
    title: "Interview scheduling",
    description: "Add conversations and keep the next step visible.",
  },
]

export function AddApplicationDialog() {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button size="sm" className="h-8 px-2.5 shadow-sm sm:px-3">
            <PlusIcon aria-hidden="true" />
            <span className="hidden sm:inline">Add application</span>
            <span className="sr-only sm:hidden">Add application</span>
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <Badge variant="secondary" className="w-fit text-[10px] tracking-wide uppercase">
            Coming in Phase III
          </Badge>
          <DialogTitle className="mt-2 text-xl">
            Application creation is next.
          </DialogTitle>
          <DialogDescription className="leading-6">
            Phase II focuses on the workspace foundation and a dashboard that
            reflects your real data. The full application flow lands in the next
            phase.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border bg-muted/35 p-4">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            What Phase III adds
          </p>
          <ul className="mt-3 space-y-3">
            {NEXT_PHASE_FEATURES.map((feature) => (
              <li key={feature.title} className="flex gap-3">
                <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <feature.icon aria-hidden="true" className="size-3.5" />
                </span>
                <span>
                  <span className="block text-sm font-medium">
                    {feature.title}
                  </span>
                  <span className="block text-xs leading-5 text-muted-foreground">
                    {feature.description}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-start gap-2 text-xs leading-5 text-muted-foreground">
          <CheckCircle2Icon
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
          />
          For now, explore the sample workspace or reset it from Settings.
        </div>

        <DialogFooter>
          <DialogClose render={<Button variant="outline">Back to dashboard</Button>} />
          <DialogClose
            render={
              <Button>
                Keep exploring
                <ArrowRightIcon aria-hidden="true" data-icon="inline-end" />
              </Button>
            }
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
