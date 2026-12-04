"use client"

import Link from "next/link"
import { ShieldCheckIcon, SparklesIcon } from "lucide-react"

import { Brand, LogoMark } from "@/components/shared/brand"
import {
  AppNavigation,
  SettingsNavigationLink,
} from "@/components/layout/app-navigation"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { getInitials } from "@/lib/format"
import { useTrackora } from "@/store/trackora-store"

export function Sidebar() {
  const profile = useTrackora((state) => state.profile)
  const isDemoData = useTrackora((state) => state.isDemoData)

  return (
    <aside className="sticky top-0 hidden h-dvh flex-col border-r border-sidebar-border bg-sidebar md:flex">
      <div className="flex h-16 shrink-0 items-center justify-center border-b border-sidebar-border/70 px-3 lg:justify-start lg:px-5">
        <Link
          href="/"
          className="flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          aria-label="Trackora dashboard"
        >
          <LogoMark className="lg:hidden" />
          <Brand className="hidden lg:flex" showTagline />
        </Link>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-5">
        <AppNavigation labelMode="responsive" rail />
        <div className="mt-auto pt-6">
          <SettingsNavigationLink labelMode="responsive" rail />
        </div>
      </div>

      <div className="hidden shrink-0 border-t border-sidebar-border/70 p-3 lg:block">
        <div className="rounded-xl border border-sidebar-border bg-card/80 p-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <Avatar size="sm" className="bg-primary/10">
              <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">
                {getInitials(profile.name, "TR")}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">
                {profile.name || "Your workspace"}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                {profile.email || "Stored on this device"}
              </p>
            </div>
            {isDemoData ? (
              <SparklesIcon
                aria-hidden="true"
                className="size-3.5 shrink-0 text-primary"
              />
            ) : null}
          </div>
          <p className="mt-3 flex items-center gap-1.5 border-t border-border/70 pt-2.5 text-[10px] font-medium tracking-wide text-muted-foreground">
            <ShieldCheckIcon
              aria-hidden="true"
              className="size-3 text-emerald-600 dark:text-emerald-400"
            />
            Local-first · Saved in this browser
          </p>
        </div>
      </div>
    </aside>
  )
}
