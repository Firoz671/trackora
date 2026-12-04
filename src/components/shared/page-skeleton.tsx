import { Skeleton } from "@/components/ui/skeleton"

export function PageSkeleton({
  cards = 3,
  blocks = 1,
}: {
  cards?: number
  blocks?: number
}) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading page">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-7 w-24 rounded-full" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: cards }, (_, index) => (
          <Skeleton key={index} className="h-[6.5rem] rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        {Array.from({ length: blocks }, (_, index) => (
          <Skeleton
            key={index}
            className="h-[22rem] rounded-xl lg:col-span-8"
          />
        ))}
        <Skeleton className="h-[22rem] rounded-xl lg:col-span-4" />
      </div>
    </div>
  )
}
