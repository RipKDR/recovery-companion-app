import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'wouter'
import { StepDetailSkeleton } from '@/components/steps/StepDetailSkeleton'
import { StepHero } from '@/components/steps/StepHero'
import { StepSelector } from '@/components/steps/StepSelector'
import { StepWriter } from '@/components/steps/StepWriter'
import { isStepData, STEP_SHORT_TITLES, type StepData, type StepQuestion, type StepSummary } from '@/components/steps/types'
import { loadAllSteps, loadStepContent } from '@/lib/content-loader'
import { exportStepAnswers } from '@/lib/export'
import { useRecoveryStore } from '@/store'

const TOTAL_STEPS = 12

type Opened =
  | { status: 'loading'; step: number }
  | { status: 'ready'; step: number; content: StepData; initialIndex: number }
  | { status: 'missing'; step: number }

export default function Steps() {
  const [, navigate] = useLocation()
  const [selectedStep, setSelectedStep] = useState<number | null>(null)
  const [opened, setOpened] = useState<Opened | null>(null)
  // Bumped by "Try again" to load the open step's questions afresh.
  const [attempt, setAttempt] = useState(0)
  const [questionCounts, setQuestionCounts] = useState<Map<number, number> | null>(null)
  const saveStepAnswer = useRecoveryStore((s) => s.saveStepAnswer)
  const getStepAnswers = useRecoveryStore((s) => s.getStepAnswers)
  const stepAnswers = useRecoveryStore((s) => s.stepAnswers)
  const hasSponsorLink = useRecoveryStore((s) => Boolean(s.sponsorLink))

  useEffect(() => {
    let cancelled = false
    loadAllSteps()
      .then((steps) => {
        const counts = new Map<number, number>()
        steps.forEach((content, stepNumber) => {
          counts.set(stepNumber, isStepData(content) ? content.questions.length : 0)
        })
        if (!cancelled) setQuestionCounts(counts)
      })
      .catch(() => {
        // Content failed to load: show the list without counts rather than "Loading" forever.
        if (!cancelled) setQuestionCounts(new Map())
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (selectedStep === null) return
    let cancelled = false
    window.scrollTo({ top: 0 })
    loadStepContent(selectedStep)
      .then((raw) => {
        if (cancelled) return
        if (!isStepData(raw) || raw.questions.length === 0) {
          setOpened({ status: 'missing', step: selectedStep })
          return
        }
        // A partly written answer counts as nonempty. Return to it rather than silently skipping it.
        const last = useRecoveryStore.getState().lastStepQuestion[selectedStep]
        const resume = raw.questions.findIndex((question) => question.id === last)
        const answers = getStepAnswers(selectedStep)
        const firstOpen = raw.questions.findIndex((question) => {
          const answer = answers.find((a) => a.questionId === question.id)
          return !answer || !answer.answer.trim()
        })
        setOpened({ status: 'ready', step: selectedStep, content: raw, initialIndex: resume >= 0 ? resume : Math.max(firstOpen, 0) })
      })
      .catch(() => {
        if (!cancelled) setOpened({ status: 'missing', step: selectedStep })
      })
    return () => {
      cancelled = true
    }
  }, [selectedStep, getStepAnswers, attempt])

  const steps = useMemo<StepSummary[]>(
    () =>
      Array.from({ length: TOTAL_STEPS }, (_, index) => {
        const number = index + 1
        const total = questionCounts?.get(number) || 0
        const answered = getStepAnswers(number).filter((a) => a.answer.trim()).length
        return {
          number,
          title: STEP_SHORT_TITLES[number] || `Step ${number}`,
          completed: total > 0 && answered >= total,
          progress: total > 0 ? Math.min(100, Math.round((answered / total) * 100)) : 0,
          answered,
          total,
        }
      }),
    // stepAnswers is a dependency so progress refreshes when answers change.
    [getStepAnswers, questionCounts, stepAnswers],
  )

  const answerQuestion = (questionId: string, answer: string) => {
    if (selectedStep === null) return
    saveStepAnswer({ questionId, stepNumber: selectedStep, answer, updatedAtISO: new Date().toISOString() })
  }

  const exportAnswers = () => {
    if (selectedStep !== null) exportStepAnswers(selectedStep, getStepAnswers(selectedStep))
  }

  const talkItThrough = (question: StepQuestion, index: number) => {
    // Session storage only, read once by the AI guide; never a URL, log or analytics event.
    sessionStorage.setItem(
      'copilot_initial_message',
      `I'm working on Step ${selectedStep}, Question ${index + 1}: "${question.prompt}". Can you help me think through this?`,
    )
    navigate('/ai-sponsor')
  }

  const backToList = () => {
    setSelectedStep(null)
    // Forget the open step, so opening it again resumes the last edited question.
    setOpened(null)
  }

  // What the open step shows: loading until its content for this step arrives.
  const view: Opened | null =
    selectedStep === null ? null : opened?.step === selectedStep ? opened : { status: 'loading', step: selectedStep }

  if (view?.status === 'loading') return <StepDetailSkeleton />

  if (view?.status === 'missing') {
    return (
      <div className="mx-auto max-w-2xl px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-16">
        <p className="text-[0.8125rem] font-semibold text-muted-foreground">
          Step {view.step}
        </p>
        <h1 className="mt-2 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">These questions didn't load</h1>
        <p className="mt-2 text-base text-muted-foreground">
          Your answers are safe. The questions open once the app has loaded them, so check your connection and try again.
        </p>
        <div className="mt-6 flex gap-3">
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
            onClick={backToList}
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
      <StepWriter
        key={view.step}
        stepNumber={view.step}
        content={view.content}
        answers={getStepAnswers(view.step)}
        initialIndex={view.initialIndex}
        sharedWithSponsor={hasSponsorLink}
        onBack={backToList}
        onAnswer={answerQuestion}
        onExport={exportAnswers}
        onTalkItThrough={talkItThrough}
      />
    )
  }

  const loading = questionCounts === null
  const currentStep = steps.find((step) => !step.completed)?.number ?? TOTAL_STEPS

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-11 flex items-baseline justify-between gap-4">
        <h1 className="font-serif text-[2.5rem] font-medium leading-none tracking-[-0.025em] text-foreground [font-optical-sizing:auto]">
          Step work
        </h1>
        {hasSponsorLink && (
          <p className="text-[0.8125rem] text-muted-foreground">Shared with your sponsor</p>
        )}
      </header>
      <StepHero steps={steps} currentStep={currentStep} loading={loading} onContinue={setSelectedStep} />
      <StepSelector steps={steps} onSelect={setSelectedStep} currentStep={currentStep} loading={loading} />
    </div>
  )
}
