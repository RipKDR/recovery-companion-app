import { Skeleton } from '@/components/ui/skeleton'

/** The writer's shape while a step loads: title, the question track, a question and the writing space. */
export function StepDetailSkeleton() {
  return (
    <div className="mx-auto max-w-2xl px-6 pt-3" aria-busy="true" aria-label="Loading step">
      <div className="flex h-14 items-center justify-between">
        <Skeleton className="h-11 w-11 rounded-full" />
        <Skeleton className="h-11 w-11 rounded-full" />
      </div>
      <Skeleton className="mt-3 h-9 w-2/3" />
      <Skeleton className="mt-3 h-5 w-full" />
      <Skeleton className="mt-2 h-5 w-4/5" />
      <Skeleton className="mt-9 h-2 w-full rounded-full" />
      <Skeleton className="mt-10 h-3 w-24" />
      <Skeleton className="mt-3 h-7 w-full" />
      <Skeleton className="mt-2 h-7 w-3/4" />
      <div className="mt-6 border-t border-border pt-4">
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  )
}
