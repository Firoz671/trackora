"use client"

import { ChevronDownIcon } from "lucide-react"
import type { CSSProperties } from "react"
import { toast } from "sonner"

import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { STATUS_META, STATUS_OPTIONS } from "@/lib/constants"
import { useTrackora } from "@/store/trackora-store"
import type { Application, ApplicationStatus } from "@/types/domain"

export function ApplicationStatusMenu({
  application,
  className,
}: {
  application: Application
  className?: string
}) {
  const changeApplicationStatus = useTrackora(
    (state) => state.changeApplicationStatus,
  )

  const handleChange = (value: string) => {
    const status = value as ApplicationStatus
    if (status === application.status) return

    changeApplicationStatus(application.id, status)
    toast.success(`Moved to ${STATUS_META[status].label}`, {
      description: `${application.company} · ${application.role}`,
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className={className}
            aria-label={`Change status for ${application.company} ${application.role}, currently ${STATUS_META[application.status].label}`}
          >
            <StatusBadge status={application.status} />
            <ChevronDownIcon aria-hidden="true" className="size-3.5" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Move to status</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={application.status}
            onValueChange={handleChange}
          >
            {STATUS_OPTIONS.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full bg-[var(--status-accent)]"
                  style={
                    {
                      "--status-accent": `var(${option.accentVar})`,
                    } as CSSProperties
                  }
                />
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
