import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { ArrowRight, ChevronLeft, Download, ListOrdered } from 'lucide-react'
import { useReduceMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { answerRound, currentAnswer, nextRoundNumber, questionAnswerEntries } from '@/store/step-answer-key'
import type { StepAnswer, StepSignoff } from '@/store/types'
import { leafStyle } from './catalogue'
import { QuestionIndexSheet } from './QuestionIndexSheet'
import { PaperFurniture, QuestionPage, type Side } from './QuestionPage'
import { QuestionRoundsSheet } from './QuestionRoundsSheet'
import { QuestionScrubber } from './QuestionScrubber'
import { ReaderHeader, ROUND } from './ReaderHeader'
import { formatSignoffDate } from './signoff'
import { StepSignoffSheet } from './StepSignoffSheet'
import type { StepData, StepQuestion } from './types'
import { usePageTurn } from './use-page-turn'
import { SHORT, useSeen } from './use-seen'

interface StepWriterProps {
  stepNumber: number
  content: StepData
  coverColour: string
  /** This book's answers, every step of them. */
  answers: Record<string, StepAnswer>
  /** The last question written on in this step, in this book. */
  lastQuestionId: string | undefined
  sharedWithSponsor: boolean
  /** Gone through with a sponsor: first name and date, held with the book. */
  signoff?: StepSignoff
  onSignoff: (signoff: StepSignoff | undefined) => void
  onBack: () => void
  onAnswer: (questionId: string, answer: string, round: number, questionText: string | undefined) => void
  onExport: () => void
  onTalkItThrough: (question: StepQuestion, index: number) => void
  /** Offered on the last page of the last step, in the book being written. */
  onStartNewBook?: () => void
}

const PRIMARY =
  'flex min-h-12 min-w-0 flex-[1_1_9rem] items-center justify-center gap-2 rounded-full bg-foreground px-[min(1.5rem,5vw)] py-2 text-center text-[0.9375rem] font-semibold text-background transition-[background-color,transform] duration-150 hover:bg-foreground/90 active:scale-[0.98]'

const QUIET_BUTTON =
  'inline-flex min-h-11 items-center justify-center rounded-full bg-foreground/[0.07] px-5 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/[0.1]'

/**
 * A step as leaves of a book: a title page, then one question to a page, turned by button, arrow key, the track or a
 * finger. Saves on every keystroke. Page 0 is the title page; page n holds question n. A question can be written
 * again: the newest answer is the one on its page, and the earlier ones stay a tap away.
 */
export function StepWriter({
  stepNumber,
  content,
  coverColour,
  answers,
  lastQuestionId,
  sharedWithSponsor,
  signoff,
  onSignoff,
  onBack,
  onAnswer,
  onExport,
  onTalkItThrough,
  onStartNewBook,
}: StepWriterProps) {
  const reduce = useReduceMotion()
  const questions = content.questions
  const total = questions.length
  const latestFor = (questionId: string) => currentAnswer(answers, stepNumber, questionId)
  const answered = questions.map((question) => Boolean(latestFor(question.id)?.answer.trim()))
  const answeredCount = answered.filter(Boolean).length

  // Back to where they were writing; a step not yet begun opens on its title page.
  const [initial] = useState(() => {
    const resume = questions.findIndex((question) => question.id === lastQuestionId)
    if (resume >= 0) return resume + 1
    return answeredCount > 0 ? Math.max(answered.indexOf(false), 0) + 1 : 0
  })
  const { page, register, goTo, turn, swipe } = usePageTurn(initial, total, reduce)
  const [isIndexOpen, setIsIndexOpen] = useState(false)
  const [historyId, setHistoryId] = useState<string | null>(null)
  const [signoffOpen, setSignoffOpen] = useState(false)
  // Questions the member has asked to write again. Cleared as soon as the new answer has its first words.
  const [fresh, setFresh] = useState<Record<string, true>>({})
  const freshRef = useRef(fresh)
  const startDraft = (questionId: string) => {
    freshRef.current = { ...freshRef.current, [questionId]: true }
    setFresh(freshRef.current)
  }
  const cancelDraft = (questionId: string) => {
    const next = { ...freshRef.current }
    delete next[questionId]
    freshRef.current = next
    setFresh(next)
  }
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

  // With a keyboard up there is room for the question and the answer and little else.
  const seen = useSeen()
  const short = seen.height < SHORT
  useEffect(() => {
    const active = document.activeElement
    if (short && active instanceof HTMLTextAreaElement) active.scrollIntoView({ block: 'nearest' })
  }, [short, seen.height])

  const turnRef = useRef(turn)
  const writeRef = useRef({ onAnswer, onTalkItThrough, questions, answers, stepNumber })
  useEffect(() => {
    turnRef.current = turn
    writeRef.current = { onAnswer, onTalkItThrough, questions, answers, stepNumber }
  })
  // Steady for the life of the step, so the pages either side are not redrawn on every keystroke.
  const answer = useCallback((questionId: string, value: string) => {
    const { answers: current, questions: currentQuestions, onAnswer: write, stepNumber: step } = writeRef.current
    const drafting = Boolean(freshRef.current[questionId])
    const latest = currentAnswer(current, step, questionId)
    const round = drafting ? nextRoundNumber(current, step, questionId) : latest ? answerRound('', latest) : 1
    // Emptied again, a later round goes back to being a fresh page rather than jumping to the answer before it.
    const empty = round > 1 && !value.trim()
    if (drafting !== empty) (empty ? startDraft : cancelDraft)(questionId)
    const questionText = (!drafting && latest?.questionText) || currentQuestions.find((question) => question.id === questionId)?.prompt
    write(questionId, value, round, questionText)
  }, [])
  const talk = useCallback((question: StepQuestion, index: number) => writeRef.current.onTalkItThrough(question, index), [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [role="slider"], [role="dialog"]')) return
      if (document.querySelector('[role="dialog"][data-state="open"]')) return
      event.preventDefault()
      turnRef.current(event.key === 'ArrowRight' ? 1 : -1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  // Keeps focus in the answer while tapping Previous or Next, so the keyboard stays up between questions.
  const keepFocus = (event: MouseEvent) => event.preventDefault()

  const isLast = page === total
  const shown = [page - 1, page, page + 1].filter((number) => number >= 0 && number <= total)
  const sideOf = (number: number): Side => (number < page ? 'before' : number > page ? 'after' : 'current')

  const historyQuestion = historyId ? questions.find((question) => question.id === historyId) : undefined
  const historyEntries = historyQuestion ? questionAnswerEntries(answers, stepNumber, historyQuestion.id) : []
  const historyHasCurrent = Boolean(historyQuestion && !fresh[historyQuestion.id] && historyEntries.length > 0)
  const earlierEntries = (historyHasCurrent ? historyEntries.slice(0, -1) : historyEntries).slice().reverse()

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-3">
      <ReaderHeader
        step={stepNumber}
        sharedWithSponsor={sharedWithSponsor}
        onClose={onBack}
        onBack={onBack}
        headingRef={headingRef}
      />

      <div ref={topRef} className={cn('scroll-mt-4 pb-2', short && 'sr-only')}>
        {/* The title page keeps the track's space, so the paper does not jump when it turns. */}
        <div className={cn(page === 0 && 'invisible')}>
          <QuestionScrubber questions={questions} answered={answered} index={Math.max(page - 1, 0)} onCommit={(index) => goTo(index + 1)} />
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
                  style={leafStyle(0, total, coverColour)}
                >
                  <div
                    className="rc-page-front flex min-w-0 flex-1 flex-col items-center justify-center px-6 py-5 text-center [overflow-wrap:anywhere]"
                    data-testid={page === 0 ? 'step-title-page' : undefined}
                  >
                    <h2 className="font-serif text-[2rem] font-medium leading-[1.1] tracking-[-0.022em] text-foreground [font-optical-sizing:auto]">
                      {content.title}
                    </h2>
                    <span className="mt-5 block h-px w-12 bg-foreground/30" aria-hidden="true" />
                    {content.subtitle && <p className="mt-4 max-w-sm text-base leading-relaxed text-muted-foreground">{content.subtitle}</p>}
                    {content.overviewLabels && content.overviewLabels.length > 0 && (
                      <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 font-serif text-[0.9375rem] italic text-muted-foreground" aria-label="Key themes">
                        {content.overviewLabels.map((label) => (
                          <li key={label}>{label}</li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-4 flex flex-col items-center">
                      {signoff ? (
                        <>
                          <p className="text-sm text-muted-foreground" data-testid={page === 0 ? 'text-step-signoff' : undefined}>
                            Through with {signoff.name.trim()}, {formatSignoffDate(signoff.dateISO)}
                          </p>
                          <button
                            type="button"
                            onClick={() => setSignoffOpen(true)}
                            className="inline-flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4"
                            data-testid={page === 0 ? 'button-edit-signoff' : undefined}
                          >
                            Change
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSignoffOpen(true)}
                          className={QUIET_BUTTON}
                          data-testid={page === 0 ? 'button-mark-through' : undefined}
                        >
                          Gone through with a sponsor?
                        </button>
                      )}
                    </div>
                  </div>
                  <PaperFurniture />
                </div>
              )
            }
            const question = questions[number - 1]
            const entries = questionAnswerEntries(answers, stepNumber, question.id)
            const latest = entries.at(-1)?.answer
            const drafting = Boolean(fresh[question.id])
            const round = drafting ? nextRoundNumber(answers, stepNumber, question.id) : latest ? answerRound('', latest) : 1
            const earlierCount = drafting ? entries.length : Math.max(0, entries.length - 1)
            return (
              <QuestionPage
                key={question.id}
                question={!drafting && latest?.questionText && latest.questionText !== question.prompt
                  ? { ...question, prompt: latest.questionText }
                  : question}
                number={number}
                total={total}
                coverColour={coverColour}
                value={drafting ? '' : latest?.answer ?? ''}
                touched={drafting ? false : latest !== undefined}
                round={round}
                drafting={drafting}
                earlierCount={earlierCount}
                onNewRound={() => startDraft(question.id)}
                onCancelNewRound={() => cancelDraft(question.id)}
                onShowEarlier={() => setHistoryId(question.id)}
                side={sideOf(number)}
                register={register}
                onAnswer={answer}
                onTalkItThrough={talk}
              />
            )
          })}
        </div>
      </div>

      <nav aria-label="Turn the pages" className="rc-reader-controls flex items-center gap-3" data-short={short || undefined} style={{ bottom: seen.below }}>
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={() => {
            // The title page has nothing before it: hand focus on rather than leave it on a dead button.
            if (page === 1 && document.activeElement instanceof HTMLButtonElement) nextRef.current?.focus()
            turn(-1)
          }}
          aria-disabled={page === 0}
          className={cn(ROUND, 'h-[48px] w-[48px] bg-foreground/[0.07] aria-disabled:opacity-35 aria-disabled:hover:bg-foreground/[0.07]')}
          aria-label="Previous page"
          data-testid="button-previous"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setIsIndexOpen(true)}
          className={cn(ROUND, 'h-[48px] w-[48px] bg-foreground/[0.07]')}
          aria-label="All questions in this step"
          data-testid="button-questions"
        >
          <ListOrdered className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          ref={nextRef}
          type="button"
          onMouseDown={keepFocus}
          onClick={() => (isLast ? onBack() : turn(1))}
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

      <QuestionRoundsSheet
        open={Boolean(historyQuestion)}
        onOpenChange={(open) => {
          if (!open) setHistoryId(null)
        }}
        stepNumber={stepNumber}
        questionNumber={historyQuestion ? questions.indexOf(historyQuestion) + 1 : 0}
        questionText={historyQuestion?.prompt ?? ''}
        rounds={earlierEntries}
      />

      <StepSignoffSheet
        open={signoffOpen}
        onOpenChange={setSignoffOpen}
        stepNumber={stepNumber}
        signoff={signoff}
        onSave={onSignoff}
        onRemove={() => onSignoff(undefined)}
      />
    </div>
  )
}
