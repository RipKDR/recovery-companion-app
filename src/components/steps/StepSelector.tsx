import { Lure } from '@/components/garden/Lure'
import { Check } from 'lucide-react'
import { RowButton, Section } from '@/components/ui/section'
import { cn } from '@/lib/utils'
import { formatSignoffDate } from './signoff'
import type { StepSummary } from './types'

interface StepSelectorProps {
  steps: StepSummary[]
  onSelect: (stepNumber: number) => void
  /** The first step with questions still open. */
  currentStep: number
}

function StepMark({ step, current }: { step: StepSummary; current: boolean }) {
  return (
    <span className="flex w-12 items-center">
      <span
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-full font-mono text-sm font-semibold tabular-nums',
          step.completed
            ? 'bg-foreground text-background'
            : current
              ? 'border-2 border-foreground text-foreground'
              : 'bg-foreground/[0.06] text-muted-foreground',
        )}
      >
        {step.completed ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> : step.number}
        <span className="sr-only">Step {step.number}</span>
      </span>
    </span>
  )
}

function stepDetail(step: StepSummary, current: boolean): string {
  if (step.completed && step.signoff) return `Through with ${step.signoff.name.trim()}, ${formatSignoffDate(step.signoff.dateISO)}`
  if (step.answered > 0) return `${current ? "You're here, " : ''}${step.answered} of ${step.total} answered`
  if (current) return step.total > 0 ? `Start here, ${step.total} questions` : 'Start here'
  return step.total > 0 ? `${step.total} questions` : 'Not started'
}

/**
 * All twelve steps as rows. Every step opens, in any order: members work them in order with a sponsor, and the app
 * marks where they are rather than locking what comes after.
 */
export function StepSelector({ steps, onSelect, currentStep }: StepSelectorProps) {
  const through = steps.filter((step) => step.completed).length
  return (
    <Section
      id="all-steps-heading"
      label="All twelve"
      meta={through > 0 ? `${through} through with a sponsor` : undefined}
      testId="step-selector"
    >
      <Lure by="steps" className="my-3" />
      <div className="plate rows">
      {steps.map((step) => {
        const current = step.number === currentStep && !step.completed
        const partial = !step.completed && step.answered > 0 && step.total > 0
        return (
          <RowButton
            key={step.number}
            onClick={() => onSelect(step.number)}
            aria-current={current ? 'step' : undefined}
            leading={<StepMark step={step} current={current} />}
            title={step.title}
            detail={
              <>
                {stepDetail(step, current)}
                {partial && (
                  <span aria-hidden="true" className="mt-2 block h-0.5 w-full overflow-hidden rounded-full bg-foreground/[0.1]">
                    <span className="block h-full rounded-full bg-foreground/60" style={{ width: `${step.progress}%` }} />
                  </span>
                )}
              </>
            }
            testId={`step-card-${step.number}`}
          />
        )
      })}
      </div>
    </Section>
  )
}