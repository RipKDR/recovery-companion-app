import { useState } from 'react'
import { CircleCheck, CircleX, Lightbulb } from 'lucide-react'
import { useLocation } from 'wouter'
import SafetyPlanViewer from '@/components/safety-plan/SafetyPlanViewer'
import SafetyPlanBuilder from '@/components/safety-plan/SafetyPlanBuilder'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { getRiskSignalExplanation } from '@/lib/risk-signals'
import { useRecoveryStore } from '@/store'
import type { InterventionActionType, RiskSignal } from '@/store/types'
import { MeetingRow } from './MeetingRow'
import { getMeetingsStartingSoon } from './meetings'
import { riskActionLabel } from './RiskSignalCard'

function actionLabel(action: InterventionActionType) {
  return action === 'send-message' ? 'Send Message' : riskActionLabel(action)
}

function actionDescription(action: InterventionActionType) {
  switch (action) {
    case 'show-safety-plan':
      return 'Review your personalized safety plan'
    case 'suggest-meeting':
      return 'Find a nearby meeting to attend'
    case 'open-scene':
      return 'Access your recovery scene playbook'
    case 'suggest-tool':
      return 'Use a recovery tool like breathing exercises'
    case 'send-message':
      return 'Reach out to your support network'
    default:
      return ''
  }
}

interface RiskSuggestionsSheetProps {
  signals: RiskSignal[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Side sheet opened automatically when a high-severity (70+) risk signal is detected. */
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
      case 'open-scene':
        goTo('/scenes')
        break
      case 'suggest-tool':
        goTo('/emergency')
        break
    }
  }

  const giveFeedback = (signalId: string, helpful: boolean) => {
    recordInterventionFeedback(signalId, helpful)
    dismissRiskSignal(signalId)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5" />
            Recovery Suggestions
          </SheetTitle>
          <SheetDescription>Based on patterns I've noticed, here are some suggestions that might help.</SheetDescription>
        </SheetHeader>
        <div className="mt-6 space-y-4">
          {sortedSignals.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <p className="text-center text-muted-foreground">No active risk signals detected. You're doing great!</p>
              </CardContent>
            </Card>
          ) : (
            sortedSignals.map((signal) => (
              <Card key={signal.id} className="border-l-4 border-l-orange-500">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">I noticed something</CardTitle>
                  <CardDescription>{getRiskSignalExplanation(signal.type, signal.inputs)}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {signal.suggestedActions.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Suggested actions:</p>
                      <div className="space-y-2">
                        {signal.suggestedActions.map((action) => (
                          <div key={action}>
                            <Button
                              variant="outline"
                              className="w-full justify-start min-h-[44px]"
                              onClick={() => act(signal.id, action)}
                            >
                              <span className="flex-1 text-left">
                                <div className="font-medium">{actionLabel(action)}</div>
                                <div className="text-xs text-muted-foreground">{actionDescription(action)}</div>
                              </span>
                            </Button>
                            {action === 'suggest-meeting' && meetingsSoon.length > 0 && (
                              <div className="mt-2 space-y-2 pl-4 border-l-2">
                                <p className="text-xs font-medium text-muted-foreground">Meetings starting soon:</p>
                                {meetingsSoon.map((meeting) => (
                                  <MeetingRow key={meeting.id} meeting={meeting} compact onClick={() => goTo('/meetings?tab=finder')} />
                                ))}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="w-full text-xs"
                                  onClick={() => goTo('/meetings?tab=finder')}
                                >
                                  Find more meetings →
                                </Button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex gap-2 pt-2 border-t">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => giveFeedback(signal.id, true)}
                      className="flex-1 min-h-[44px]"
                    >
                      <CircleCheck className="h-4 w-4 mr-2" />
                      This helped
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => giveFeedback(signal.id, false)}
                      className="flex-1 min-h-[44px]"
                    >
                      <CircleX className="h-4 w-4 mr-2" />
                      Didn't help
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
        <div className="mt-6 pt-4 border-t">
          <Button variant="ghost" className="w-full" onClick={() => onOpenChange(false)}>
            Close
          </Button>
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
