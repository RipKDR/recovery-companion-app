import type { ReactNode } from 'react'
import { MapPin, MessageCircle } from 'lucide-react'
import { useLocation } from 'wouter'
import { RowButton, RowGlyph } from '@/components/ui/section'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { getRiskSignalExplanation } from '@/lib/risk-signals'
import { useRecoveryStore } from '@/store'
import type { InterventionActionType, RiskSignal } from '@/store/types'
import { useLocalClock } from '@/hooks/use-local-clock'
import { meetingWarnings } from '@/components/meetings/meeting-utils'
import { formatMeetingTime, getMeetingsStartingSoon, minutesUntilStart } from './meetings'
import { offeredActions, riskActionLabel } from './risk-actions'
import { formatDistance } from '@/components/meetings/places'

const LABEL = 'text-[0.8125rem] font-semibold text-muted-foreground'
const ICON = 'h-[1.125rem] w-[1.125rem]'

function actionDetail(action: InterventionActionType) {
  return action === 'suggest-meeting' ? 'Being in the room helps' : 'Your sponsor or someone from the fellowship'
}

function actionIcon(action: InterventionActionType): ReactNode {
  return action === 'suggest-meeting' ? (
    <MapPin className={ICON} aria-hidden="true" />
  ) : (
    <MessageCircle className={ICON} aria-hidden="true" />
  )
}

interface RiskSuggestionsSheetProps {
  signals: RiskSignal[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Opens on request from a high-severity (70+) note, never over Talk or a check-in. It says what was noticed in plain words, offers
 * a few things to do, and asks afterwards whether it helped; answering clears the signal.
 */
export function RiskSuggestionsSheet({ signals, open, onOpenChange }: RiskSuggestionsSheetProps) {
  const [, navigate] = useLocation()
  const actOnRiskSignal = useRecoveryStore((state) => state.actOnRiskSignal)
  const recordInterventionFeedback = useRecoveryStore((state) => state.recordInterventionFeedback)
  const dismissRiskSignal = useRecoveryStore((state) => state.dismissRiskSignal)
  const meetingCache = useRecoveryStore((state) => state.meetingCache)
  const getFavoriteMeetings = useRecoveryStore((state) => state.getFavoriteMeetings)
  const now = useLocalClock()
  const meetingsSoon = getMeetingsStartingSoon(meetingCache, getFavoriteMeetings(), now).slice(0, 3)
  const sortedSignals = [...signals].sort((a, b) => b.severity - a.severity)

  const goTo = (path: string) => {
    navigate(path)
    onOpenChange(false)
  }

  const act = (signalId: string, action: InterventionActionType) => {
    actOnRiskSignal(signalId, action)
    goTo(action === 'suggest-meeting' ? '/meetings' : '/contacts')
  }

  const giveFeedback = (signalId: string, helpful: boolean) => {
    recordInterventionFeedback(signalId, helpful)
    dismissRiskSignal(signalId)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="flex max-h-[90dvh] flex-col rounded-t-[1.75rem] border-border/80 bg-background px-0 pb-0 pt-0"
        data-testid="risk-sheet"
      >
        <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-6">
          <p className={LABEL}>Noticed</p>
          <SheetTitle className="mt-1 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">Worth a look</SheetTitle>
          <SheetDescription className="mt-1 text-base text-muted-foreground">
            Something in your recent check-ins stood out. A few things that tend to help:
          </SheetDescription>

          {sortedSignals.length === 0 ? (
            <p className="mt-6 text-[0.9375rem] text-muted-foreground" role="status">
              Nothing stands out right now.
            </p>
          ) : (
            <div className="mt-6 space-y-7">
              {sortedSignals.map((signal) => (
                <section key={signal.id} className="border-t border-border/80 pt-4" aria-label="Something noticed">
                  <p className="text-[0.9375rem] leading-relaxed text-foreground">
                    {getRiskSignalExplanation(signal.type, signal.inputs)}
                  </p>

                  {offeredActions(signal.suggestedActions).length > 0 && (
                    <ul className="mt-2">
                      {offeredActions(signal.suggestedActions).map((action) => (
                        <li key={action}>
                          <RowButton
                            onClick={() => act(signal.id, action)}
                            testId={`risk-action-${action}`}
                            leading={<RowGlyph>{actionIcon(action)}</RowGlyph>}
                            title={riskActionLabel(action)}
                            detail={actionDetail(action)}
                          />
                          {action === 'suggest-meeting' && meetingsSoon.length > 0 && (
                            <div className="mb-2 ml-[3.875rem]">
                              <p className={LABEL}>Starting soon</p>
                              <ul className="mt-1">
                                {meetingsSoon.map((meeting) => {
                                  const minutes = minutesUntilStart(meeting, now)
                                  const distance = meeting.location && meeting.distanceKm ? ` · ${formatDistance(meeting.distanceKm)}` : ''
                                  return (
                                    <li key={meeting.id}>
                                      <RowButton
                                        onClick={() => goTo('/meetings?tab=finder')}
                                        title={meeting.name}
                                        detail={[meeting.program, formatMeetingTime(meeting, now), `${minutes === 0 ? 'starting now' : `in ${minutes} min`}${distance}`, ...meetingWarnings(meeting.record, now)].filter(Boolean).join(' · ')}
                                      />
                                    </li>
                                  )
                                })}
                              </ul>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-4 flex items-center gap-2">
                    <span className="mr-auto text-sm text-muted-foreground">Did this help?</span>
                    <button
                      type="button"
                      onClick={() => giveFeedback(signal.id, true)}
                      className="flex min-h-11 items-center rounded-full bg-foreground/[0.07] px-4 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => giveFeedback(signal.id, false)}
                      className="flex min-h-11 items-center rounded-full bg-foreground/[0.07] px-4 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Not really
                    </button>
                  </div>
                </section>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="mt-7 flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Close
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}