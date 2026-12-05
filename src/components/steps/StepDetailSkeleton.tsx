import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function StepDetailSkeleton() {
  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40 mb-3" />
          <Skeleton className="h-7 w-full" />
        </CardHeader>
      </Card>
      <div className="space-y-6">
        <Skeleton className="h-3 w-full" />
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-32 mb-3" />
            <Skeleton className="h-7 w-3/4 mb-3" />
            <Skeleton className="h-5 w-full" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-40 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
