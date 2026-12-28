import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'wouter'
import { EncryptedBackupDialog } from '@/components/settings/EncryptedBackupDialog'
import { loadStepContent } from '@/lib/content-loader'
import { useRecoveryStore } from '@/store'
import type { StepBook } from '@/store/types'
import { leafStyle, startedOn } from './catalogue'
import { ReaderHeader } from './ReaderHeader'
import { StepDetailSkeleton } from './StepDetailSkeleton'
import { StepHero } from './StepHero'
import { StepSelector } from './StepSelector'
import { StepWriter } from './StepWriter'
import { isStepData, type StepData, type StepQuestion } from './types'
import { stepProgress } from './use-step-progress'
import './book.css'

type Opened =
  | { status: 'loading'; step: number }
  | { status: 'ready'; step: number; content: StepData }
  | { status: 'missing'; step: number }

interface BookReaderProps {
  book: StepBook
  /** The book being written, the only one a sponsor link sends. */
  isOpen: boolean
  sharedWithSponsor: boolean
  /** False while the opener still has the shelf underneath: do not scroll that shelf away. */
  visible: boolean
  /** Null is the contents page. */
  step: number | null
  onStep: (step: number | null) => void
  onClose: () => void
  onDress: () => void
  onStartNew: () => void
}

/** Inside a book: the contents on the first page, then each step. */
export function BookReader({ book, isOpen, sharedWithSponsor, visible, step, onStep, onClose, onDress, onStartNew }: BookReaderProps) {
  const [, navigate] = useLocation()
  const saveBookAnswer = useRecoveryStore((s) => s.saveBookAnswer)
  const setStepSignoff = useRecoveryStore((s) => s.setStepSignoff)
  const recordQuestionTexts = useRecoveryStore((s) => s.recordQuestionTexts)
  const [opened, setOpened] = useState<Opened | null>(null)
  const [exporting, setExporting] = useState(false)
  // Bumped by "Try again" to load the open step's questions afresh.
  const [attempt, setAttempt] = useState(0)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const left = useRef<number | null>(null)

  useEffect(() => {
    if (step === null || !visible) return
    let cancelled = false
    window.scrollTo({ top: 0 })
    loadStepContent(step)
      .then((raw) => {
        if (cancelled) return
        if (isStepData(raw) && raw.questions.length > 0) {
          setOpened({ status: 'ready', step, content: raw })
          // The wording goes with each answer once the questions are here. Answers that have it are left alone.
          recordQuestionTexts(book.id, step, Object.fromEntries(raw.questions.map((question) => [question.id, question.prompt])))
        } else {
          setOpened({ status: 'missing', step })
        }
      })
      .catch(() => {
        if (!cancelled) setOpened({ status: 'missing', step })
      })
    return () => {
      cancelled = true
    }
  }, [step, attempt, visible, book.id, recordQuestionTexts])

  // Focus goes to the contents heading on the way in, and back to the step's own row on the way out of a step.
  useEffect(() => {
    if (step !== null) {
      left.current = step
      return
    }
    const row = left.current === null ? null : document.querySelector<HTMLElement>(`[data-testid="step-card-${left.current}"]`)
    left.current = null
    if (row) row.focus()
    else headingRef.current?.focus({ preventScroll: true })
  }, [step])

  const answerQuestion = (questionId: string, answer: string, round: number, questionText: string | undefined) => {
    if (step === null) return
    saveBookAnswer(book.id, {
      questionId,
      stepNumber: step,
      answer,
      updatedAtISO: new Date().toISOString(),
      ...(round > 1 ? { round } : {}),
      ...(questionText ? { questionText } : {}),
    })
  }

  const talkItThrough = (question: StepQuestion, index: number) => {
    // Session storage only, read once by the AI guide; never a URL, log or analytics event.
    sessionStorage.setItem(
      'copilot_initial_message',
      `I'm working on Step ${step}, Question ${index + 1}: "${question.prompt}". Can you help me think through this?`,
    )
    navigate('/ai-sponsor')
  }

  const backToContents = () => {
    onStep(null)
    // Forget the open step, so opening it again resumes the last edited question.
    setOpened(null)
  }

  // What the open step shows: loading until its content for this step arrives.
  const view: Opened | null = step === null ? null : opened?.step === step ? opened : { status: 'loading', step }

  if (view?.status === 'loading') {
    return (
      <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-3">
        <ReaderHeader step={view.step} sharedWithSponsor={sharedWithSponsor} onClose={onClose} onBack={backToContents} />
        <StepDetailSkeleton />
      </div>
    )
  }

  if (view?.status === 'missing') {
    return (
      <div className="mx-auto max-w-2xl px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-3">
        <ReaderHeader step={view.step} sharedWithSponsor={sharedWithSponsor} onClose={onClose} onBack={backToContents} />
        <h1 className="mt-6 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">
          These questions didn't load
        </h1>
        <p className="mt-2 text-base text-muted-foreground">
          Your answers are safe. The questions open once the app has loaded them, so check your connection and try again.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setOpened(null)
              setAttempt((count) => count + 1)
            }}
            className="flex min-h-12 items-center rounded-full bg-foreground px-6 text-[0.9375rem] font-semibold text-background"
            data-testid="button-retry-step"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={backToContents}
            className="flex min-h-12 items-center rounded-full bg-foreground/[0.07] px-6 text-[0.9375rem] font-semibold text-foreground"
            data-testid="button-back"
          >
            All steps
          </button>
        </div>
      </div>
    )
  }

  if (view?.status === 'ready') {
    return (
      <>
        <StepWriter
          key={view.step}
          stepNumber={view.step}
          content={view.content}
          coverColour={book.cover.colour}
          answers={book.answers}
          lastQuestionId={book.lastStepQuestion[view.step]}
          sharedWithSponsor={sharedWithSponsor}
          signoff={book.signoffs?.[view.step]}
          onSignoff={(signoff) => setStepSignoff(book.id, view.step!, signoff)}
          onBack={backToContents}
          onAnswer={answerQuestion}
          onExport={() => setExporting(true)}
          onTalkItThrough={talkItThrough}
          onStartNewBook={isOpen ? onStartNew : undefined}
        />
        <EncryptedBackupDialog open={exporting} onOpenChange={setExporting} step={view.step} bookId={book.id} />
      </>
    )
  }

  const { steps, current } = stepProgress(book.answers, book.signoffs)
  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-3" data-testid="book-contents">
      <ReaderHeader step={null} sharedWithSponsor={sharedWithSponsor} onClose={onClose} onBack={backToContents} />

      <div className="rc-paper rc-gutter mt-2 px-4 pb-4 pt-7 sm:px-8" style={leafStyle(0, 12, book.cover.colour)}>
        <p className="text-[0.8125rem] text-muted-foreground">{startedOn(book)}</p>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="mt-1 font-serif text-[2rem] font-medium leading-[1.1] tracking-[-0.022em] text-foreground [font-optical-sizing:auto] [overflow-wrap:anywhere] focus:outline-none"
        >
          {book.cover.title}
        </h1>
        {book.cover.line && <p className="mt-2 font-serif text-[1.0625rem] italic text-muted-foreground [overflow-wrap:anywhere]">{book.cover.line}</p>}
        <div className="mt-9">
          <StepHero steps={steps} currentStep={current.number} onContinue={onStep} />
          <StepSelector steps={steps} onSelect={onStep} currentStep={current.number} />
        </div>
      </div>

      <button
        type="button"
        onClick={onDress}
        className="mt-5 flex min-h-12 w-full items-center justify-center rounded-full bg-foreground/[0.07] px-5 text-[0.9375rem] font-semibold text-foreground"
        data-testid="button-dress-inside"
      >
        Change the cover
      </button>
    </div>
  )
}
