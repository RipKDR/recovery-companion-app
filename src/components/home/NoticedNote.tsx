import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { getRiskSignalExplanation } from '@/lib/risk-signals'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import type { InterventionActionType, RiskSignal } from '@/store/types'
import { offeredActions, riskActionLabel } from './risk-actions'

interface NoticedNoteProps {
  signal: RiskSignal
  onDismiss: () => void
  onAction: (action: InterventionActionType) => void
  /** On a shared phone: say only that something was noticed until the member asks to see it. */
  discreet?: boolean
}

/**
 * A pattern from the member's own check-ins, said plainly in the flow of Home: what was noticed, what might help,
 * and whether it did. A rule down the side instead of an alarm box; red only when it is serious, and said in words.
 * In discreet mode it stays closed and neutral until the member taps Show.
 */
export function NoticedNote({ signal, onDismiss, onAction, discreet = false }: NoticedNoteProps) {
  const [revealed, setRevealed] = useState(false)
  const hidden = discreet && !revealed
  const headingRef = useRef<HTMLHeadingElement>(null)

  // Show disappears once pressed, so focus moves to what it opened rather than falling back to the page.
  useEffect(() => {
    if (revealed) headingRef.current?.focus()
  }, [revealed])
  const recordInterventionFeedback = useRecoveryStore((state) => state.recordInterventionFeedback)
  const actOnRiskSignal = useRecoveryStore((state) => state.actOnRiskSignal)
  const serious = signal.severity >= 70 && !hidden
  const headingId = `noticed-${signal.id}`

  const act = (action: InterventionActionType) => {
    actOnRiskSignal(signal.id, action)
    onAction(action)
  }

  const answer = (helpful: boolean) => {
    recordInterventionFeedback(signal.id, helpful)
    onDismiss()
  }

  return (
    <article
      aria-labelledby={headingId}
      className={cn('relative border-l-2 py-1 pl-4 pr-10', serious ? 'border-destructive' : 'border-foreground/25')}
      data-testid="noticed-note"
    >
      <p
        className={cn(
          'font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em]',
          serious ? 'text-destructive' : 'text-muted-foreground',
        )}
      >
        {serious ? 'Noticed, and it matters' : 'Noticed'}
      </p>
      <h3 id={headingId} ref={headingRef} tabIndex={-1} className="mt-1.5 text-base font-semibold leading-snug text-foreground focus:outline-none">
        {hidden ? 'Something from your check-ins' : getRiskSignalExplanation(signal.type, signal.inputs)}
      </h3>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="absolute right-[-0.75rem] top-[-0.5rem] flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
      {hidden && (
        <button
          type="button"
          onClick={() => setRevealed(true)}
          className="mt-2 min-h-11 rounded-full bg-foreground/[0.07] px-4 text-sm font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-foreground/[0.11] active:scale-[0.97]"
          data-testid="button-noticed-show"
        >
          Show
        </button>
      )}
      {!hidden && offeredActions(signal.suggestedActions).length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {offeredActions(signal.suggestedActions).map((action, index) => (
            <button
              key={action}
              type="button"
              onClick={() => act(action)}
              className={cn(
                'min-h-11 rounded-full px-4 text-sm font-semibold transition-[background-color,transform] duration-150 active:scale-[0.97]',
                index === 0
                  ? 'bg-foreground text-background hover:bg-foreground/90'
                  : 'bg-foreground/[0.07] text-foreground hover:bg-foreground/[0.11]',
              )}
            >
              {riskActionLabel(action)}
            </button>
          ))}
        </div>
      )}
      {!hidden && (
      <div className="mt-2 flex items-center gap-1 text-sm text-muted-foreground">
        <span>Was this useful?</span>
        <button
          type="button"
          onClick={() => answer(true)}
          className="min-h-11 rounded-full px-2.5 font-semibold text-foreground underline decoration-foreground/25 underline-offset-4 hover:decoration-foreground"
        >
          Yes
        </button>
        <button
          type="button"
          onClick={() => answer(false)}
          className="min-h-11 rounded-full px-2.5 font-semibold text-foreground underline decoration-foreground/25 underline-offset-4 hover:decoration-foreground"
        >
          Not really
        </button>
      </div>
      )}
    </article>
  )
}
