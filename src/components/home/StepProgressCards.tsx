import { CircleCheck, TrendingUp } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { AnimatedNumber } from './AnimatedNumber'

interface StepProgressCardsProps {
  currentStep: number
  totalSteps: number
  stepsDone: number
}

export function StepProgressCards({ currentStep, totalSteps, stepsDone }: StepProgressCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Card className="bg-card-gradient border-card-border transition-smooth card-hover glow-card">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="h-8 w-8 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">CURRENT STEP</div>
          </div>
          <div className="text-4xl font-bold text-foreground mb-1">
            <AnimatedNumber value={currentStep} className="inline-block" />/
            <AnimatedNumber value={totalSteps} className="inline-block" />
          </div>
          <p className="text-xs text-muted-foreground">Tap from nav to pick up where you stopped.</p>
        </CardContent>
      </Card>
      <Card className="bg-card-gradient border-card-border transition-smooth card-hover glow-card">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="h-8 w-8 rounded-lg bg-[hsl(var(--status-completed))]/20 flex items-center justify-center shrink-0">
              <CircleCheck className="h-5 w-5 text-[hsl(var(--status-completed))]" />
            </div>
            <div className="text-xs font-semibold text-[hsl(var(--status-completed))] uppercase tracking-wide">
              STEPS DONE
            </div>
          </div>
          <div className="text-4xl font-bold text-foreground mb-1">
            <AnimatedNumber value={stepsDone} className="inline-block" />
          </div>
          <p className="text-xs text-muted-foreground">Marked complete with your sponsor.</p>
        </CardContent>
      </Card>
    </div>
  )
}
