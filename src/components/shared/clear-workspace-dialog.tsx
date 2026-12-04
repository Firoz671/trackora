"use client"

import type { VariantProps } from "class-variance-authority"
import { Trash2Icon } from "lucide-react"

import { AlertDialog } from "@/components/ui/alert-dialog"
import {
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button, type buttonVariants } from "@/components/ui/button"

export function ClearWorkspaceDialog({
  onConfirm,
  triggerLabel = "Start fresh",
  triggerVariant = "outline",
  triggerSize = "sm",
  triggerClassName,
  actionLabel = "Clear workspace",
  title = "Start fresh with an empty workspace?",
  description = "This removes every application and interview from this browser. It stays empty after a reload, so sample data will not be added again.",
}: {
  onConfirm: () => void
  triggerLabel?: string
  triggerVariant?: VariantProps<typeof buttonVariants>["variant"]
  triggerSize?: VariantProps<typeof buttonVariants>["size"]
  triggerClassName?: string
  actionLabel?: string
  title?: string
  description?: string
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button
            variant={triggerVariant}
            size={triggerSize}
            className={triggerClassName}
          >
            {triggerLabel}
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <Trash2Icon aria-hidden="true" />
          </AlertDialogMedia>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep my workspace</AlertDialogCancel>
          <AlertDialogCancel
            variant="destructive"
            onClick={onConfirm}
            className="bg-destructive text-white hover:bg-destructive/90 dark:bg-destructive dark:text-white"
          >
            {actionLabel}
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
