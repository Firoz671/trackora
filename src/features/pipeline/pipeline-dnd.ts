import {
  APPLICATION_STATUSES,
  type Application,
  type ApplicationStatus,
} from "@/types/domain"

/**
 * Resolves the status a dragged application was dropped on. Columns expose
 * their status through dnd-kit data, but the droppable id is also the status
 * value, so either source is enough.
 */
export function resolveDropStatus(
  overId: string | null | undefined,
  overDataStatus?: unknown,
): ApplicationStatus | null {
  const candidate =
    typeof overDataStatus === "string" ? overDataStatus : overId ?? null

  if (!candidate) return null

  return (APPLICATION_STATUSES as readonly string[]).includes(candidate)
    ? (candidate as ApplicationStatus)
    : null
}

export interface DragTransition {
  application: Application
  status: ApplicationStatus
}

/**
 * Returns the application and target status only when a drop represents a
 * real status change. Dropping outside a column or onto the current column is
 * a no-op.
 */
export function resolveDragTransition(
  applications: Application[],
  activeId: string,
  overId: string | null | undefined,
  overDataStatus?: unknown,
): DragTransition | null {
  const application = applications.find(
    (candidate) => candidate.id === activeId,
  )
  const status = resolveDropStatus(overId, overDataStatus)

  if (!application || !status || application.status === status) return null

  return { application, status }
}
