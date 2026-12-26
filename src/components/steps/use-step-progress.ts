import { useMemo } from 'react'
import { useRecoveryStore } from '@/store'
import { stepAnswerKey } from '@/store/step-answer-key'
import type { StepAnswer } from '@/store/types'
import { STEP_SHORT_TITLES, type StepSummary } from './types'

// From the content files at build time. An archived answer must not count towards an unrelated question.
declare const __STEP_QUESTIONS__: readonly (readonly string[])[]

/** The twelve steps as one book's answers stand, and the first with questions still open. */
export function stepProgress(answers: Record<string, StepAnswer>): { steps: StepSummary[]; current: StepSummary } {
  const steps = __STEP_QUESTIONS__.map((ids, index): StepSummary => {
    const number = index + 1
    const total = ids.length
    const answered = ids.filter((id) => answers[stepAnswerKey(number, id)]?.answer.trim()).length
    return {
      number, answered, total,
      title: STEP_SHORT_TITLES[number] || `Step ${number}`,
      completed: answered === total,
      progress: Math.round((answered / total) * 100),
    }
  })
  return { steps, current: steps.find((step) => !step.completed) ?? steps[steps.length - 1] }
}

/** Progress in the open book. */
export function useStepProgress() {
  const answers = useRecoveryStore((state) => state.stepAnswers)
  return useMemo(() => stepProgress(answers), [answers])
}
