"use client"

import Link from "next/link"
import { LayoutDashboardIcon, Settings2Icon, SparklesIcon } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { getInitials } from "@/lib/format"
import { useTrackora } from "@/store/trackora-store"

export function ProfileMenu() {
  const profile = useTrackora((state) => state.profile)
  const isDemoData = useTrackora((state) => state.isDemoData)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-full ring-1 ring-border/80"
          >
            <span className="sr-only">Open profile menu</span>
            <Avatar size="sm" className="size-7" aria-hidden="true">
              <AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-accent-foreground">
                {getInitials(profile.name, "TR")}
              </AvatarFallback>
            </Avatar>
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-64">
        <div className="flex items-center gap-3 px-2 pt-2 pb-3">
          <Avatar className="bg-primary/10">
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-accent-foreground">
              {getInitials(profile.name, "TR")}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {profile.name || "Your workspace"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {profile.email || "Local-only profile"}
            </p>
          </div>
        </div>
        {isDemoData ? (
          <div className="mx-2 mb-2 flex items-center gap-2 rounded-md bg-primary/5 px-2 py-1.5 text-[11px] text-primary ring-1 ring-primary/10">
            <SparklesIcon aria-hidden="true" className="size-3 shrink-0" />
            Sample workspace
          </div>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/" />}>
          <LayoutDashboardIcon aria-hidden="true" />
          Dashboard
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/settings" />}>
          <Settings2Icon aria-hidden="true" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <div className="px-2 py-1.5">
          <Badge variant="outline" className="text-[10px] text-muted-foreground">
            Local-first · Your data stays here
          </Badge>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
