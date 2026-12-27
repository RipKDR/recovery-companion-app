import type { StepAnswer } from './types'

/** Store key. Question ids restart at q1 on every step, so questionId alone collides. Round 1 keeps the old key. */
export function stepAnswerKey(stepNumber: number, questionId: string, round = 1): string {
  const base = `${stepNumber}:${questionId}`
  return round > 1 ? `${base}:r${round}` : base
}

/** The round an answer belongs to. Round 1 answers have no field and no key suffix. */
export function answerRound(key: string, answer: Pick<StepAnswer, 'round'> = {}): number {
  if (typeof answer.round === 'number' && Number.isInteger(answer.round) && answer.round > 1) return answer.round
  const match = /:r(\d+)$/.exec(key)
  return match ? Math.max(1, Number(match[1])) : 1
}

export interface RoundEntry {
  key: string
  round: number
  answer: StepAnswer
}

/** Every answer to one question with its key and round, first round first. */
export function questionAnswerEntries(answers: Record<string, StepAnswer>, stepNumber: number, questionId: string): RoundEntry[] {
  const base = `${stepNumber}:${questionId}`
  return Object.entries(answers)
    .filter(([key]) => key === base || key.startsWith(`${base}:r`))
    .map(([key, answer]) => ({ key, round: answerRound(key, answer), answer }))
    .sort((a, b) => a.round - b.round)
}

/** Every answer to one question, first round first. */
export function questionAnswers(answers: Record<string, StepAnswer>, stepNumber: number, questionId: string): StepAnswer[] {
  return questionAnswerEntries(answers, stepNumber, questionId).map((entry) => entry.answer)
}

/** What the member sees and edits: the latest round. */
export function currentAnswer(answers: Record<string, StepAnswer>, stepNumber: number, questionId: string): StepAnswer | undefined {
  return questionAnswers(answers, stepNumber, questionId).at(-1)
}

export function nextRoundNumber(answers: Record<string, StepAnswer>, stepNumber: number, questionId: string): number {
  const all = questionAnswerEntries(answers, stepNumber, questionId)
  if (all.length === 0) return 1
  return all[all.length - 1]!.round + 1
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
    typeof value.updatedAtISO === 'string' &&
    (value.round === undefined || (typeof value.round === 'number' && Number.isInteger(value.round) && value.round >= 1)) &&
    (value.questionText === undefined || typeof value.questionText === 'string')
  )
}

/** Idempotent. Keeps the newer answer when two records map to one key, and each round keeps its own key. */
export function rekeyStepAnswers(answers: unknown): Record<string, StepAnswer> {
  if (!isRecord(answers)) return {}
  const next: Record<string, StepAnswer> = {}
  for (const value of Object.values(answers)) {
    if (!isStepAnswer(value)) continue
    const key = stepAnswerKey(value.stepNumber, value.questionId, answerRound('', value))
    const prev = next[key]
    if (!prev || prev.updatedAtISO < value.updatedAtISO) next[key] = value
  }
  return next
}
