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
    // One element to the card around it, so its divider is straight like its neighbours'. "rows" puts the mark above the
    // words at very large text; the card already has the padding.
    <div className="rows p-0">
      <RowButton
        onClick={() => setOpen(true)}
        leading={
          <span className="flex w-[min(3rem,15vw)] items-center" aria-hidden="true">
            <span className="mx-1.5 size-[min(1.75rem,8vw)] rounded-full bg-primary ring-4 ring-primary/25" />
          </span>
        }
        title="Colour and background"
        detail={NOW[ink ?? 'keytag'] ?? NOW.keytag}
        testId="button-colour"
      />
      {open !== null && (
        <Suspense fallback={null}>
          <ColourSheet open={open} onOpenChange={setOpen} />
        </Suspense>
      )}
    </div>
  )
}
