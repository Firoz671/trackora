"use client"

import { useEffect, useState, type ReactElement } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  INTERVIEW_OUTCOME_META,
  INTERVIEW_TYPE_OPTIONS,
} from "@/lib/constants"
import { formatDateTimeLocal } from "@/lib/dates"
import {
  interviewFormSchema,
  toInterviewInput,
  toInterviewPatch,
  type InterviewFormValues,
} from "@/lib/validation"
import { useTrackora } from "@/store/trackora-store"
import type { Interview, InterviewOutcome } from "@/types/domain"

const OUTCOME_OPTIONS = (
  Object.keys(INTERVIEW_OUTCOME_META) as InterviewOutcome[]
).map((value) => ({
  value,
  label: INTERVIEW_OUTCOME_META[value].label,
}))

function getDefaultScheduledAt(): string {
  const date = new Date()
  date.setMinutes(0, 0, 0)
  date.setHours(date.getHours() + 1)
  return formatDateTimeLocal(date)
}

function getDefaultValues(
  interview: Interview | undefined,
  defaultApplicationId: string | undefined,
): InterviewFormValues {
  return {
    applicationId: interview?.applicationId ?? defaultApplicationId ?? "",
    type: interview?.type ?? "phone-screen",
    scheduledAt: interview
      ? formatDateTimeLocal(new Date(interview.scheduledAt))
      : "",
    durationMinutes: String(interview?.durationMinutes ?? 60),
    location: interview?.location ?? "",
    meetingUrl: interview?.meetingUrl ?? "",
    interviewer: interview?.interviewer ?? "",
    notes: interview?.notes ?? "",
    outcome: interview?.outcome ?? "pending",
  }
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null

  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  )
}

export function InterviewFormDialog({
  interview,
  defaultApplicationId,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  interview?: Interview
  defaultApplicationId?: string
  trigger?: ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const applications = useTrackora((state) => state.applications)
  const addInterview = useTrackora((state) => state.addInterview)
  const updateInterview = useTrackora((state) => state.updateInterview)
  const open = controlledOpen ?? internalOpen
  const isEditing = interview !== undefined

  const form = useForm<InterviewFormValues>({
    resolver: zodResolver(interviewFormSchema),
    defaultValues: getDefaultValues(interview, defaultApplicationId),
  })

  useEffect(() => {
    if (!open) return
    const defaults = getDefaultValues(interview, defaultApplicationId)
    if (!defaults.scheduledAt) {
      defaults.scheduledAt = getDefaultScheduledAt()
    }
    form.reset(defaults)
  }, [defaultApplicationId, form, interview, open])

  const setOpen = (nextOpen: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(nextOpen)
    onOpenChange?.(nextOpen)
  }

  const onSubmit = form.handleSubmit((values) => {
    if (interview) {
      updateInterview(interview.id, toInterviewPatch(values))
      toast.success("Interview updated", {
        description: "The schedule and outcome are up to date.",
      })
    } else {
      addInterview(toInterviewInput(values))
      toast.success("Interview scheduled", {
        description: "It will appear on the dashboard and interviews page.",
      })
    }

    setOpen(false)
  })

  const { errors } = form.formState

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger render={trigger} /> : null}
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {isEditing ? "Edit interview" : "Schedule an interview"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the time, format, or outcome for this conversation."
              : "Link the conversation to an application so the next step stays visible."}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-5" onSubmit={onSubmit} noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="interview-application">Application</Label>
            <Controller
              control={form.control}
              name="applicationId"
              render={({ field }) => (
                <Select
                  items={applications.map((application) => ({
                    value: application.id,
                    label: `${application.company} — ${application.role}`,
                  }))}
                  value={field.value || null}
                  onValueChange={(value) => field.onChange(value ?? "")}
                  disabled={isEditing || applications.length === 0}
                >
                  <SelectTrigger
                    id="interview-application"
                    className="w-full"
                    aria-invalid={Boolean(errors.applicationId)}
                    aria-describedby={
                      errors.applicationId
                        ? "interview-application-error"
                        : undefined
                    }
                  >
                    <SelectValue placeholder="Choose an application" />
                  </SelectTrigger>
                  <SelectContent>
                    {applications.map((application) => (
                      <SelectItem key={application.id} value={application.id}>
                        {application.company} — {application.role}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {isEditing ? (
              <p className="text-xs text-muted-foreground">
                The linked application cannot be changed after creation.
              </p>
            ) : null}
            {applications.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Add an application first, then schedule an interview for it.
              </p>
            ) : null}
            <FieldError
              id="interview-application-error"
              message={errors.applicationId?.message}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="interview-type">Type</Label>
              <Controller
                control={form.control}
                name="type"
                render={({ field }) => (
                  <Select
                    items={INTERVIEW_TYPE_OPTIONS}
                    value={field.value}
                    onValueChange={(value) => field.onChange(value)}
                  >
                    <SelectTrigger id="interview-type" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {INTERVIEW_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="interview-outcome">Outcome</Label>
              <Controller
                control={form.control}
                name="outcome"
                render={({ field }) => (
                  <Select
                    items={OUTCOME_OPTIONS}
                    value={field.value}
                    onValueChange={(value) => field.onChange(value)}
                  >
                    <SelectTrigger id="interview-outcome" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {OUTCOME_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="interview-scheduled-at">Date and time</Label>
              <Input
                id="interview-scheduled-at"
                type="datetime-local"
                aria-invalid={Boolean(errors.scheduledAt)}
                aria-describedby={
                  errors.scheduledAt ? "interview-scheduled-at-error" : undefined
                }
                {...form.register("scheduledAt")}
              />
              <FieldError
                id="interview-scheduled-at-error"
                message={errors.scheduledAt?.message}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="interview-duration">Duration (minutes)</Label>
              <Input
                id="interview-duration"
                type="number"
                min={15}
                max={480}
                step={15}
                inputMode="numeric"
                aria-invalid={Boolean(errors.durationMinutes)}
                aria-describedby={
                  errors.durationMinutes
                    ? "interview-duration-error"
                    : undefined
                }
                {...form.register("durationMinutes")}
              />
              <FieldError
                id="interview-duration-error"
                message={errors.durationMinutes?.message}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="interview-location">Location</Label>
              <Input
                id="interview-location"
                placeholder="Office, address, or phone"
                {...form.register("location")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="interview-interviewer">Interviewer</Label>
              <Input
                id="interview-interviewer"
                placeholder="Name or panel"
                {...form.register("interviewer")}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="interview-meeting-url">Meeting URL</Label>
            <Input
              id="interview-meeting-url"
              type="url"
              inputMode="url"
              placeholder="https://"
              aria-invalid={Boolean(errors.meetingUrl)}
              aria-describedby={
                errors.meetingUrl ? "interview-meeting-url-error" : undefined
              }
              {...form.register("meetingUrl")}
            />
            <FieldError
              id="interview-meeting-url-error"
              message={errors.meetingUrl?.message}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="interview-notes">Notes</Label>
            <Textarea
              id="interview-notes"
              rows={3}
              placeholder="Topics to prepare, follow-ups, or feedback"
              {...form.register("notes")}
            />
          </div>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancel
            </DialogClose>
            <Button
              type="submit"
              disabled={form.formState.isSubmitting || applications.length === 0}
            >
              {isEditing ? "Save changes" : "Schedule interview"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
