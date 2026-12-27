import type { StepSignoff } from '../../lib/step-signoff.ts'

export interface StepQuestion {
  id: string
  prompt: string
  section?: string
  help?: string
}

export interface StepData {
  step: number
  title: string
  subtitle?: string
  overviewLabels?: string[]
  questions: StepQuestion[]
}

export interface StepSummary {
  number: number
  title: string
  /** Gone through with a sponsor: a first name and a date. */
  completed: boolean
  signoff?: StepSignoff
  /** 0 to 100. */
  progress: number
  /** Questions with an answer in their latest round. */
  answered: number
  /** Questions in the step; 0 until the content has loaded. */
  total: number
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isStepQuestion(value: unknown): value is StepQuestion {
  return isRecord(value) && typeof value.id === 'string' && typeof value.prompt === 'string'
}

/** Narrows content-loader JSON to the step shape this page renders. */
export function isStepData(value: unknown): value is StepData {
  return (
    isRecord(value) &&
    typeof value.title === 'string' &&
    Array.isArray(value.questions) &&
    value.questions.every(isStepQuestion)
  )
}

export const STEP_SHORT_TITLES: Record<number, string> = {
  1: 'We admitted we were powerless',
  2: 'Came to believe in a Power greater',
  3: 'Made a decision to turn our will',
  4: 'Made a searching and fearless inventory',
  5: 'Admitted to God, to ourselves, and to another',
  6: 'Were entirely ready to have God remove',
  7: 'Humbly asked Him to remove our shortcomings',
  8: 'Made a list of all persons we had harmed',
  9: 'Made direct amends to such people',
  10: 'Continued to take personal inventory',
  11: 'Sought through prayer and meditation',
  12: 'Having had a spiritual awakening',
}
