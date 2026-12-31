import { useEffect, useState } from 'react'

/**
 * Shown while the member's data loads from this phone, usually for a moment. Nothing to press: every route shows
 * this until loading finishes. If it takes a while, it says what is happening.
 */
export default function Landing() {
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 1500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <main
      className="flex min-h-[calc(100dvh-3.5rem-env(safe-area-inset-top))] flex-col items-center justify-center bg-background px-6 text-center"
      aria-busy="true"
      data-testid="landing"
    >
      <p className="text-balance font-serif text-[min(2.25rem,10vw)] font-medium leading-tight tracking-tight text-foreground">Recovery Companion</p>
      <div className="mt-4 h-1 w-20 overflow-hidden rounded-full bg-foreground/10" aria-hidden="true">
        <div className="h-full w-full rounded-full bg-primary/70 motion-safe:animate-pulse" />
      </div>
      <p className="mt-4 min-h-5 text-sm text-muted-foreground" role="status">
        {slow ? 'Opening what is saved on this phone.' : ''}
      </p>
    </main>
  )
}
