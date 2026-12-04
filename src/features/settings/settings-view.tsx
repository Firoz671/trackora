"use client"

import type { ComponentType } from "react"
import {
  CheckCircle2Icon,
  DatabaseIcon,
  HardDriveIcon,
  MonitorIcon,
  MoonIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  SparklesIcon,
  SunIcon,
  UserRoundIcon,
} from "lucide-react"
import { toast } from "sonner"

import { ClearWorkspaceDialog } from "@/components/shared/clear-workspace-dialog"
import { PageHeader } from "@/components/shared/page-header"
import { PageSkeleton } from "@/components/shared/page-skeleton"
import { RoadmapCard } from "@/components/shared/phase-badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useHydrated } from "@/hooks/use-hydrated"
import { getInitials, pluralize } from "@/lib/format"
import { cn } from "@/lib/utils"
import { useTheme } from "@/providers/theme-provider"
import { useTrackora } from "@/store/trackora-store"
import type { ThemePreference } from "@/types/domain"

function ThemePreview({ variant }: { variant: ThemePreference }) {
  if (variant === "system") {
    return (
      <div
        aria-hidden="true"
        className="flex h-16 overflow-hidden rounded-lg border border-border/80"
      >
        <div className="relative flex-1 bg-[#F5F7FB] p-2">
          <div className="h-full rounded-sm border border-[#E4E8F0] bg-white p-1.5">
            <div className="h-1.5 w-7 rounded-full bg-[#D9DFEA]" />
            <div className="mt-1 h-1 w-10 rounded-full bg-[#E9EDF4]" />
            <div className="mt-2 h-3 rounded-sm bg-[#635BEB]/15" />
          </div>
        </div>
        <div className="relative flex-1 bg-[#0B1020] p-2">
          <div className="h-full rounded-sm border border-white/10 bg-[#141B2D] p-1.5">
            <div className="h-1.5 w-7 rounded-full bg-white/15" />
            <div className="mt-1 h-1 w-10 rounded-full bg-white/10" />
            <div className="mt-2 h-3 rounded-sm bg-[#8B84F2]/25" />
          </div>
        </div>
      </div>
    )
  }

  const dark = variant === "dark"

  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-16 gap-1 overflow-hidden rounded-lg border p-1.5",
        dark
          ? "border-white/10 bg-[#0B1020]"
          : "border-[#E4E8F0] bg-[#F5F7FB]",
      )}
    >
      <div
        className={cn(
          "w-4 rounded-sm",
          dark ? "bg-[#0F1629]" : "bg-white",
        )}
      >
        <div className="mx-auto mt-2 size-1.5 rounded-full bg-[#635BEB]" />
        <div
          className={cn(
            "mx-auto mt-1.5 h-0.5 w-2 rounded-full",
            dark ? "bg-white/20" : "bg-[#D9DFEA]",
          )}
        />
        <div
          className={cn(
            "mx-auto mt-1 h-0.5 w-2 rounded-full",
            dark ? "bg-white/10" : "bg-[#E9EDF4]",
          )}
        />
      </div>
      <div className="flex-1">
        <div
          className={cn(
            "flex h-4 items-center rounded-sm border px-1",
            dark
              ? "border-white/10 bg-[#141B2D]"
              : "border-[#E4E8F0] bg-white",
          )}
        >
          <div
            className={cn(
              "h-0.5 w-6 rounded-full",
              dark ? "bg-white/20" : "bg-[#D9DFEA]",
            )}
          />
          <div className="ml-auto size-1.5 rounded-full bg-[#635BEB]" />
        </div>
        <div className="mt-1.5 flex gap-1">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className={cn(
                "h-7 flex-1 rounded-sm border",
                dark
                  ? "border-white/10 bg-[#141B2D]"
                  : "border-[#E4E8F0] bg-white",
              )}
            >
              <div
                className={cn(
                  "mx-1 mt-1 h-0.5 w-4 rounded-full",
                  dark ? "bg-white/15" : "bg-[#D9DFEA]",
                )}
              />
              <div
                className={cn(
                  "mx-1 mt-1 h-1 rounded-sm",
                  index === 0
                    ? "bg-[#635BEB]/30"
                    : dark
                      ? "bg-white/5"
                      : "bg-[#F0F3F9]",
                )}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

