import { ChevronRight } from 'lucide-react'
import { Link } from 'wouter'
import { StepTicks } from '@/components/steps/StepTicks'
import { Section } from '@/components/ui/section'

interface StepTrackProps {
  /** The first step with questions still open, 1 to 12. */
  currentStep: number
  /** One flag per step, true when every question in it has an answer. */
  done: readonly boolean[]
  /** Answers and questions in the current step. */
  answered: number
  questions: number
  /** True while step content is still loading, so the counts are not shown as zero. */
  loading: boolean
}

/**
 * Where the step work stands: the step in progress, how far into it, and all twelve as a track. Steps finished out of
 * order show as finished; nothing on the track goes backwards.
 */
export function StepTrack({ currentStep, done, answered, questions, loading }: StepTrackProps) {
  const stepsDone = done.filter(Boolean).length
  const allDone = done.length > 0 && stepsDone === done.length
  const detail = loading
    ? 'Loading your answers'
    : allDone
      ? 'All twelve written. Go back to any of them.'
      : questions === 0
        ? 'Pick up where you left off'
        : `${answered} of ${questions} answered`

  return (
    <Section id="steps-heading" label="Step work" meta={`${stepsDone} of ${done.length} done`} testId="home-step-track">
      <Link
        href="/steps"
        className="group -mx-3 block rounded-2xl px-3 py-3 transition-colors duration-150 hover:bg-foreground/[0.04] active:bg-foreground/[0.07] focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
        data-testid="home-step-link"
      >
        <span className="flex items-end justify-between gap-4">
          <span className="min-w-0">
            <span className="block font-serif text-[2.125rem] font-medium leading-none tracking-[-0.025em] text-foreground tabular-nums [font-optical-sizing:auto]">
              {allDone ? 'Twelve steps' : `Step ${currentStep}`}
            </span>
            <span className="mt-2 block text-sm text-muted-foreground">{detail}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-foreground">
            {allDone ? 'Revisit' : 'Continue'}
            <ChevronRight
              aria-hidden="true"
              className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </span>
        </span>
        <StepTicks done={done} current={currentStep} className="mt-4" />
        <span className="sr-only">
          {stepsDone} of {done.length} steps done.
        </span>
      </Link>
    </Section>
  )
}
