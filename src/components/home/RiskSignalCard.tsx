import { CircleCheck, Info, TriangleAlert, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getRiskSignalExplanation } from '@/lib/risk-signals'
import { useRecoveryStore } from '@/store'
import type { InterventionActionType, RiskSignal } from '@/store/types'

function severityClasses(severity: number) {
  if (severity >= 70) return 'border-red-500 bg-red-50 dark:bg-red-950'
  if (severity >= 40) return 'border-orange-500 bg-orange-50 dark:bg-orange-950'
  return 'border-yellow-500 bg-yellow-50 dark:bg-yellow-950'
}

export function riskActionLabel(action: InterventionActionType): string {
  switch (action) {
    case 'show-safety-plan':
      return 'Open Safety Plan'
    case 'suggest-meeting':
      return 'Find Meeting'
    case 'open-scene':
      return 'Open Recovery Scene'
    case 'suggest-tool':
      return 'Use Tool'
    default:
      return action
  }
}

interface RiskSignalCardProps {
  signal: RiskSignal
  onDismiss?: () => void
  onAction?: (action: InterventionActionType) => void
}

/** JITAI card at the top of Home. Without onAction the action buttons only record that the user acted. */
export function RiskSignalCard({ signal, onDismiss, onAction }: RiskSignalCardProps) {
  const recordInterventionFeedback = useRecoveryStore((state) => state.recordInterventionFeedback)
  const actOnRiskSignal = useRecoveryStore((state) => state.actOnRiskSignal)
  const explanation = getRiskSignalExplanation(signal.type, signal.inputs)

  const act = (action: InterventionActionType) => {
    actOnRiskSignal(signal.id, action)
    onAction?.(action)
  }

  const giveFeedback = (helpful: boolean) => {
    recordInterventionFeedback(signal.id, helpful)
    onDismiss?.()
  }

  return (
    <Card className={`${severityClasses(signal.severity)} border-2`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-2">
            {signal.severity >= 70 ? (
              <TriangleAlert className="h-5 w-5 text-red-600 dark:text-red-400" />
            ) : (
              <Info className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            )}
            <div className="flex-1">
              <CardTitle className="text-base">Risk Pattern Detected</CardTitle>
              <CardDescription className="mt-1">{explanation}</CardDescription>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onDismiss?.()} aria-label="Dismiss risk signal">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {signal.suggestedActions.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Suggested actions:</p>
            <div className="flex flex-wrap gap-2">
              {signal.suggestedActions.map((action) => (
                <Button key={action} variant="outline" size="sm" onClick={() => act(action)} className="min-h-[44px]">
                  {riskActionLabel(action)}
                </Button>
              ))}
            </div>
          </div>
        )}
        <div className="flex gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={() => giveFeedback(true)} className="flex-1 min-h-[44px]">
            <CircleCheck className="h-4 w-4 mr-2" />
            This helped
          </Button>
          <Button variant="ghost" size="sm" onClick={() => giveFeedback(false)} className="flex-1 min-h-[44px]">
            Didn't help
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
