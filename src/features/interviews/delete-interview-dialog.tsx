"use client"

import type { ReactElement } from "react"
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
import { formatDateTime } from "@/lib/format"
import { useTrackora } from "@/store/trackora-store"
import type { Interview } from "@/types/domain"

export function DeleteInterviewDialog({
  interview,
  trigger,
  onDeleted,
}: {
  interview: Interview
  trigger: ReactElement
  onDeleted?: () => void
}) {
  const deleteInterview = useTrackora((state) => state.deleteInterview)

  const handleDelete = () => {
    deleteInterview(interview.id)
    toast.success("Interview deleted", {
      description: formatDateTime(interview.scheduledAt),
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
          <AlertDialogTitle>Delete this interview?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes the conversation scheduled for{" "}
            {formatDateTime(interview.scheduledAt)}. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep interview</AlertDialogCancel>
          <AlertDialogCancel
            variant="destructive"
            onClick={handleDelete}
            className="bg-destructive text-white hover:bg-destructive/90 dark:bg-destructive dark:text-white"
          >
            Delete interview
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
