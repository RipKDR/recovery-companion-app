import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { ArrowLeft, ArrowRight, ChevronLeft, Download, ListOrdered } from 'lucide-react'
import { useReduceMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { stepAnswerKey } from '@/store/step-answer-key'
import type { StepAnswer } from '@/store/types'
import { QuestionIndexSheet } from './QuestionIndexSheet'
import { QuestionPage, type Side } from './QuestionPage'
import { QuestionScrubber } from './QuestionScrubber'
import type { StepData, StepQuestion } from './types'
import { usePageTurn } from './use-page-turn'

interface StepWriterProps {
  stepNumber: number
  content: StepData
  /** This book's answers, every step of them. */
  answers: Record<string, StepAnswer>
  /** The last question written on in this step, in this book. */
  lastQuestionId: string | undefined
  sharedWithSponsor: boolean
  onBack: () => void
  onAnswer: (questionId: string, answer: string) => void
  onExport: () => void
  onTalkItThrough: (question: StepQuestion, index: number) => void
  /** Offered on the last page of the last step, in the book being written. */
  onStartNewBook?: () => void
}

export const ROUND =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors duration-150 hover:bg-foreground/[0.06] active:bg-foreground/[0.1] focus-visible:outline-2 focus-visible:outline-offset-2'

const PRIMARY =
  'flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-[0.9375rem] font-semibold text-background transition-[background-color,transform] duration-150 hover:bg-foreground/90 active:scale-[0.98]'

/**
 * A step as leaves of a book: a title page, then one question to a page, turned by button, arrow key, the track or a
 * finger. Saves on every keystroke. Page 0 is the title page; page n holds question n.
 */
export function StepWriter({
  stepNumber,
  content,
  answers,
  lastQuestionId,
  sharedWithSponsor,
  onBack,
  onAnswer,
  onExport,
  onTalkItThrough,
  onStartNewBook,
}: StepWriterProps) {
  const reduce = useReduceMotion()
  const questions = content.questions
  const total = questions.length
  const answerFor = (question: StepQuestion) => answers[stepAnswerKey(stepNumber, question.id)]
  const answered = questions.map((question) => Boolean(answerFor(question)?.answer.trim()))
  const answeredCount = answered.filter(Boolean).length

  // Back to where they were writing; a step not yet begun opens on its title page.
  const [initial] = useState(() => {
    const resume = questions.findIndex((question) => question.id === lastQuestionId)
    if (resume >= 0) return resume + 1
    return answeredCount > 0 ? Math.max(answered.indexOf(false), 0) + 1 : 0
  })
  const { page, register, goTo, swipe } = usePageTurn(initial, total, reduce)
  const [isIndexOpen, setIsIndexOpen] = useState(false)
  const topRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const firstRender = useRef(true)

  useEffect(() => headingRef.current?.focus({ preventScroll: true }), [])

  // After moving on from a long answer, bring the new page back into view.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const top = topRef.current
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
  }, [page, reduce])

  const goRef = useRef(goTo)
  const pageRef = useRef(page)
  const writeRef = useRef({ onAnswer, onTalkItThrough })
  useEffect(() => {
    goRef.current = goTo
    pageRef.current = page
    writeRef.current = { onAnswer, onTalkItThrough }
  })
  // Steady for the life of the step, so the pages either side are not redrawn on every keystroke.
  const answer = useCallback((questionId: string, value: string) => writeRef.current.onAnswer(questionId, value), [])
  const talk = useCallback((question: StepQuestion, index: number) => writeRef.current.onTalkItThrough(question, index), [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [role="slider"], [role="dialog"]')) return
      if (document.querySelector('[role="dialog"][data-state="open"]')) return
      event.preventDefault()
      goRef.current(pageRef.current + (event.key === 'ArrowRight' ? 1 : -1))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Keeps focus in the answer while tapping Previous or Next, so the keyboard stays up between questions.
  const keepFocus = (event: MouseEvent) => event.preventDefault()

  const isLast = page === total
  const shown = [page - 1, page, page + 1].filter((number) => number >= 0 && number <= total)
  const sideOf = (number: number): Side => (number < page ? 'before' : number > page ? 'after' : 'current')

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-3">
      <header className="-mx-2.5 flex min-h-14 items-center gap-2">
        <button type="button" onClick={onBack} className={ROUND} aria-label="Back to contents" data-testid="button-back">
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <h1 ref={headingRef} tabIndex={-1} className="min-w-0 flex-1 text-[0.8125rem] font-semibold text-muted-foreground focus:outline-none">
          Step {stepNumber}
          {sharedWithSponsor && <span className="font-normal">, shared with your sponsor</span>}
        </h1>
        <button
          type="button"
          onClick={() => setIsIndexOpen(true)}
          className={ROUND}
          aria-label="All questions in this step"
          data-testid="button-questions"
        >
          <ListOrdered className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      <div ref={topRef} className="scroll-mt-4 pb-2">
        {/* The title page keeps the track's space, so the paper does not jump when it turns. */}
        <div className={cn(page === 0 && 'invisible')}>
          <QuestionScrubber answered={answered} index={Math.max(page - 1, 0)} onCommit={(index) => goTo(index + 1)} />
        </div>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 text-[0.8125rem] text-muted-foreground">
          <span role="status">{page === 0 ? `${total} questions` : `Question ${page} of ${total}`}</span>
          <span>{answeredCount} answered</span>
        </div>
      </div>

      <div className="rc-stage">
        <div className="rc-leaves" {...swipe} data-testid="book-leaves">
          {shown.map((number) => {
            if (number === 0) {
              return (
                <div
                  key="title"
                  ref={(element) => register(0, element)}
                  className="rc-page rc-paper rc-gutter"
                  data-side={sideOf(0)}
                  inert={page !== 0}
                >
                  <div
                    className="flex min-w-0 flex-1 flex-col items-center justify-center px-6 py-10 text-center [overflow-wrap:anywhere]"
                    data-testid={page === 0 ? 'step-title-page' : undefined}
                  >
                    <p className="font-serif text-[1.0625rem] text-muted-foreground">Step {stepNumber}</p>
                    <span className="mt-4 block h-px w-12 bg-foreground/30" aria-hidden="true" />
                    <h2 className="mt-5 font-serif text-[2rem] font-medium leading-[1.1] tracking-[-0.022em] text-foreground [font-optical-sizing:auto]">
                      {content.title}
                    </h2>
                    {content.subtitle && <p className="mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">{content.subtitle}</p>}
                    {content.overviewLabels && content.overviewLabels.length > 0 && (
                      <ul className="mt-7 flex flex-wrap justify-center gap-x-4 gap-y-1 font-serif text-[0.9375rem] italic text-muted-foreground" aria-label="Key themes">
                        {content.overviewLabels.map((label) => (
                          <li key={label}>{label}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <span className="rc-turn-shade" aria-hidden="true" />
                  <span className="rc-cast" aria-hidden="true" />
                </div>
              )
            }
            const question = questions[number - 1]
            const saved = answerFor(question)
            return (
              <QuestionPage
                key={question.id}
                question={question}
                number={number}
                total={total}
                value={saved?.answer ?? ''}
                touched={saved !== undefined}
                side={sideOf(number)}
                register={register}
                onAnswer={answer}
                onTalkItThrough={talk}
              />
            )
          })}
        </div>
      </div>

      <nav aria-label="Turn the pages" className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={() => {
            // The title page has nothing before it: hand focus on rather than leave it on a dead button.
            if (page === 1 && document.activeElement instanceof HTMLButtonElement) nextRef.current?.focus()
            goTo(page - 1)
          }}
          aria-disabled={page === 0}
          className={cn(ROUND, 'h-12 w-12 bg-foreground/[0.07] aria-disabled:opacity-35 aria-disabled:hover:bg-foreground/[0.07]')}
          aria-label="Previous page"
          data-testid="button-previous"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          ref={nextRef}
          type="button"
          onMouseDown={keepFocus}
          onClick={() => (isLast ? onBack() : goTo(page + 1))}
          className={PRIMARY}
          data-testid={isLast ? 'button-finish' : 'button-next'}
        >
          {isLast ? 'Back to contents' : page === 0 ? 'Turn the page' : 'Next question'}
          {!isLast && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
        </button>
      </nav>

      {isLast && (
        <>
          <button
            type="button"
            onClick={onExport}
            className="-mx-3 mt-4 flex min-h-12 w-[calc(100%+1.5rem)] items-center gap-3 rounded-2xl px-3 text-left text-sm font-semibold text-foreground transition-colors hover:bg-foreground/[0.04]"
            data-testid="button-export"
          >
            <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
            Save an encrypted copy of step {stepNumber}
          </button>
          {stepNumber === 12 && onStartNewBook && (
            <div className="mt-6 border-t border-border/70 pt-5">
              <p className="text-sm leading-relaxed text-muted-foreground">
                People often go through the steps again. Whenever you’re ready, a new book is here.
              </p>
              <button
                type="button"
                onClick={onStartNewBook}
                className="-ml-3 mt-1 flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4"
                data-testid="button-start-again"
              >
                Start a new book
              </button>
            </div>
          )}
        </>
      )}

      <QuestionIndexSheet
        open={isIndexOpen}
        onOpenChange={setIsIndexOpen}
        stepNumber={stepNumber}
        questions={questions}
        answered={answered}
        index={Math.max(page - 1, 0)}
        onJump={(index) => {
          setIsIndexOpen(false)
          goTo(index + 1)
        }}
        onExport={() => {
          setIsIndexOpen(false)
          onExport()
        }}
      />
    </div>
  )
}
