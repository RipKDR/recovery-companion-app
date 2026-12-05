import { Sparkles, TrendingUp } from 'lucide-react'
import { useLocation } from 'wouter'
import { useRecoveryStore } from '@/store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useTodayPulse } from './use-today-pulse'

/** "Recommended for Right Now": up to 3 coping tools ranked for today's mood and craving. */
export function RecommendedTools() {
  const getRecommendedTools = useRecoveryStore((s) => s.getRecommendedTools)
  const recordToolUsage = useRecoveryStore((s) => s.recordToolUsage)
  // Subscribed so recommendations refresh as tool usage and outcomes are recorded.
  useRecoveryStore((s) => s.copingToolEffectiveness)
  const [, navigate] = useLocation()
  const pulse = useTodayPulse()
  const recommendations = getRecommendedTools(pulse)

  if (recommendations.length === 0) return null

  const pickTool = (toolName: string) => {
    recordToolUsage(toolName, { ...pulse })
    navigate('/emergency')
  }

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          Recommended for Right Now
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {recommendations.slice(0, 3).map((recommendation) => (
          <div key={recommendation.toolName} className="space-y-2">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="flex-1 justify-start capitalize"
                onClick={() => pickTool(recommendation.toolName)}
              >
                {recommendation.toolName.replace(/-/g, ' ')}
              </Button>
              {recommendation.confidence === 'high' && (
                <Badge variant="default" className="shrink-0">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  High
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground pl-1">{recommendation.reason}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
