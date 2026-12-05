"use client"

import { PlusIcon } from "lucide-react"

import { ApplicationFormDialog } from "@/features/applications/application-form-dialog"
import { Button } from "@/components/ui/button"

export function AddApplicationDialog() {
  return (
    <ApplicationFormDialog
      trigger={
        <Button size="sm" className="h-8 px-2.5 shadow-sm sm:px-3">
          <PlusIcon aria-hidden="true" />
          <span aria-hidden="true" className="hidden sm:inline">
            Add application
          </span>
          <span className="sr-only">Add application</span>
        </Button>
      }
    />
  )
}
