import type { ReactNode } from "react"

import { Sidebar } from "@/components/layout/sidebar"
import { StorageNotice } from "@/components/layout/storage-notice"
import { Topbar } from "@/components/layout/topbar"

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[4.75rem_minmax(0,1fr)] lg:grid-cols-[17rem_minmax(0,1fr)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-h-dvh min-w-0 flex-col">
        <Topbar />
        <main
          id="main-content"
          className="mx-auto w-full max-w-[90rem] flex-1 px-4 pt-6 pb-12 sm:px-6 lg:px-8 lg:pt-8"
        >
          <StorageNotice />
          {children}
        </main>
        <footer className="mx-auto flex w-full max-w-[90rem] items-center justify-between gap-4 px-4 pb-6 text-[11px] text-muted-foreground sm:px-6 lg:px-8">
          <span>Trackora · Your career, in control.</span>
          <span className="hidden sm:inline">Private by default · Saved locally</span>
        </footer>
      </div>
    </div>
  )
}
