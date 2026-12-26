import { Skeleton } from '@/components/ui/skeleton'

/** The writer's shape below its real header while a step loads. */
export function StepDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading step" className="pt-3">
      <Skeleton className="h-9 w-2/3" />
      <Skeleton className="mt-3 h-5 w-full" />
      <Skeleton className="mt-2 h-5 w-4/5" />
      <Skeleton className="mt-9 h-[44px] w-full rounded-full" />
      <Skeleton className="mt-6 h-7 w-full" />
      <Skeleton className="mt-2 h-7 w-3/4" />
      <div className="mt-6 border-t border-border pt-4">
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  )
}
