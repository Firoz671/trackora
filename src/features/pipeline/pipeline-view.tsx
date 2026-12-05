"use client"

import Link from "next/link"
import { useMemo, useState, type CSSProperties } from "react"
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
  type ScreenReaderInstructions,
} from "@dnd-kit/core"
import {
  CircleCheckBigIcon,
  Columns3Icon,
  GripVerticalIcon,
  LayersIcon,
  XCircleIcon,
} from "lucide-react"
import { toast } from "sonner"

import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/page-skeleton"
import { StatusBadge } from "@/components/shared/status-badge"
import { SummaryStrip } from "@/components/shared/summary-strip"
import { buttonVariants } from "@/components/ui/button"
import { ApplicationStatusMenu } from "@/features/applications/application-status-menu"
import {
  resolveDragTransition,
  resolveDropStatus,
} from "@/features/pipeline/pipeline-dnd"
import { useHydrated } from "@/hooks/use-hydrated"
import { useNow } from "@/hooks/use-now"
import { STATUS_META } from "@/lib/constants"
import { getPipelineCounts } from "@/lib/dashboard"
import { formatShortDate, pluralize } from "@/lib/format"
import { cn } from "@/lib/utils"
import { selectOfferCount } from "@/store/selectors"
import { useTrackora } from "@/store/trackora-store"
import {
  APPLICATION_STATUSES,
  type Application,
  type ApplicationStatus,
} from "@/types/domain"

const screenReaderInstructions: ScreenReaderInstructions = {
  draggable:
    "To pick up an application, press Space or Enter. Use the arrow keys to move it to another column. Press Space or Enter again to drop it, or Escape to cancel.",
}

function PipelineCard({ application }: { application: Application }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: application.id,
      data: { status: application.status },
    })

  return (
    <article
      ref={setNodeRef}
      style={
        transform
          ? {
              transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
            }
          : undefined
      }
      className={cn(
        "rounded-lg border border-border/80 bg-background/70 p-2.5 shadow-xs",
        isDragging && "opacity-40",
      )}
    >
      <div className="flex items-start gap-1.5">
        <div className="min-w-0 flex-1">
          <Link
            href={`/applications/${application.id}`}
            className="block truncate text-[11px] font-semibold hover:text-primary focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {application.role}
          </Link>
          <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
            {application.company}
          </p>
        </div>
        <button
          type="button"
          className={cn(
            buttonVariants({ variant: "ghost", size: "icon-xs" }),
            "cursor-grab text-muted-foreground active:cursor-grabbing",
          )}
          aria-label={`Move ${application.company} ${application.role}`}
          {...listeners}
          {...attributes}
        >
          <GripVerticalIcon aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2">
        <ApplicationStatusMenu
          application={application}
          className="h-7 w-full justify-between px-2 text-[10px]"
        />
      </div>
    </article>
  )
}

function PipelineColumn({
  status,
  applications,
  now,
}: {
  status: ApplicationStatus
  applications: Application[]
  now: Date
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: { status },
  })
  const meta = STATUS_META[status]
  const columnApplications = [...applications]
    .filter((application) => application.status === status)
    .sort(
      (a, b) =>
        a.boardOrder - b.boardOrder ||
        a.company.localeCompare(b.company, undefined, {
          sensitivity: "base",
        }),
    )

  return (
    <div
      ref={setNodeRef}
      role="group"
      aria-label={`${meta.label} column, ${pluralize(
        columnApplications.length,
        "application",
      )}`}
      data-status={status}
      className={cn(
        "flex min-h-[18rem] min-w-[15.5rem] flex-col rounded-xl border border-border bg-card shadow-xs transition-colors xl:min-w-0",
        isOver && "border-primary/50 ring-2 ring-primary/20",
      )}
    >
      <div
        className="h-1 rounded-t-xl bg-[var(--status-accent)]"
        aria-hidden="true"
        style={
          {
            "--status-accent": `var(${meta.accentVar})`,
          } as CSSProperties
        }
      />
      <div className="flex items-center justify-between gap-2 border-b border-border/70 px-3 py-2.5">
        <span className="flex min-w-0 items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-1.5 shrink-0 rounded-full bg-[var(--status-accent)]"
            style={
              {
                "--status-accent": `var(${meta.accentVar})`,
              } as CSSProperties
            }
          />
          <span className="truncate text-[11px] font-semibold">
            {meta.label}
          </span>
        </span>
        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground tabular-nums">
          {columnApplications.length}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-2">
        {columnApplications.map((application) => (
          <PipelineCard key={application.id} application={application} />
        ))}

        {columnApplications.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border/80 px-2 py-8 text-center">
            <p className="text-[10px] leading-4 text-muted-foreground">
              No roles in this stage. Drag one here or use a card&apos;s status
              menu.
            </p>
          </div>
        ) : null}
      </div>

      <p className="border-t border-border/60 px-3 py-2 text-[9px] text-muted-foreground">
        {columnApplications.length > 0
          ? `Oldest applied ${formatShortDate(
              columnApplications[columnApplications.length - 1]!.appliedAt,
              now,
            )}`
          : "Drop a card here"}
      </p>
    </div>
  )
}

