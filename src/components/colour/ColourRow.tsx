import { lazy, Suspense, useState } from 'react'
import { RowButton } from '@/components/ui/section'
import { useRecoveryStore } from '@/store'

const ColourSheet = lazy(() => import('./ColourSheet'))

const NOW = { keytag: 'Following your keytags', tag: 'Holding one keytag', custom: 'Your own colour', graphite: 'Graphite', jade: 'Jade', berry: 'Berry', ocean: 'Ocean' }

/** The way into the colour chooser from Settings. Absent in discreet mode, which is plain graphite. */
export function ColourRow() {
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const ink = useRecoveryStore((s) => s.settings.ink)
  // null until first opened, so the chooser loads only when wanted and can animate closed.
  const [open, setOpen] = useState<boolean | null>(null)
  if (discreet) return null
  return (
    <>
      <RowButton
        onClick={() => setOpen(true)}
        leading={
          <span className="flex w-12 items-center" aria-hidden="true">
            <span className="h-10 w-10 rounded-full bg-primary shadow-[inset_0_0_0_1px_hsl(var(--foreground)/0.2)]" />
          </span>
        }
        title="Colour"
        detail={NOW[ink ?? 'keytag'] ?? NOW.keytag}
        testId="button-colour"
      />
      {open !== null && (
        <Suspense fallback={null}>
          <ColourSheet open={open} onOpenChange={setOpen} />
        </Suspense>
      )}
    </>
  )
}
