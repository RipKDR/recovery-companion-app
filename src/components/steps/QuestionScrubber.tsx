import { cn } from '@/lib/utils'
import type { StepQuestion } from './types'

interface QuestionScrubberProps {
  questions: readonly StepQuestion[]
  /** One flag per question in the step, true when it has an answer. */
  answered: readonly boolean[]
  /** The question on screen, 0-based. */
  index: number
  onCommit: (index: number) => void
  className?: string
}

/** The current section, not dozens of hairlines. At most five nearby questions, each large enough for a thumb. */
export function QuestionScrubber({ questions, answered, index, onCommit, className }: QuestionScrubberProps) {
  const total = questions.length
  if (total === 0) return null
  const current = Math.min(Math.max(index, 0), total - 1)
  const section = questions[current].section
  let groupStart = current
  let groupEnd = current + 1
  if (section) {
    while (groupStart > 0 && questions[groupStart - 1].section === section) groupStart--
    while (groupEnd < total && questions[groupEnd].section === section) groupEnd++
  } else {
    groupStart = 0
    groupEnd = total
  }
  const first = Math.max(groupStart, Math.min(current - 2, groupEnd - 5))
  const last = Math.min(groupEnd, first + 5)
  const nearby = Array.from({ length: last - first }, (_, at) => first + at)

  return (
    <div className={cn('min-w-0', className)} data-testid="question-scrubber">
      {section && <p className="text-[0.8125rem] font-semibold text-foreground">{section}</p>}
      <div className="mt-1 flex min-h-[44px] items-center gap-1" aria-label={section ? `Questions in ${section}` : 'Nearby questions'}>
        {nearby.map((questionIndex) => {
          const isCurrent = questionIndex === current
          const isAnswered = answered[questionIndex]
          return (
            <button
              key={questions[questionIndex].id}
              type="button"
              onClick={() => onCommit(questionIndex)}
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`Question ${questionIndex + 1} of ${total}${isAnswered ? ', answered' : ''}`}
              className={cn(
                'relative h-[44px] min-w-[44px] flex-1 rounded-full px-1 text-sm font-semibold tabular-nums transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2',
                isCurrent ? 'bg-foreground text-background' : 'text-foreground hover:bg-foreground/[0.07]',
              )}
            >
              {questionIndex + 1}
              {isAnswered && !isCurrent && <span className="absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-foreground" aria-hidden="true" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
