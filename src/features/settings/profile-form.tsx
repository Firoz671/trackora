"use client"

import { useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { SaveIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  profileFormSchema,
  type ProfileFormValues,
} from "@/lib/validation"
import { useTrackora } from "@/store/trackora-store"

function FieldError({
  id,
  message,
}: {
  id: string
  message?: string
}) {
  if (!message) return null

  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {message}
    </p>
  )
}

export function ProfileForm() {
  const profile = useTrackora((state) => state.profile)
  const updateProfile = useTrackora((state) => state.updateProfile)
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: profile,
  })
  const { errors, isSubmitting } = form.formState

  useEffect(() => {
    form.reset(profile)
  }, [profile, form])

  const onSubmit = form.handleSubmit((values) => {
    updateProfile({
      name: values.name.trim(),
      email: values.email.trim(),
      headline: values.headline.trim(),
    })
    toast.success("Profile saved", {
      description: "Your details are stored in this browser.",
    })
  })

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="profile-name">Name</Label>
        <Input
          id="profile-name"
          autoComplete="name"
          maxLength={80}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "profile-name-error" : undefined}
          {...form.register("name")}
        />
        <FieldError id="profile-name-error" message={errors.name?.message} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="profile-email">Email</Label>
        <Input
          id="profile-email"
          type="email"
          autoComplete="email"
          maxLength={120}
          placeholder="you@example.com"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={
            errors.email ? "profile-email-error" : undefined
          }
          {...form.register("email")}
        />
        <FieldError
          id="profile-email-error"
          message={errors.email?.message}
        />
        <p className="text-[11px] text-muted-foreground">
          Optional. Used only in this workspace.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="profile-headline">Headline</Label>
        <Input
          id="profile-headline"
          maxLength={120}
          placeholder="Product designer building thoughtful tools"
          aria-invalid={Boolean(errors.headline)}
          aria-describedby={
            errors.headline ? "profile-headline-error" : undefined
          }
          {...form.register("headline")}
        />
        <FieldError
          id="profile-headline-error"
          message={errors.headline?.message}
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" size="sm" disabled={isSubmitting}>
          <SaveIcon aria-hidden="true" />
          Save profile
        </Button>
      </div>
    </form>
  )
}
