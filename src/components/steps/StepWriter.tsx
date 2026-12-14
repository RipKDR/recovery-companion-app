import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion, type Variants } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, Download, ListOrdered, Sparkles } from 'lucide-react'
import { useReduceMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { StepAnswer } from '@/store/types'
import { QuestionIndexSheet } from './QuestionIndexSheet'
import { QuestionScrubber } from './QuestionScrubber'
import type { StepData, StepQuestion } from './types'

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1]

/** Direction comes in through AnimatePresence's custom, so the leaving question slides the way the member is going. */
const QUESTION_MOTION: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 28 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.24, ease: EASE } },
  exit: (direction: number) => ({ opacity: 0, x: direction * -20, transition: { duration: 0.12, ease: EASE } }),
}

interface StepWriterProps {
  stepNumber: number
  content: StepData
  answers: StepAnswer[]
  /** The question to open on: the first unanswered one. */
  initialIndex: number
  sharedWithSponsor: boolean
  onBack: () => void
  onAnswer: (questionId: string, answer: string) => void
  onExport: () => void
  onTalkItThrough: (question: StepQuestion, index: number) => void
}

const ROUND =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors duration-150 hover:bg-foreground/[0.06] active:bg-foreground/[0.1] focus-visible:outline-2 focus-visible:outline-offset-2'

/**
 * One question at a time, written like a notebook page: the question in large type, a quiet writing space under a
 * hairline, and the step's questions as a track along the top to drag through. Saves on every keystroke.
 */