const THEME_CHOICES: {
  value: ThemePreference
  label: string
  description: string
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>
}[] = [
  {
    value: "light",
    label: "Light",
    description: "Bright and focused for daytime work.",
    icon: SunIcon,
  },
  {
    value: "dark",
    label: "Dark",
    description: "Low-light comfort without losing clarity.",
    icon: MoonIcon,
  },
  {
    value: "system",
    label: "System",
    description: "Follows your device appearance.",
    icon: MonitorIcon,
  },
]

export function SettingsView() {
  const hydrated = useHydrated()
  const { theme, resolvedTheme, setTheme } = useTheme()
  const profile = useTrackora((state) => state.profile)
  const applications = useTrackora((state) => state.applications)
  const interviews = useTrackora((state) => state.interviews)
  const isDemoData = useTrackora((state) => state.isDemoData)
  const loadDemoData = useTrackora((state) => state.loadDemoData)
  const clearData = useTrackora((state) => state.clearData)

  if (!hydrated) {
    return <PageSkeleton cards={3} blocks={1} />
  }

  const hasWorkspaceData = applications.length > 0 || interviews.length > 0

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Settings"
        title="Make Trackora feel like yours."
        description="Appearance, local data, and the details that keep this workspace calm. Everything here stays in your browser."
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Card className="gap-0">
            <div className="flex items-start gap-3 px-5 pt-5">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/10">
                <SunIcon aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold tracking-[-0.01em]">
                  Appearance
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  Choose how the workspace looks. System follows your device and
                  updates automatically.
                </p>
              </div>
            </div>

            <div className="grid gap-3 px-5 pt-5 sm:grid-cols-3">
              {THEME_CHOICES.map((choice) => {
                const selected = theme === choice.value
                return (
                  <button
                    key={choice.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTheme(choice.value)}
                    className={cn(
                      "group rounded-xl border bg-card p-2.5 text-left transition-[border-color,box-shadow,background-color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      selected
                        ? "border-primary/60 bg-primary/[0.035] shadow-xs ring-2 ring-primary/15"
                        : "border-border hover:border-foreground/20 hover:bg-muted/25",
                    )}
                  >
                    <ThemePreview variant={choice.value} />
                    <span className="mt-2.5 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-sm font-medium">
                        <choice.icon
                          aria-hidden="true"
                          className="size-3.5 text-muted-foreground"
                        />
                        {choice.label}
                      </span>
                      {selected ? (
                        <CheckCircle2Icon
                          aria-hidden="true"
                          className="size-3.5 text-primary"
                        />
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-5 text-muted-foreground">
                      {choice.description}
                    </span>
                  </button>
                )
              })}
            </div>

            <p className="mt-4 border-t border-border/70 px-5 py-3 text-[11px] text-muted-foreground">
              Currently showing{" "}
              <span className="font-medium text-foreground">
                {resolvedTheme}
              </span>{" "}
              {theme === "system" ? "(from your system preference)" : ""}.
            </p>
          </Card>

          <Card className="gap-0">
            <div className="flex items-start gap-3 px-5 pt-5">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/10">
                <DatabaseIcon aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold tracking-[-0.01em]">
                  Data &amp; storage
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  Trackora is local-first. Your applications and interviews are
                  saved in this browser only.
                </p>
              </div>
            </div>

            <dl className="mt-5 grid gap-4 border-y border-border/70 px-5 py-4 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] text-muted-foreground">
                  Workspace source
                </dt>
                <dd className="mt-1.5">
                  <Badge variant={isDemoData ? "secondary" : "outline"}>
                    {isDemoData
                      ? "Sample workspace"
                      : hasWorkspaceData
                        ? "Your workspace"
                        : "Empty workspace"}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-foreground">
                  Stored locally
                </dt>
                <dd className="mt-1.5 flex items-center gap-1.5 text-sm font-medium">
                  <HardDriveIcon
                    aria-hidden="true"
                    className="size-3.5 text-muted-foreground"
                  />
                  This browser
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-foreground">
                  Applications
                </dt>
                <dd className="mt-1.5 text-sm font-medium">
                  {pluralize(applications.length, "application")}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-foreground">
                  Interviews
                </dt>
                <dd className="mt-1.5 text-sm font-medium">
                  {pluralize(interviews.length, "interview")}
                </dd>
              </div>
            </dl>

            <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-md text-[11px] leading-5 text-muted-foreground">
                Clearing removes every application and interview and will not
                add sample data again. Your theme choice is kept.
              </p>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {!isDemoData && applications.length === 0 ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      loadDemoData()
                      toast.success("Sample workspace loaded", {
                        description:
                          "Fourteen applications and nine interviews are ready to explore.",
                      })
                    }}
                  >
                    <RotateCcwIcon aria-hidden="true" />
                    Load sample data
                  </Button>
                ) : null}
                {hasWorkspaceData ? (
                  <ClearWorkspaceDialog
                    triggerLabel="Clear workspace"
                    triggerVariant="destructive"
                    triggerSize="sm"
                    actionLabel="Clear everything"
                    onConfirm={() => {
                      clearData()
                      toast.success("Workspace cleared", {
                        description:
                          "Applications and interviews were removed. Your profile and theme were kept.",
                      })
                    }}
                  />
                ) : null}
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card className="gap-0">
            <div className="flex items-start justify-between gap-3 px-5 pt-5">
              <div>
                <h2 className="text-base font-semibold tracking-[-0.01em]">
                  Workspace profile
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  A small introduction to this workspace.
                </p>
              </div>
              {isDemoData ? (
                <Badge variant="secondary" className="text-[10px]">
                  Sample
                </Badge>
              ) : null}
            </div>
            <div className="px-5 py-5">
              <div className="flex items-center gap-3">
                <Avatar size="lg" className="bg-primary/10">
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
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
              <p className="mt-4 text-xs leading-5 text-muted-foreground">
                {profile.headline ||
                  "Add a short headline when profile editing arrives in Phase III."}
              </p>
            </div>
            <div className="border-t border-border/70 px-5 py-3">
              <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <UserRoundIcon aria-hidden="true" className="size-3.5" />
                Profile editing arrives in Phase III.
              </p>
            </div>
          </Card>

          <RoadmapCard
            icon={<SparklesIcon aria-hidden="true" className="size-4" />}
            title="What comes next"
            description="The foundation is in place. These pieces build on it."
            items={[
              {
                title: "Applications & interviews",
                description:
                  "Create, edit, search, and move roles through the pipeline.",
              },
              {
                title: "Profile & preferences",
                description:
                  "Add your details and shape defaults like week start and page size.",
              },
              {
                title: "Deeper analytics",
                description:
                  "Outcome-aware insight once there is enough real history.",
              },
            ]}
          />

          <div className="rounded-xl border border-border bg-muted/25 p-4">
            <p className="flex items-center gap-2 text-xs font-semibold">
              <ShieldCheckIcon
                aria-hidden="true"
                className="size-3.5 text-emerald-600 dark:text-emerald-400"
              />
              Local-first, by design
            </p>
            <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">
              No account, backend, analytics scripts, or network sync. The entire
              workspace lives under the{" "}
              <code className="rounded bg-background px-1 py-0.5 font-mono text-[10px] ring-1 ring-border">
                trackora.store.v1
              </code>{" "}
              key in local storage.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
