import { Link } from 'wouter'

const LABEL = 'text-[0.8125rem] font-semibold text-muted-foreground'

/** An address the app has no page for: an old link, or a typo. Says so plainly and points home. */
export function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8" data-testid="not-found">
      <p className={LABEL}>Not found</p>
      <h1 className="mt-3 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">This page isn't here</h1>
      <p className="mt-2 text-base text-muted-foreground">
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
