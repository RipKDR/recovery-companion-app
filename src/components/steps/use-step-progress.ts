import { useMemo } from 'react'
import { useRecoveryStore } from '@/store'
import { currentAnswer } from '@/store/step-answer-key'
import type { StepAnswer, StepSignoff } from '@/store/types'
import { hasSignoff } from './signoff'
import { STEP_SHORT_TITLES, type StepSummary } from './types'

// From the content files at build time. An archived answer must not count towards an unrelated question.
declare const __STEP_QUESTIONS__: readonly (readonly string[])[]

/**
 * The twelve steps as one book's answers stand, and the first with questions still open. A step is finished when it
 * has been through with a sponsor (a first name and a date), not when every question has an answer.
 */
export function stepProgress(
  answers: Record<string, StepAnswer>,
  signoffs: Record<number, StepSignoff> | undefined = undefined,
): { steps: StepSummary[]; current: StepSummary } {
  const steps = __STEP_QUESTIONS__.map((ids, index): StepSummary => {
    const number = index + 1
    const total = ids.length
    const answered = ids.filter((id) => currentAnswer(answers, number, id)?.answer.trim()).length
    const signoff = hasSignoff(signoffs?.[number]) ? signoffs?.[number] : undefined
    return {
      number, answered, total,
      title: STEP_SHORT_TITLES[number] || `Step ${number}`,
      completed: Boolean(signoff),
      signoff,
      progress: total > 0 ? Math.round((answered / total) * 100) : 0,
    }
  })
  return { steps, current: steps.find((step) => !step.completed) ?? steps[steps.length - 1] }
}

/** Progress in the open book. */
export function useStepProgress() {
  const answers = useRecoveryStore((state) => state.stepAnswers)
  const signoffs = useRecoveryStore((state) => state.stepBooks[state.openBookId]?.signoffs)
  return useMemo(() => stepProgress(answers, signoffs), [answers, signoffs])
}
