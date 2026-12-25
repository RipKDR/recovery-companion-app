import { memo, useLayoutEffect, useRef } from 'react'
import { Sparkles } from 'lucide-react'
import { WritingStatus } from '@/components/WritingStatus'
import { leafStyle } from './catalogue'
import type { StepQuestion } from './types'

export type Side = 'before' | 'current' | 'after'

/** Both faces are real paper. Light, shade and two thin curls move without changing the writing's geometry. */
export function PaperFurniture({ stepNumber, pageNumber }: { stepNumber: number; pageNumber: number }) {
  return (
    <>
      <span className="rc-page-back" aria-hidden="true">
        <span className="rc-back-step">Step {stepNumber}</span>
        <span className="rc-back-number">{pageNumber === 0 ? 'Title page' : pageNumber}</span>
      </span>
      <span className="rc-turn-shade" aria-hidden="true" />
      <span className="rc-cast" aria-hidden="true" />
      <span className="rc-turn-light" aria-hidden="true" />
      <span className="rc-curl" aria-hidden="true">
        {[0, 1].map((strip) => <span key={strip} />)}
      </span>
    </>
  )
}

interface QuestionPageProps {
  question: StepQuestion
  stepNumber: number
  number: number
  total: number
  coverColour: string
  value: string
  /** The member has typed in this one, even if they took it all out again. */
  touched: boolean
  /** Only the current page takes writing, taps and test ids. Its neighbours wait, drawn and inert. */
  side: Side
  register: (number: number, element: HTMLDivElement | null) => void
  onAnswer: (questionId: string, answer: string) => void
  onTalkItThrough: (question: StepQuestion, index: number) => void
}

/** Older web views have no field-sizing, and would scroll the answer inside a small box. */
const GROWS_BY_ITSELF = typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content')

/** One question on one leaf of paper, with the member's answer written under it. */
export const QuestionPage = memo(function QuestionPage({
  question,
  stepNumber,
  number,
  total,
  coverColour,
  value,
  touched,
  side,
  register,
  onAnswer,
  onTalkItThrough,
}: QuestionPageProps) {
  const current = side === 'current'
  const answerRef = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const field = answerRef.current
    if (!field || GROWS_BY_ITSELF || !current) return
    field.style.height = 'auto'
    field.style.height = `${field.scrollHeight}px`
  }, [value, current])

  return (
    <div
      ref={(element) => register(number, element)}
      className="rc-page rc-paper rc-gutter"
      data-side={side}
      inert={!current}
      style={leafStyle(number, total, coverColour)}
    >
      <article
        aria-labelledby={`question-title-${question.id}`}
        className="rc-page-front flex min-w-0 flex-1 flex-col px-5 pb-3 pt-6 sm:px-8"
        data-testid={current ? `question-${question.id}` : undefined}
      >
        {question.section && (
          <p className="text-[0.8125rem] font-semibold text-muted-foreground">
            <span className="sr-only">Section: </span>
            {question.section}
          </p>
        )}
        <h2
          id={`question-title-${question.id}`}
          className="mt-1.5 font-serif text-[1.4375rem] font-medium leading-[1.25] tracking-[-0.012em] text-foreground [font-optical-sizing:auto] [overflow-wrap:anywhere]"
        >
          {question.prompt}
        </h2>
        {question.help && (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground" id={`question-help-${question.id}`}>
            {question.help}
          </p>
        )}

        <textarea
          ref={answerRef}
          id={`answer-${question.id}`}
          value={value}
          onChange={(event) => onAnswer(question.id, event.target.value)}
          placeholder="Write what's true for you"
          rows={5}
          tabIndex={current ? 0 : -1}
          className="rc-ruled mt-5 block min-h-[9.5rem] w-full shrink-0 grow resize-none rounded-none border-0 p-0 font-serif text-[1.1875rem] text-foreground [field-sizing:content] [font-optical-sizing:auto] placeholder:text-muted-foreground focus:outline-none focus-visible:outline-none"
          aria-describedby={question.help ? `question-help-${question.id}` : undefined}
          aria-label={`Your answer to question ${number} of ${total}: ${question.prompt}`}
          data-testid={current ? `answer-${question.id}` : undefined}
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 text-sm text-muted-foreground">
          {current && touched ? <WritingStatus /> : <span>Saves as you write</span>}
          <button
            type="button"
            onClick={() => onTalkItThrough(question, number - 1)}
            className="-mr-2 flex min-h-11 items-center gap-1.5 rounded-full px-2 font-semibold text-foreground transition-colors hover:bg-foreground/[0.06]"
            data-testid={current ? 'button-talk-it-through' : undefined}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Talk it through
          </button>
        </div>
        <p className="mt-1 text-center font-serif text-sm text-muted-foreground" aria-hidden="true">
          {number}
        </p>
      </article>
      <PaperFurniture stepNumber={stepNumber} pageNumber={number} />
    </div>
  )
})
