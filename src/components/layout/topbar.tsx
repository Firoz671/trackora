"use client"

import Link from "next/link"
import { useState } from "react"
import { MenuIcon, ShieldCheckIcon } from "lucide-react"

import { AddApplicationDialog } from "@/components/layout/add-application-dialog"
import {
  AppNavigation,
  SettingsNavigationLink,
} from "@/components/layout/app-navigation"
import { ProfileMenu } from "@/components/layout/profile-menu"
import { ThemeMenu } from "@/components/layout/theme-menu"
import { Brand } from "@/components/shared/brand"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { getPageMeta } from "@/lib/constants"
import { usePathname } from "next/navigation"

export function Topbar() {
  const pathname = usePathname()
  const page = getPageMeta(pathname)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-border/70 bg-background/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-2 md:hidden">
        <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <SheetTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Open navigation"
              >
                <MenuIcon aria-hidden="true" className="size-[18px]" />
              </Button>
            }
          />
          <SheetContent
            side="left"
            className="w-[18rem] max-w-[86vw] p-0"
          >
            <div className="flex h-full flex-col overflow-y-auto p-4">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <Link
                href="/"
                className="mb-6 mt-1 flex w-fit items-center rounded-lg px-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                onClick={() => setMobileNavOpen(false)}
              >
                <Brand showTagline />
              </Link>
              <AppNavigation onNavigate={() => setMobileNavOpen(false)} />
              <div className="mt-auto space-y-3 pt-8">
                <SettingsNavigationLink
                  onNavigate={() => setMobileNavOpen(false)}
                />
                <div className="rounded-xl border border-border bg-muted/40 p-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-semibold">
                    <ShieldCheckIcon
                      aria-hidden="true"
                      className="size-3.5 text-emerald-600 dark:text-emerald-400"
                    />
                    Local-first by design
                  </p>
                  <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                    Your workspace lives in this browser. No account, no server,
                    no noise.
                  </p>
                </div>
              </div>
            </div>
          </SheetContent>
        </Sheet>

        <Link
          href="/"
          aria-label="Trackora dashboard"
          className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <Brand markClassName="size-8" />
        </Link>
      </div>

      <div className="hidden min-w-0 items-center gap-2 md:flex">
        <span className="text-xs font-medium text-muted-foreground">
          Trackora
        </span>
        <span aria-hidden="true" className="text-xs text-muted-foreground/50">
          /
        </span>
        <span className="truncate text-sm font-semibold">{page.label}</span>
      </div>

      <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
        <AddApplicationDialog />
        <ThemeMenu />
        <ProfileMenu />
      </div>
    </header>
  )
}