export function PipelineView() {
  const hydrated = useHydrated()
  const now = useNow()
  const applications = useTrackora((state) => state.applications)
  const offers = useTrackora((state) => selectOfferCount(state))
  const changeApplicationStatus = useTrackora(
    (state) => state.changeApplicationStatus,
  )
  const [activeId, setActiveId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 8 },
    }),
    useSensor(KeyboardSensor),
  )

  const counts = useMemo(() => getPipelineCounts(applications), [applications])
  const activeApplication = activeId
    ? applications.find((application) => application.id === activeId) ?? null
    : null
  const activeCount = counts
    .filter((entry) =>
      ["applied", "screening", "interview", "technical-test"].includes(
        entry.status,
      ),
    )
    .reduce((total, entry) => total + entry.count, 0)
  const rejected =
    counts.find((entry) => entry.status === "rejected")?.count ?? 0

  const announcements: Announcements = {
    onDragStart({ active }) {
      const application = applications.find(
        (candidate) => candidate.id === active.id,
      )
      return application
        ? `Picked up ${application.company} ${application.role}, currently in ${STATUS_META[application.status].label}.`
        : "Picked up an application."
    },
    onDragOver({ active, over }) {
      const application = applications.find(
        (candidate) => candidate.id === active.id,
      )
      const status = resolveDropStatus(
        over ? String(over.id) : null,
        over?.data.current?.status,
      )
      return application && status
        ? `${application.company} ${application.role} is over the ${STATUS_META[status].label} column.`
        : `${application?.company ?? "Application"} is not over a column.`
    },
    onDragEnd({ active, over }) {
      const application = applications.find(
        (candidate) => candidate.id === active.id,
      )
      const status = resolveDropStatus(
        over ? String(over.id) : null,
        over?.data.current?.status,
      )
      return application && status
        ? `${application.company} ${application.role} moved to ${STATUS_META[status].label}.`
        : `${application?.company ?? "Application"} was dropped.`
    },
    onDragCancel({ active }) {
      const application = applications.find(
        (candidate) => candidate.id === active.id,
      )
      return `Moving ${application?.company ?? "the application"} was cancelled.`
    },
  }

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id))
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null)

    const transition = resolveDragTransition(
      applications,
      String(event.active.id),
      event.over ? String(event.over.id) : null,
      event.over?.data.current?.status,
    )

    if (!transition) return

    changeApplicationStatus(transition.application.id, transition.status)
    toast.success(`Moved to ${STATUS_META[transition.status].label}`, {
      description: `${transition.application.company} · ${transition.application.role}`,
    })
  }

  if (!hydrated || !now) {
    return <PageSkeleton cards={3} blocks={1} />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pipeline"
        title="A calmer way to move work forward."
        description="Drag a role between stages, or use the status menu on any card. Every move updates the application's status history automatically."
      />

      <SummaryStrip
        items={[
          {
            label: "Tracked roles",
            value: applications.length,
            hint: "Across all stages",
            icon: Columns3Icon,
          },
          {
            label: "Active",
            value: activeCount,
            hint: "Still in play",
            icon: LayersIcon,
          },
          {
            label: "Offers",
            value: offers,
            hint: "Reached offer stage",
            icon: CircleCheckBigIcon,
          },
          {
            label: "Closed",
            value: rejected,
            hint: "Currently rejected",
            icon: XCircleIcon,
          },
        ]}
      />

      <p className="text-xs text-muted-foreground">
        Tip: on touch screens, press and hold a card&apos;s grip handle to drag.
        Swipe normally to scroll the board sideways.
      </p>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
        accessibility={{ announcements, screenReaderInstructions }}
      >
        <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          <div className="grid w-max grid-flow-col auto-cols-[minmax(15.5rem,1fr)] gap-2.5 xl:w-full xl:grid-flow-row xl:grid-cols-6 xl:auto-cols-auto">
            {APPLICATION_STATUSES.map((status) => (
              <PipelineColumn
                key={status}
                status={status}
                applications={applications}
                now={now}
              />
            ))}
          </div>
        </div>

        <DragOverlay>
          {activeApplication ? (
            <div className="w-[15.5rem] rounded-lg border border-primary/30 bg-popover p-3 shadow-lg">
              <p className="truncate text-xs font-semibold">
                {activeApplication.role}
              </p>
              <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
                {activeApplication.company}
              </p>
              <div className="mt-2">
                <StatusBadge
                  status={activeApplication.status}
                  className="h-5 px-2 text-[9px]"
                />
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  )
}
