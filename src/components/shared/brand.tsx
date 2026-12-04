import { cn } from "@/lib/utils"

export function LogoMark({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-[11px] bg-primary text-primary-foreground shadow-sm ring-1 ring-primary/20",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_24%_12%,rgba(255,255,255,0.32),transparent_58%)]"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="none"
        className="relative size-[1.15rem]"
      >
        <path
          d="M3.8 14.8 7.9 10.2l3.1 2.1 5.2-6.6"
          stroke="currentColor"
          strokeWidth="2.15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="3.8" cy="14.8" r="1.35" fill="currentColor" />
        <circle cx="16.2" cy="5.7" r="1.35" fill="currentColor" />
      </svg>
    </span>
  )
}

export function Brand({
  className,
  markClassName,
  showTagline = false,
}: {
  className?: string
  markClassName?: string
  showTagline?: boolean
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className={markClassName} />
      <span className="flex flex-col">
        <span className="text-[1.05rem] leading-none font-semibold tracking-[-0.02em]">
          Trackora
        </span>
        {showTagline ? (
          <span className="mt-1 text-[11px] leading-none text-muted-foreground">
            Your career, in control.
          </span>
        ) : null}
      </span>
    </span>
  )
}
