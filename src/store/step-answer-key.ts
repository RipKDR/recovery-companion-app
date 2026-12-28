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

// Each edit replaces the answers object. Scan it once, not once for every question on the shelf.
const roundsByBook = new WeakMap<Record<string, StepAnswer>, Map<string, RoundEntry[]>>()

export function questionAnswerEntries(answers: Record<string, StepAnswer>, stepNumber: number, questionId: string): readonly RoundEntry[] {
  let index = roundsByBook.get(answers)
  if (!index) {
    index = new Map()
    for (const [key, answer] of Object.entries(answers)) {
      const base = stepAnswerKey(answer.stepNumber, answer.questionId)
      const entries = index.get(base) ?? []
      entries.push({ key, round: answerRound(key, answer), answer })
      index.set(base, entries)
    }
    for (const entries of index.values()) {
      entries.sort((a, b) => a.round - b.round)
      // A later round with its words deleted is not begun: the answer before it is still the member's latest.
      while (entries.length > 1 && !entries.at(-1)!.answer.answer.trim()) entries.pop()
    }
    roundsByBook.set(answers, index)
  }
  return index.get(stepAnswerKey(stepNumber, questionId)) ?? []
}

/** Every answer to one question, first round first. */
export function questionAnswers(answers: Record<string, StepAnswer>, stepNumber: number, questionId: string): StepAnswer[] {
  return questionAnswerEntries(answers, stepNumber, questionId).map((entry) => entry.answer)
}

/** What the member sees and edits: the latest round. */
export function currentAnswer(answers: Record<string, StepAnswer>, stepNumber: number, questionId: string): StepAnswer | undefined {
  return questionAnswerEntries(answers, stepNumber, questionId).at(-1)?.answer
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
