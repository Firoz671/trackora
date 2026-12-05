"use client"

import { Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { pluralize } from "@/lib/format"
import { useTrackora } from "@/store/trackora-store"
import type { Application } from "@/types/domain"
import type { ReactElement } from "react"

export function DeleteApplicationDialog({
  application,
  trigger,
  onDeleted,
}: {
  application: Application
  trigger: ReactElement
  onDeleted?: () => void
}) {
  const interviewCount = useTrackora(
    (state) =>
      state.interviews.filter(
        (interview) => interview.applicationId === application.id,
      ).length,
  )
  const deleteApplication = useTrackora((state) => state.deleteApplication)

  const handleDelete = () => {
    deleteApplication(application.id)
    toast.success("Application deleted", {
      description:
        interviewCount > 0
          ? `${pluralize(interviewCount, "interview")} also removed.`
          : `${application.company} · ${application.role}`,
    })
    onDeleted?.()
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <Trash2Icon aria-hidden="true" />
          </AlertDialogMedia>
          <AlertDialogTitle>
            Delete the {application.company} application?
          </AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes {application.role} from your workspace.
            {interviewCount > 0
              ? ` It also deletes ${pluralize(interviewCount, "linked interview")}.`
              : " There are no linked interviews."}{" "}
            This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep application</AlertDialogCancel>
          <AlertDialogCancel
            variant="destructive"
            onClick={handleDelete}
            className="bg-destructive text-white hover:bg-destructive/90 dark:bg-destructive dark:text-white"
          >
            Delete application
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