export function StepWriter({
  stepNumber,
  content,
  answers,
  initialIndex,
  sharedWithSponsor,
  onBack,
  onAnswer,
  onExport,
  onTalkItThrough,
}: StepWriterProps) {
  const reduce = useReduceMotion()
  const [index, setIndex] = useState(initialIndex)
  const [direction, setDirection] = useState(1)
  // Keep writing across questions: focus the next answer only if the member was already typing.
  const [focusAnswer, setFocusAnswer] = useState(false)
  const [isIndexOpen, setIsIndexOpen] = useState(false)
  const topRef = useRef<HTMLDivElement>(null)
  const firstRender = useRef(true)

  const questions = content.questions
  const total = questions.length
  const question = questions[Math.min(index, total - 1)]
  const answerById = useMemo(() => new Map(answers.map((answer) => [answer.questionId, answer.answer])), [answers])
  const answered = useMemo(
    () => questions.map((item) => Boolean(answerById.get(item.id)?.trim())),
    [questions, answerById],
  )
  const answeredCount = answered.filter(Boolean).length
  const value = question ? (answerById.get(question.id) ?? '') : ''
  const isLast = index === total - 1

  const go = (next: number) => {
    if (next < 0 || next >= total || next === index) return
    setFocusAnswer(document.activeElement instanceof HTMLTextAreaElement)
    setDirection(next > index ? 1 : -1)
    setIndex(next)
  }

  // After moving on from a long answer, bring the new question back into view.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const top = topRef.current
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
  }, [index, reduce])

  // Keeps focus in the answer while tapping Previous or Next, so the keyboard stays up between questions.
  const keepFocus = (event: MouseEvent) => event.preventDefault()

  if (!question) return null

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-3">
      <header className="-mx-2.5 flex h-14 items-center gap-2">
        <button type="button" onClick={onBack} className={ROUND} aria-label="Back to step list" data-testid="button-back">
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <p className="flex-1 text-[0.8125rem] font-semibold text-muted-foreground">
          Step {stepNumber}
          {sharedWithSponsor && <span className="font-normal">, shared with your sponsor</span>}
        </p>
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

      <div className="mt-3">
        <h1 className="font-serif text-[2.25rem] font-medium leading-[1.05] tracking-[-0.025em] text-foreground [font-optical-sizing:auto]">{content.title}</h1>
        {content.subtitle && <p className="mt-3 text-base leading-relaxed text-muted-foreground">{content.subtitle}</p>}
        {content.overviewLabels && content.overviewLabels.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Key themes">
            {content.overviewLabels.map((label) => (
              <li key={label} className="rounded-full bg-foreground/[0.06] px-2.5 py-1 text-[0.75rem] font-medium text-muted-foreground">
                {label}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div ref={topRef} className="scroll-mt-4 pt-7">
        <QuestionScrubber answered={answered} index={index} onCommit={go} />
        <div className="mt-2.5 flex items-baseline justify-between text-[0.8125rem] text-muted-foreground">
          <span>
            Question {index + 1} of {total}
          </span>
          <span>{answeredCount} answered</span>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <motion.article
          key={question.id}
          custom={direction}
          variants={reduce ? undefined : QUESTION_MOTION}
          initial={reduce ? false : 'enter'}
          animate={reduce ? undefined : 'center'}
          exit={reduce ? undefined : 'exit'}
          role="article"
          aria-labelledby={`question-title-${question.id}`}
          className="pt-8"
          data-testid={`question-${question.id}`}
        >
          {question.section && (
            <p className="text-[0.8125rem] font-semibold text-muted-foreground">
              <span className="sr-only">Section: </span>
              {question.section}
            </p>
          )}
          <h2
            id={`question-title-${question.id}`}
            className="mt-2 text-[1.375rem] font-semibold leading-snug tracking-[-0.015em] text-foreground"
          >
            {question.prompt}
          </h2>
          {question.help && (
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground" id={`question-help-${question.id}`}>
              {question.help}
            </p>
          )}

          <label htmlFor={`answer-${question.id}`} className="sr-only">
            Your answer to: {question.prompt}
          </label>
          <textarea
            id={`answer-${question.id}`}
            value={value}
            onChange={(event) => onAnswer(question.id, event.target.value)}
            placeholder="Write what's true for you"
            autoFocus={focusAnswer}
            rows={4}
            className="mt-6 block min-h-32 w-full resize-none border-0 border-t border-border bg-transparent px-0 pt-4 text-[1.0625rem] leading-[1.75] text-foreground [field-sizing:content] placeholder:text-muted-foreground/70 focus:border-foreground/60 focus:outline-none focus-visible:outline-none"
            aria-describedby={question.help ? `question-help-${question.id}` : undefined}
            aria-label={`Answer for question ${index + 1} of ${total}`}
            data-testid={`answer-${question.id}`}
          />

          <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/60 pt-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              {value.trim() ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                  Saved on this phone
                </>
              ) : (
                'Saves as you write'
              )}
            </span>
            <button
              type="button"
              onClick={() => onTalkItThrough(question, index)}
              className="-mr-2 flex min-h-11 items-center gap-1.5 rounded-full px-2 font-semibold text-foreground transition-colors hover:bg-foreground/[0.06]"
              data-testid="button-talk-it-through"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Talk it through
            </button>
          </div>
        </motion.article>
      </AnimatePresence>

      <nav aria-label="Move between questions" className="mt-8 flex items-center gap-3">
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={() => go(index - 1)}
          disabled={index === 0}
          className={cn(ROUND, 'h-12 w-12 bg-foreground/[0.07] disabled:opacity-35 disabled:hover:bg-foreground/[0.07]')}
          aria-label="Previous question"
          data-testid="button-previous"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        {isLast ? (
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-[0.9375rem] font-semibold text-background transition-[background-color,transform] duration-150 hover:bg-foreground/90 active:scale-[0.98]"
            data-testid="button-finish"
          >
            Back to all steps
          </button>
        ) : (
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={() => go(index + 1)}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-[0.9375rem] font-semibold text-background transition-[background-color,transform] duration-150 hover:bg-foreground/90 active:scale-[0.98]"
            data-testid="button-next"
          >
            Next question
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </nav>

      {isLast && (
        <button
          type="button"
          onClick={onExport}
          className="-mx-3 mt-4 flex min-h-12 w-[calc(100%+1.5rem)] items-center gap-3 rounded-2xl px-3 text-left text-sm font-semibold text-foreground transition-colors hover:bg-foreground/[0.04]"
          data-testid="button-export"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Save a copy of step {stepNumber} answers
        </button>
      )}

      <QuestionIndexSheet
        open={isIndexOpen}
        onOpenChange={setIsIndexOpen}
        stepNumber={stepNumber}
        questions={questions}
        answered={answered}
        index={index}
        onJump={(next) => {
          setIsIndexOpen(false)
          setFocusAnswer(false)
          setDirection(next > index ? 1 : -1)
          setIndex(next)
        }}
        onExport={onExport}
      />
    </div>
  )
}
