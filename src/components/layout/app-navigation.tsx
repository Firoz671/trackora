"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BriefcaseBusinessIcon,
  CalendarDaysIcon,
  ChartNoAxesColumnIncreasingIcon,
  Columns3Icon,
  LayoutDashboardIcon,
  Settings2Icon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import {
  PRIMARY_NAV_ITEMS,
  SETTINGS_NAV_ITEM,
  type NavItem,
} from "@/lib/constants"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { isNavItemActive } from "@/lib/navigation"

export type NavLabelMode = "always" | "never" | "responsive"

const NAV_ICONS: Record<NavItem["icon"], LucideIcon> = {
  dashboard: LayoutDashboardIcon,
  applications: BriefcaseBusinessIcon,
  pipeline: Columns3Icon,
  interviews: CalendarDaysIcon,
  analytics: ChartNoAxesColumnIncreasingIcon,
  settings: Settings2Icon,
}

export function NavigationLink({
  item,
  active,
  labelMode = "always",
  rail = false,
  onNavigate,
}: {
  item: NavItem
  active: boolean
  labelMode?: NavLabelMode
  rail?: boolean
  onNavigate?: () => void
}) {
  const Icon = NAV_ICONS[item.icon]
  const labelIsHiddenAtSomeSize = labelMode === "never"

  const link = (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={rail ? item.label : undefined}
      onClick={onNavigate}
      className={cn(
        "group relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-[background-color,color,box-shadow] duration-150",
        labelMode === "never" && "justify-center px-0",
        labelMode === "responsive" && "justify-center px-0 lg:justify-start lg:px-3",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-xs ring-1 ring-primary/10"
          : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "size-[18px] shrink-0 transition-colors",
          active
            ? "text-primary"
            : "text-muted-foreground/85 group-hover:text-foreground",
        )}
      />
      <span
        className={cn(
          "truncate",
          labelMode === "always" && "block",
          labelMode === "never" && "hidden",
          labelMode === "responsive" && "hidden lg:block",
        )}
      >
        {item.label}
      </span>
      {labelIsHiddenAtSomeSize ? null : (
        <span
          aria-hidden="true"
          className={cn(
            "ml-auto size-1.5 rounded-full bg-primary",
            labelMode === "responsive" && "hidden lg:block",
            !active && "opacity-0",
          )}
        />
      )}
    </Link>
  )

  if (!rail) {
    return link
  }

  return (
    <Tooltip>
      <TooltipTrigger render={link} />
      <TooltipContent side="right" sideOffset={10} className="lg:hidden">
        {item.label}
      </TooltipContent>
    </Tooltip>
  )
}

export function AppNavigation({
  labelMode = "always",
  rail = false,
  onNavigate,
}: {
  labelMode?: NavLabelMode
  rail?: boolean
  onNavigate?: () => void
}) {
  const pathname = usePathname()

  return (
    <nav aria-label="Primary" className="flex flex-col gap-1">
      <p
        className={cn(
          "px-3 pb-2 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground/80 uppercase",
          labelMode === "always" && "block",
          labelMode === "never" && "hidden",
          labelMode === "responsive" && "hidden lg:block",
        )}
      >
        Workspace
      </p>
      {PRIMARY_NAV_ITEMS.map((item) => (
        <NavigationLink
          key={item.href}
          item={item}
          active={isNavItemActive(pathname, item.href)}
          labelMode={labelMode}
          rail={rail}
          onNavigate={onNavigate}
        />
      ))}
    </nav>
  )
}

export function SettingsNavigationLink({
  labelMode = "always",
  rail = false,
  onNavigate,
}: {
  labelMode?: NavLabelMode
  rail?: boolean
  onNavigate?: () => void
}) {
  const pathname = usePathname()

  return (
    <NavigationLink
      item={SETTINGS_NAV_ITEM}
      active={isNavItemActive(pathname, SETTINGS_NAV_ITEM.href)}
      labelMode={labelMode}
      rail={rail}
      onNavigate={onNavigate}
    />
  )
}
