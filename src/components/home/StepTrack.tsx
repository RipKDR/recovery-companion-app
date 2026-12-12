import { ChevronRight } from 'lucide-react'
import { Link } from 'wouter'
import { cn } from '@/lib/utils'
import { HomeSection } from './HomeSection'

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
    <HomeSection id="steps-heading" label="Step work" meta={`${stepsDone} of ${done.length} done`} testId="home-step-track">
      <Link
        href="/steps"
        className="group -mx-3 block rounded-2xl px-3 py-3 transition-colors duration-150 hover:bg-foreground/[0.04] active:bg-foreground/[0.07] focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
        data-testid="home-step-link"
      >
        <span className="flex items-end justify-between gap-4">
          <span className="min-w-0">
            <span className="block text-[2rem] font-bold leading-none tracking-[-0.03em] text-foreground tabular-nums">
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
        <span aria-hidden="true" className="mt-4 flex gap-1">
          {done.map((isDone, index) => {
            const step = index + 1
            return (
              <span
                key={step}
                className={cn(
                  'h-1.5 flex-1 rounded-full transition-colors duration-300',
                  isDone ? 'bg-foreground' : step === currentStep && !allDone ? 'bg-foreground/45' : 'bg-foreground/[0.12]',
                )}
              />
            )
          })}
        </span>
        <span className="sr-only">
          {stepsDone} of {done.length} steps done.
        </span>
      </Link>
    </HomeSection>
  )
}
