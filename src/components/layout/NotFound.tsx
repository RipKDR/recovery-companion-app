import { Link } from 'wouter'
import { PAGE_TITLE } from '@/components/ui/page-title'

/** An address the app has no page for: an old link, or a typo. Says so plainly and points home. */
export function NotFound() {
  return (
    <main className="mx-auto max-w-md px-[min(1.5rem,6vw)] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-[max(2rem,15dvh)]" data-testid="not-found">
      <h1 className={PAGE_TITLE}>This page isn't here</h1>
      <p className="mt-4 text-pretty text-base leading-relaxed text-muted-foreground">
        The link may be old, or the page may have moved. Nothing you have saved is affected.
      </p>
      <Link
        href="/"
        className="mt-8 flex min-h-12 w-full items-center justify-center rounded-full bg-foreground px-6 text-base font-semibold text-background transition-transform duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        data-testid="link-not-found-home"
      >
        Go to Home
      </Link>
    </main>
  )
}
