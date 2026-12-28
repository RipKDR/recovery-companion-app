import { memo, useLayoutEffect, useRef } from 'react'
import { Sparkles } from 'lucide-react'
import { WritingStatus } from '@/components/WritingStatus'
import { leafStyle } from './catalogue'
import type { StepQuestion } from './types'

export type Side = 'before' | 'current' | 'after'

/** The back of the sheet, the shine along its fold and the shadow it throws. All hidden until the page is turned. */
export function PaperFurniture() {
  return (
    <>
      <span className="rc-page-back" aria-hidden="true" />
      <span className="rc-cast" aria-hidden="true" />
      <span className="rc-turn-light" aria-hidden="true" />
    </>
  )
}

interface QuestionPageProps {
  question: StepQuestion
  number: number
  total: number
  coverColour: string
  value: string
  /** The member has typed in this one, even if they took it all out again. */
  touched: boolean
  /** The round being edited: 1 for the first pass, later for another. */
  round: number
  /** Writing a fresh round; the earlier answers stay. */
  drafting: boolean
  /** How many earlier rounds this question has. */
  earlierCount: number
  onNewRound: () => void
  onCancelNewRound: () => void
  onShowEarlier: () => void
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
  number,
  total,
  coverColour,
  value,
  touched,
  side,
  round,
  drafting,
  earlierCount,
  onNewRound,
  onCancelNewRound,
  onShowEarlier,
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
        className="rc-page-front flex min-w-0 flex-1 flex-col px-5 pb-3 pt-4 sm:px-8"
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
          className="rc-ruled mt-3 block min-h-[clamp(4rem,calc(50dvh-16rem),9.5rem)] w-full shrink-0 grow resize-none rounded-none border-0 p-0 font-serif text-[1.1875rem] text-foreground [field-sizing:content] [font-optical-sizing:auto] placeholder:text-muted-foreground focus:outline-none focus-visible:outline-none"
          aria-describedby={question.help ? `question-help-${question.id}` : undefined}
          aria-label={`Your answer to question ${number} of ${total}: ${question.prompt}`}
          data-testid={current ? `answer-${question.id}` : undefined}
        />

        {drafting ? (
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Round {round}. Your earlier answer stays.{' '}
            <button
              type="button"
              onClick={onCancelNewRound}
              className="inline-flex min-h-11 items-center font-semibold text-foreground underline decoration-foreground/30 underline-offset-4"
              data-testid={current ? `button-cancel-new-round-${question.id}` : undefined}
            >
              Go back to my last answer
            </button>
          </p>
        ) : (
          (round > 1 || earlierCount > 0 || value.trim()) && (
            <div className="mt-2 flex flex-wrap items-center gap-x-5 text-sm">
              {round > 1 && <span className="text-muted-foreground">Round {round}</span>}
              {value.trim() !== '' && (
                <button
                  type="button"
                  onClick={onNewRound}
                  className="inline-flex min-h-11 items-center font-semibold text-foreground underline decoration-foreground/30 underline-offset-4"
                  data-testid={current ? `button-write-again-${question.id}` : undefined}
                >
                  Write it again
                </button>
              )}
              {earlierCount > 0 && (
                <button
                  type="button"
                  onClick={onShowEarlier}
                  className="inline-flex min-h-11 items-center font-semibold text-foreground underline decoration-foreground/30 underline-offset-4"
                  data-testid={current ? `button-earlier-answers-${question.id}` : undefined}
                >
                  Earlier answers ({earlierCount})
                </button>
              )}
            </div>
          )
        )}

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
      <PaperFurniture />
    </div>
  )
})
