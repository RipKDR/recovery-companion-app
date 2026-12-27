import { lazy, Suspense, useEffect, useState } from 'react'
import { Mic, X } from 'lucide-react'
import { RowButton, RowGlyph } from '@/components/ui/section'
import { useRecoveryStore } from '@/store'

const AskVoiceSheet = lazy(() => import('@/components/voices/AskVoiceSheet'))

/** One quiet row on Home until a first voice arrives or the member puts it away. Never on a shared phone. */
export function VoiceInvite() {
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const off = useRecoveryStore((s) => s.settings.voiceInviteOff === true)
  const heardFrom = useRecoveryStore((s) => Object.keys(s.voiceNotes).length > 0)
  const updateSettings = useRecoveryStore((s) => s.updateSettings)
  // null until first asked for, so its code only loads when it is wanted. A new number starts the sheet afresh.
  const [sheet, setSheet] = useState<{ n: number; open: boolean } | null>(null)

  // It has done its job: taking that voice down later does not bring the invitation back.
  useEffect(() => {
    if (heardFrom && !off) updateSettings({ voiceInviteOff: true })
  }, [heardFrom, off, updateSettings])

  if (discreet) return null
  return (
    <>
      {!off && !heardFrom && (
        <div className="flex items-center rounded-2xl border border-border/80 bg-card pl-3" data-testid="home-voices">
          <RowButton
            onClick={() => setSheet((was) => ({ n: (was?.n ?? 0) + 1, open: true }))}
            testId="home-voices-ask"
            className="min-w-0 flex-1"
            leading={
              <RowGlyph>
                <Mic className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
              </RowGlyph>
            }
            title="Hear from your people"
            detail="Ask for a voice message"
            trailing={false}
          />
          <button
            type="button"
            onClick={() => updateSettings({ voiceInviteOff: true })}
            aria-label="Dismiss: hear from your people"
            className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            data-testid="home-voices-dismiss"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {/* Outside the row: the sheet stays up to say the voice was kept, after the row has gone. */}
      {sheet && (
        <Suspense fallback={null}>
          <AskVoiceSheet key={sheet.n} open={sheet.open} onOpenChange={(open) => setSheet((was) => was && { ...was, open })} />
        </Suspense>
      )}
    </>
  )
}
