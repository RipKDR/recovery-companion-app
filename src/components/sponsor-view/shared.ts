import type { StepQuestion } from '@/components/steps/types'
import type { SnapshotAnswer } from '@/lib/sponsor-link/format'

export interface SponsorStep {
  number: number
  title: string
  /** Empty when the question file failed to load. Answers then show under "Other answers". */
  questions: StepQuestion[]
}

export type AnswerMap = ReadonlyMap<string, SnapshotAnswer>
export type SetNote = (key: string, text: string) => void

/** Question ids restart at q1 on every step, so the step number is part of the key. */
export function itemKey(stepNumber: number, questionId: string): string {
  return `${stepNumber}:${questionId}`
}

export function stepNoteKey(stepNumber: number): string {
  return `${stepNumber}:step`
}

export function answeredCount(step: SponsorStep, answers: AnswerMap): number {
  return step.questions.filter((question) => answers.has(itemKey(step.number, question.id))).length
}

/** Answers and notes whose question id is not in the loaded question file. */
export function unknownKeys(step: SponsorStep, keys: Iterable<string>): string[] {
  const known = new Set(step.questions.map((question) => itemKey(step.number, question.id)))
  known.add(stepNoteKey(step.number))
  const prefix = `${step.number}:`
  return [...keys].filter((key) => key.startsWith(prefix) && !known.has(key))
}
