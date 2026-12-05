"use client"

import { useEffect, useState, type ReactElement } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm, Controller } from "react-hook-form"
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
  EMPLOYMENT_TYPE_OPTIONS,
  STATUS_OPTIONS,
  WORK_MODE_OPTIONS,
} from "@/lib/constants"
import { formatDateOnly } from "@/lib/dates"
import {
  applicationFormSchema,
  toApplicationInput,
  toApplicationPatch,
  type ApplicationFormValues,
} from "@/lib/validation"
import { useTrackora } from "@/store/trackora-store"
import type { Application } from "@/types/domain"

const SALARY_PERIOD_OPTIONS = [
  { value: "year", label: "Per year" },
  { value: "month", label: "Per month" },
  { value: "hour", label: "Per hour" },
] as const

const EMPTY_WORK_MODE = { value: "", label: "Not set" }
const EMPTY_EMPLOYMENT_TYPE = { value: "", label: "Not set" }

function getDefaultValues(application?: Application): ApplicationFormValues {
  return {
    company: application?.company ?? "",
    role: application?.role ?? "",
    location: application?.location ?? "",
    workMode: application?.workMode ?? "",
    employmentType: application?.employmentType ?? "",
    status: application?.status ?? "applied",
    appliedAt: application?.appliedAt ?? "",
    jobUrl: application?.jobUrl ?? "",
    source: application?.source ?? "",
    salaryMin:
      application?.salary?.min !== null && application?.salary?.min !== undefined
        ? String(application.salary.min)
        : "",
    salaryMax:
      application?.salary?.max !== null && application?.salary?.max !== undefined
        ? String(application.salary.max)
        : "",
    salaryCurrency: application?.salary?.currency ?? "USD",
    salaryPeriod: application?.salary?.period ?? "year",
    description: application?.description ?? "",
    tags: application?.tags.join(", ") ?? "",
    notes: application?.notes ?? "",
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

export function ApplicationFormDialog({
  application,
  trigger,
  open: controlledOpen,
  onOpenChange,
  onSaved,
}: {
  application?: Application
  trigger?: ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onSaved?: (application: Application) => void
}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const addApplication = useTrackora((state) => state.addApplication)
  const updateApplication = useTrackora((state) => state.updateApplication)
  const changeApplicationStatus = useTrackora(
    (state) => state.changeApplicationStatus,
  )
  const open = controlledOpen ?? internalOpen
  const isEditing = application !== undefined

  const form = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: getDefaultValues(application),
  })

  useEffect(() => {
    if (!open) return
    const defaults = getDefaultValues(application)
    if (!defaults.appliedAt) {
      defaults.appliedAt = formatDateOnly(new Date())
    }
    form.reset(defaults)
  }, [application, form, open])

  const setOpen = (nextOpen: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(nextOpen)
    onOpenChange?.(nextOpen)
  }

  const onSubmit = form.handleSubmit((values) => {
    if (application) {
      updateApplication(application.id, toApplicationPatch(values))
      if (values.status !== application.status) {
        changeApplicationStatus(application.id, values.status)
      }
      toast.success("Application updated", {
        description: `${values.company} · ${values.role}`,
      })
      const updated = useTrackora
        .getState()
        .applications.find((candidate) => candidate.id === application.id)
      if (updated) onSaved?.(updated)
    } else {
      const created = addApplication(toApplicationInput(values))
      toast.success("Application added", {
        description: `${created.company} · ${created.role}`,
      })
      onSaved?.(created)
    }

    setOpen(false)
  })

  const { errors } = form.formState

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger render={trigger} /> : null}
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {isEditing ? "Edit application" : "Add an application"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the details for this role. Changing the status records a new entry in the timeline."
              : "Capture the essentials now; you can refine salary, tags, and notes any time."}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-5" onSubmit={onSubmit} noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="application-company">Company</Label>
              <Input
                id="application-company"
                autoComplete="organization"
                aria-invalid={Boolean(errors.company)}
                aria-describedby={
                  errors.company ? "application-company-error" : undefined
                }
                {...form.register("company")}
              />
              <FieldError
                id="application-company-error"
                message={errors.company?.message}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="application-role">Role</Label>
              <Input
                id="application-role"
                autoComplete="organization-title"
                aria-invalid={Boolean(errors.role)}
                aria-describedby={
                  errors.role ? "application-role-error" : undefined
                }
                {...form.register("role")}
              />
              <FieldError
                id="application-role-error"
                message={errors.role?.message}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="application-location">Location</Label>
              <Input
                id="application-location"
                autoComplete="address-level2"
                placeholder="City or remote"
                aria-invalid={Boolean(errors.location)}
                aria-describedby={
                  errors.location ? "application-location-error" : undefined
                }
                {...form.register("location")}
              />
              <FieldError
                id="application-location-error"
                message={errors.location?.message}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="application-applied-at">Applied on</Label>
              <Input
                id="application-applied-at"
                type="date"
                aria-invalid={Boolean(errors.appliedAt)}
                aria-describedby={
                  errors.appliedAt ? "application-applied-at-error" : undefined
                }
                {...form.register("appliedAt")}
              />
              <FieldError
                id="application-applied-at-error"
                message={errors.appliedAt?.message}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="application-status">Status</Label>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select
                    items={STATUS_OPTIONS.map((option) => ({
                      value: option.value,
                      label: option.label,
                    }))}
                    value={field.value}
                    onValueChange={(value) => field.onChange(value)}
                  >
                    <SelectTrigger
                      id="application-status"
                      className="w-full"
                      aria-invalid={Boolean(errors.status)}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError
                id="application-status-error"
                message={errors.status?.message}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="application-work-mode">Work mode</Label>
              <Controller
                control={form.control}
                name="workMode"
                render={({ field }) => (
                  <Select
                    items={[
                      EMPTY_WORK_MODE,
                      ...WORK_MODE_OPTIONS.map((option) => ({
                        value: option.value,
                        label: option.label,
                      })),
                    ]}
                    value={field.value}
                    onValueChange={(value) => field.onChange(value ?? "")}
                  >
                    <SelectTrigger
                      id="application-work-mode"
                      className="w-full"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Not set</SelectItem>
                      {WORK_MODE_OPTIONS.map((option) => (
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
              <Label htmlFor="application-employment-type">
                Employment type
              </Label>
              <Controller
                control={form.control}
                name="employmentType"
                render={({ field }) => (
                  <Select
                    items={[
                      EMPTY_EMPLOYMENT_TYPE,
                      ...EMPLOYMENT_TYPE_OPTIONS.map((option) => ({
                        value: option.value,
                        label: option.label,
                      })),
                    ]}
                    value={field.value}
                    onValueChange={(value) => field.onChange(value ?? "")}
                  >
                    <SelectTrigger
                      id="application-employment-type"
                      className="w-full"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Not set</SelectItem>
                      {EMPLOYMENT_TYPE_OPTIONS.map((option) => (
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
              <Label htmlFor="application-source">Source</Label>
              <Input
                id="application-source"
                placeholder="Referral, job board, company site"
                {...form.register("source")}
              />
            </div>
          </div>

          <fieldset className="space-y-3 rounded-xl border border-border/70 p-3.5">
            <legend className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Salary
            </legend>
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="application-salary-min">Minimum</Label>
                <Input
                  id="application-salary-min"
                  inputMode="decimal"
                  aria-invalid={Boolean(errors.salaryMin)}
                  aria-describedby={
                    errors.salaryMin ? "application-salary-min-error" : undefined
                  }
                  {...form.register("salaryMin")}
                />
                <FieldError
                  id="application-salary-min-error"
                  message={errors.salaryMin?.message}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="application-salary-max">Maximum</Label>
                <Input
                  id="application-salary-max"
                  inputMode="decimal"
                  aria-invalid={Boolean(errors.salaryMax)}
                  aria-describedby={
                    errors.salaryMax ? "application-salary-max-error" : undefined
                  }
                  {...form.register("salaryMax")}
                />
                <FieldError
                  id="application-salary-max-error"
                  message={errors.salaryMax?.message}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="application-salary-currency">Currency</Label>
                <Input
                  id="application-salary-currency"
                  maxLength={3}
                  className="uppercase"
                  aria-invalid={Boolean(errors.salaryCurrency)}
                  aria-describedby={
                    errors.salaryCurrency
                      ? "application-salary-currency-error"
                      : undefined
                  }
                  {...form.register("salaryCurrency")}
                />
                <FieldError
                  id="application-salary-currency-error"
                  message={errors.salaryCurrency?.message}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="application-salary-period">Period</Label>
                <Controller
                  control={form.control}
                  name="salaryPeriod"
                  render={({ field }) => (
                    <Select
                      items={[...SALARY_PERIOD_OPTIONS]}
                      value={field.value}
                      onValueChange={(value) => field.onChange(value)}
                    >
                      <SelectTrigger
                        id="application-salary-period"
                        className="w-full"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SALARY_PERIOD_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <Label htmlFor="application-job-url">Job posting URL</Label>
            <Input
              id="application-job-url"
              type="url"
              inputMode="url"
              placeholder="https://"
              aria-invalid={Boolean(errors.jobUrl)}
              aria-describedby={
                errors.jobUrl ? "application-job-url-error" : undefined
              }
              {...form.register("jobUrl")}
            />
            <FieldError
              id="application-job-url-error"
              message={errors.jobUrl?.message}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="application-tags">Tags</Label>
            <Input
              id="application-tags"
              placeholder="React, Remote, Design systems"
              aria-invalid={Boolean(errors.tags)}
              aria-describedby={
                errors.tags ? "application-tags-error" : undefined
              }
              {...form.register("tags")}
            />
            <p className="text-xs text-muted-foreground">
              Separate tags with commas. Up to 10 tags.
            </p>
            <FieldError
              id="application-tags-error"
              message={errors.tags?.message}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="application-description">Role description</Label>
            <Textarea
              id="application-description"
              rows={3}
              {...form.register("description")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="application-notes">Notes</Label>
            <Textarea
              id="application-notes"
              rows={3}
              {...form.register("notes")}
            />
          </div>

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancel
            </DialogClose>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {isEditing ? "Save changes" : "Add application"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
