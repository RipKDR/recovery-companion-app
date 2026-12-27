import { ArrowRight } from 'lucide-react'
import { StepTicks } from './StepTicks'
import type { StepSummary } from './types'

interface StepHeroProps {
  steps: StepSummary[]
  /** The first step with questions still open. */
  currentStep: number
  onContinue: (stepNumber: number) => void
}

/**
 * Where the member is in their step work, as large as the clean-days number on Home: the step, its words, how far
 * into it, and one way to carry on.
 */
export function StepHero({ steps, currentStep, onContinue }: StepHeroProps) {
  const done = steps.map((step) => step.completed)
  const allDone = done.length > 0 && done.every(Boolean)
  const step = steps.find((item) => item.number === currentStep)
  const started = (step?.answered ?? 0) > 0

  const detail = allDone
    ? 'All twelve through with a sponsor. Go back to any of them, any time.'
    : step && step.total > 0
      ? started
        ? `${step.answered} of ${step.total} answered`
        : `${step.total} questions, at your own pace`
      : 'Pick up where you left off'

  return (
    <section aria-labelledby="current-step-heading" className="pb-8" data-testid="current-step">
      {/* Wraps and shrinks with the screen, so large text never pushes the words off a small phone. */}
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <span
          aria-hidden="true"
          className="font-serif text-[min(7.5rem,26vw)] font-medium leading-[0.78] tracking-[-0.04em] text-foreground tabular-nums [font-optical-sizing:auto]"
        >
          {allDone ? '12' : currentStep}
        </span>
        <div className="min-w-0 flex-1 basis-[7rem] pb-1 [overflow-wrap:anywhere]">
          <p className="text-[0.8125rem] font-semibold text-muted-foreground">
            {allDone ? 'Every step' : `Step ${currentStep}, where you are`}
          </p>
          <h2 id="current-step-heading" className="mt-1.5 text-lg font-semibold leading-snug text-foreground">
            <span className="sr-only">{allDone ? 'All twelve steps.' : `Step ${currentStep}:`} </span>
            {allDone ? 'All twelve through' : step?.title}
          </h2>
        </div>
      </div>

      <p className="mt-5 text-sm text-muted-foreground">{detail}</p>
      <StepTicks done={done} current={currentStep} className="mt-3" />

      {!allDone && (
        <button
          type="button"
          onClick={() => onContinue(currentStep)}
          className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 text-[0.9375rem] font-semibold text-background transition-[background-color,transform] duration-150 hover:bg-foreground/90 active:scale-[0.98] disabled:opacity-50"
          data-testid="continue-step"
        >
          {started ? `Continue step ${currentStep}` : `Start step ${currentStep}`}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </section>
  )
}