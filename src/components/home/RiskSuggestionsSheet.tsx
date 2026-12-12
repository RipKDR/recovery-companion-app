import { useState, type ReactNode } from 'react'
import { MapPin, MessageCircle, Shield, Sparkles, Wind } from 'lucide-react'
import { useLocation } from 'wouter'
import SafetyPlanViewer from '@/components/safety-plan/SafetyPlanViewer'
import SafetyPlanBuilder from '@/components/safety-plan/SafetyPlanBuilder'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { RowButton, RowGlyph } from '@/components/ui/section'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { formatDistance } from '@/lib/location'
import { getRiskSignalExplanation } from '@/lib/risk-signals'
import { useRecoveryStore } from '@/store'
import type { InterventionActionType, RiskSignal } from '@/store/types'
import { formatMeetingTime, getMeetingsStartingSoon, minutesUntilStart } from './meetings'
import { riskActionLabel } from './risk-actions'

const LABEL = 'font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground'
const ICON = 'h-[1.125rem] w-[1.125rem]'

function actionLabel(action: InterventionActionType) {
  return action === 'send-message' ? 'Message someone' : riskActionLabel(action)
}

function actionDetail(action: InterventionActionType) {
  switch (action) {
    case 'show-safety-plan':
      return 'The plan you made for a moment like this'
    case 'suggest-meeting':
      return 'Being in the room helps'
    case 'open-scene':
      return 'The steps you set up for this situation'
    case 'suggest-tool':
      return 'Breathing, a five-minute wait, grounding'
    case 'send-message':
      return 'Your sponsor or someone from the fellowship'
    default:
      return undefined
  }
}

function actionIcon(action: InterventionActionType): ReactNode {
  switch (action) {
    case 'show-safety-plan':
      return <Shield className={ICON} aria-hidden="true" />
    case 'suggest-meeting':
      return <MapPin className={ICON} aria-hidden="true" />
    case 'open-scene':
      return <Sparkles className={ICON} aria-hidden="true" />
    case 'send-message':
      return <MessageCircle className={ICON} aria-hidden="true" />
    default:
      return <Wind className={ICON} aria-hidden="true" />
  }
}

interface RiskSuggestionsSheetProps {
  signals: RiskSignal[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Opens on its own when a high-severity (70+) risk signal is detected. It says what was noticed in plain words, offers
 * a few things to do, and asks afterwards whether it helped; answering clears the signal.
 */
export function RiskSuggestionsSheet({ signals, open, onOpenChange }: RiskSuggestionsSheetProps) {
  const [, navigate] = useLocation()
  const [isSafetyPlanOpen, setIsSafetyPlanOpen] = useState(false)
  const [isSafetyPlanBuilderOpen, setIsSafetyPlanBuilderOpen] = useState(false)
  const actOnRiskSignal = useRecoveryStore((state) => state.actOnRiskSignal)
  const activateSafetyPlan = useRecoveryStore((state) => state.activateSafetyPlan)
  const getSafetyPlan = useRecoveryStore((state) => state.getSafetyPlan)
  const recordInterventionFeedback = useRecoveryStore((state) => state.recordInterventionFeedback)
  const dismissRiskSignal = useRecoveryStore((state) => state.dismissRiskSignal)
  const meetingCache = useRecoveryStore((state) => state.meetingCache)
  const getFavoriteMeetings = useRecoveryStore((state) => state.getFavoriteMeetings)
  const meetingsSoon = getMeetingsStartingSoon(meetingCache, getFavoriteMeetings()).slice(0, 3)
  const sortedSignals = [...signals].sort((a, b) => b.severity - a.severity)

  const goTo = (path: string) => {
    navigate(path)
    onOpenChange(false)
  }

  const act = (signalId: string, action: InterventionActionType) => {
    actOnRiskSignal(signalId, action)
    switch (action) {
      case 'show-safety-plan':
        if (getSafetyPlan()) {
          activateSafetyPlan('jitai')
          setIsSafetyPlanOpen(true)
        } else {
          setIsSafetyPlanBuilderOpen(true)
        }
        onOpenChange(false)
        break
      case 'suggest-meeting':
        goTo('/meetings')
        break
      // Fix: these went to /scenes, which is not a route, so the member landed on "not found". Scenes are on Emergency.
      case 'open-scene':
        goTo('/emergency')
        break
      case 'suggest-tool':
        goTo('/emergency')
        break
      // Fix: this did nothing but log the tap.
      case 'send-message':
        goTo('/contacts')
        break
    }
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
          <SheetTitle className="mt-1 text-2xl font-bold tracking-[-0.02em] text-foreground">Worth a look</SheetTitle>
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

                  {signal.suggestedActions.length > 0 && (
                    <ul className="mt-2">
                      {signal.suggestedActions.map((action) => (
                        <li key={action}>
                          <RowButton
                            onClick={() => act(signal.id, action)}
                            testId={`risk-action-${action}`}
                            leading={<RowGlyph>{actionIcon(action)}</RowGlyph>}
                            title={actionLabel(action)}
                            detail={actionDetail(action)}
                          />
                          {action === 'suggest-meeting' && meetingsSoon.length > 0 && (
                            <div className="mb-2 ml-[3.875rem]">
                              <p className={LABEL}>Starting soon</p>
                              <ul className="mt-1">
                                {meetingsSoon.map((meeting) => {
                                  const minutes = minutesUntilStart(meeting)
                                  const distance = meeting.location && meeting.distanceKm ? ` · ${formatDistance(meeting.distanceKm)}` : ''
                                  return (
                                    <li key={meeting.id}>
                                      <RowButton
                                        onClick={() => goTo('/meetings?tab=finder')}
                                        title={meeting.name}
                                        detail={`${meeting.program} · ${formatMeetingTime(meeting)} · ${minutes === 0 ? 'starting now' : `in ${minutes} min`}${distance}`}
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
      <Dialog open={isSafetyPlanOpen} onOpenChange={setIsSafetyPlanOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0">
          <SafetyPlanViewer onClose={() => setIsSafetyPlanOpen(false)} />
        </DialogContent>
      </Dialog>
      <Dialog open={isSafetyPlanBuilderOpen} onOpenChange={setIsSafetyPlanBuilderOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0">
          <SafetyPlanBuilder
            onComplete={() => {
              setIsSafetyPlanBuilderOpen(false)
              setIsSafetyPlanOpen(true)
            }}
            onCancel={() => setIsSafetyPlanBuilderOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </Sheet>
  )
}
