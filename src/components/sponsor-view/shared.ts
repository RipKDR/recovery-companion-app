import type { StepQuestion } from '@/components/steps/types'
import type { SnapshotAnswer, SponsorNotes } from '@/lib/sponsor-link/format'

export interface SponsorStep {
  number: number
  title: string
  /** Empty when the question file failed to load. Answers then show under "Other answers". */
  questions: StepQuestion[]
}

export type AnswerMap = ReadonlyMap<string, SnapshotAnswer>
export type SetNote = (key: string, text: string) => void

/** Question ids restart at q1 on every step, so the step number is part of the key. Round 1 keeps the old key. */
export function itemKey(stepNumber: number, questionId: string, round = 1): string {
  const base = `${stepNumber}:${questionId}`
  return round > 1 ? `${base}:r${round}` : base
}

export function stepNoteKey(stepNumber: number): string {
  return `${stepNumber}:step`
}

/** The key an answer is held under in the sponsor's page: one per round. */
export function answerMapKey(answer: Pick<SnapshotAnswer, 'stepNumber' | 'questionId' | 'round'>): string {
  return itemKey(answer.stepNumber, answer.questionId, answer.round && answer.round > 1 ? answer.round : 1)
}

export function roundOfKey(key: string): number {
  const match = /:r(\d+)$/.exec(key)
  return match ? Math.max(1, Number(match[1])) : 1
}

/** Every round of one question, first round first. */
export function questionRounds(
  answers: AnswerMap,
  stepNumber: number,
  questionId: string,
): { key: string; round: number; answer: SnapshotAnswer }[] {
  const base = `${stepNumber}:${questionId}`
  return [...answers.entries()]
    .filter(([key]) => key === base || key.startsWith(`${base}:r`))
    .map(([key, answer]) => ({
      key,
      round: answer.round && answer.round > 1 ? answer.round : roundOfKey(key),
      answer,
    }))
    .sort((a, b) => a.round - b.round)
}

export function answeredCount(step: SponsorStep, answers: AnswerMap): number {
  const ids = new Set<string>()
  for (const answer of answers.values()) {
    if (answer.stepNumber === step.number) ids.add(answer.questionId)
  }
  return step.questions.filter((question) => ids.has(question.id)).length
}

/** Notes on this step's questions, question order then round order. */
export function questionNoteEntries(
  step: SponsorStep,
  notes: SponsorNotes,
): { question: StepQuestion; index: number; key: string; round: number }[] {
  const entries: { question: StepQuestion; index: number; key: string; round: number }[] = []
  step.questions.forEach((question, index) => {
    const base = `${step.number}:${question.id}`
    Object.keys(notes)
      .filter((key) => key === base || key.startsWith(`${base}:r`))
      .map((key) => ({ key, round: roundOfKey(key) }))
      .sort((a, b) => a.round - b.round)
      .forEach(({ key, round }) => entries.push({ question, index, key, round }))
  })
  return entries
}

/** Answers and notes whose question id is not in the loaded question file. */
export function unknownKeys(step: SponsorStep, keys: Iterable<string>): string[] {
  const known = new Set(step.questions.map((question) => question.id))
  const prefix = `${step.number}:`
  return [...keys].filter((key) => {
    if (!key.startsWith(prefix)) return false
    const rest = key.slice(prefix.length)
    if (rest === 'step') return false
    const [questionId, roundPart] = rest.split(':')
    if (questionId && known.has(questionId) && (roundPart === undefined || /^r\d+$/.test(roundPart))) return false
    return true
  })
}

/** The sponsor view's shared looks: the same graphite language as the member's app. */
export const LABEL = 'text-[0.8125rem] font-semibold text-muted-foreground'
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
