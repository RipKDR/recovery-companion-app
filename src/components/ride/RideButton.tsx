import { motionAllowed } from './motion'
import { lazy, Suspense, useState } from 'react'
import { Orbit } from 'lucide-react'

const Ride = lazy(() => import('./Ride'))

export function RideButton({ tab = false }: { tab?: boolean }) {
  const [permission, setPermission] = useState<Promise<boolean>>()
  return (
    <>
      <button type="button" aria-label="Ride it out" aria-haspopup="dialog" data-testid={tab ? 'nav-ride' : 'home-ride'}
        className={tab
          ? 'flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-2.5 text-[clamp(12px,min(0.75rem,3.7vw),16px)] font-medium text-muted-foreground hover:text-foreground [@media(max-height:500px)]:py-1'
          : 'flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 font-semibold'}
        onClick={() => setPermission(motionAllowed())}>
        <Orbit className="h-5 w-5" aria-hidden="true" />{tab ? 'Ride' : 'Ride it out'}
      </button>
      {permission && <Suspense fallback={null}><Ride permission={permission} close={() => setPermission(undefined)} /></Suspense>}
    </>
  )
}
