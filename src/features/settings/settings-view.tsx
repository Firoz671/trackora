"use client"

import {
  DatabaseIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  UserRoundIcon,
} from "lucide-react"

import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/page-skeleton"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { AppearanceSettings } from "@/features/settings/appearance-settings"
import { DataSettings } from "@/features/settings/data-settings"
import { PreferencesForm } from "@/features/settings/preferences-form"
import { ProfileForm } from "@/features/settings/profile-form"
import { useHydrated } from "@/hooks/use-hydrated"
import { STORAGE_KEY, STORAGE_VERSION } from "@/lib/constants"
import { getInitials } from "@/lib/format"
import { APP_VERSION } from "@/lib/import-export"
import { useTrackora } from "@/store/trackora-store"

export function SettingsView() {
  const hydrated = useHydrated()
  const profile = useTrackora((state) => state.profile)
  const isDemoData = useTrackora((state) => state.isDemoData)

  if (!hydrated) {
    return <PageSkeleton cards={3} blocks={1} />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Settings"
        title="Make Trackora feel like yours."
        description="Appearance, workspace preferences, and the local data controls that keep this workspace calm. Everything here stays in your browser."
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Card
            aria-labelledby="settings-profile-heading"
            className="gap-0"
          >
            <div className="flex items-start justify-between gap-3 px-5 pt-5">
              <div className="flex items-start gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/10">
                  <UserRoundIcon aria-hidden="true" className="size-4" />
                </span>
                <div>
                  <h2
                    id="settings-profile-heading"
                    className="text-base font-semibold tracking-[-0.01em]"
                  >
                    Workspace profile
                  </h2>
                  <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                    A small introduction used in the dashboard greeting and
                    profile menu.
                  </p>
                </div>
              </div>
              {isDemoData ? (
                <Badge variant="secondary" className="text-[10px]">
                  Sample
                </Badge>
              ) : null}
            </div>

            <div className="mt-5 flex items-center gap-3 border-y border-border/70 bg-muted/15 px-5 py-3.5">
              <Avatar size="lg" className="bg-primary/10">
                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-accent-foreground">
                  {getInitials(profile.name, "TR")}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {profile.name || "Your workspace"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {profile.email || "No email added"}
                </p>
              </div>
            </div>

            <div className="px-5 py-5">
              <ProfileForm />
            </div>
          </Card>

          <AppearanceSettings />

          <Card
            aria-labelledby="settings-preferences-heading"
            className="gap-0"
          >
            <div className="flex items-start gap-3 px-5 pt-5">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/10">
                <SlidersHorizontalIcon
                  aria-hidden="true"
                  className="size-4"
                />
              </span>
              <div>
                <h2
                  id="settings-preferences-heading"
                  className="text-base font-semibold tracking-[-0.01em]"
                >
                  Preferences
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  Defaults for the applications list and weekly analytics.
                </p>
              </div>
            </div>
            <div className="px-5 py-5">
              <PreferencesForm />
            </div>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <Card aria-labelledby="settings-data-heading" className="gap-0">
            <div className="flex items-start gap-3 px-5 pt-5">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/10">
                <DatabaseIcon aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h2
                  id="settings-data-heading"
                  className="text-base font-semibold tracking-[-0.01em]"
                >
                  Data &amp; storage
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  Trackora is local-first. Export a backup before making
                  sweeping changes.
                </p>
              </div>
            </div>
            <div className="px-5 py-5">
              <DataSettings />
            </div>
          </Card>

          <Card aria-labelledby="settings-about-heading" className="gap-0">
            <div className="flex items-start gap-3 px-5 pt-5">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/10">
                <SparklesIcon aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h2
                  id="settings-about-heading"
                  className="text-base font-semibold tracking-[-0.01em]"
                >
                  About Trackora
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  A private workspace for the shape of your job search.
                </p>
              </div>
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 border-y border-border/70 px-5 py-4 text-xs">
              <div>
                <dt className="text-muted-foreground">Version</dt>
                <dd className="mt-1 font-medium">{APP_VERSION}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Schema</dt>
                <dd className="mt-1 font-medium">v{STORAGE_VERSION}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted-foreground">Storage key</dt>
                <dd className="mt-1 font-mono text-[11px]">{STORAGE_KEY}</dd>
              </div>
            </dl>
            <p className="flex items-start gap-2 px-5 py-4 text-[11px] leading-5 text-muted-foreground">
              <ShieldCheckIcon
                aria-hidden="true"
                className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
              />
              No account, backend, analytics scripts, or network sync. Your
              records stay in this browser until you export or clear them.
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
