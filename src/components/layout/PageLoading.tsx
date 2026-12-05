import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

/** Suspense fallback while a lazy page chunk loads. */
export function PageLoading() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-8 space-y-6">
      <Card className="p-6">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-4 w-full mb-2" />
        <Skeleton className="h-4 w-3/4" />
      </Card>
    </div>
  )
}
