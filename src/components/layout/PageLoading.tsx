import { Skeleton } from '@/components/ui/skeleton'

/**
 * Suspense fallback while a lazy page chunk loads: match the heading and grouped rows of a loaded page.
 * It fades in late, so a quick load shows nothing at all.
 */
export function PageLoading() {
  return (
    <div
      className="mx-auto max-w-2xl px-6 pt-8 motion-safe:animate-in motion-safe:fade-in motion-safe:fill-mode-both motion-safe:delay-200 motion-safe:duration-300"
      role="status"
      data-testid="page-loading"
    >
      <span className="sr-only">Loading</span>
      {/* One status for the page; each skeleton would otherwise announce itself. */}
      <div aria-hidden="true">
        <Skeleton variant="text" className="h-9 w-1/2" />
        <div className="plate mt-6 divide-y divide-border px-4">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center gap-3.5 py-3">
              <Skeleton variant="circular" className="h-10 w-10 shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton variant="text" className="h-4 w-1/2" />
                <Skeleton variant="text" className="h-3 w-4/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
