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

/** The sponsor view's shared looks: the same graphite language as the member's app. */
export const LABEL = 'font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground'
export const AREA =
  'block min-h-24 w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base leading-relaxed text-foreground [field-sizing:content] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'
export const PRIMARY =
  'flex min-h-12 w-full items-center justify-center rounded-full bg-foreground px-6 text-base font-semibold text-background transition-[opacity,transform] duration-150 active:scale-[0.98] disabled:opacity-35 disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
export const QUIET =
  'flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground/[0.07] px-5 text-[0.9375rem] font-semibold text-foreground transition-[background-color,transform,opacity] duration-150 hover:bg-foreground/[0.11] active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
export const PILL =
  'flex min-h-11 items-center rounded-full bg-foreground/[0.06] px-4 text-sm font-medium text-foreground transition-[background-color,transform,opacity] duration-150 hover:bg-foreground/[0.1] active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
export const TEXT_LINK =
  'inline-flex min-h-11 items-center text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
