import type { StepAnswer } from './types'

/** Store key. Question ids restart at q1 on every step, so questionId alone collides. */
export function stepAnswerKey(stepNumber: number, questionId: string): string {
  return `${stepNumber}:${questionId}`
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStepAnswer(value: unknown): value is StepAnswer {
  return (
    isRecord(value) &&
    typeof value.questionId === 'string' &&
    typeof value.stepNumber === 'number' &&
    typeof value.answer === 'string' &&
    typeof value.updatedAtISO === 'string'
  )
}

/** Idempotent. Keeps the newer answer when two records map to one key. */
export function rekeyStepAnswers(answers: unknown): Record<string, StepAnswer> {
  if (!isRecord(answers)) return {}
  const next: Record<string, StepAnswer> = {}
  for (const value of Object.values(answers)) {
    if (!isStepAnswer(value)) continue
    const key = stepAnswerKey(value.stepNumber, value.questionId)
    const prev = next[key]
    if (!prev || prev.updatedAtISO < value.updatedAtISO) next[key] = value
  }
  return next
}
