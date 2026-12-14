import type {
  DailyCard,
  InterventionActionType,
  JITAIRule,
  JournalEntry,
  Meeting,
  RecoveryScene,
  RiskSignal,
  RiskSignalInputs,
  RiskSignalType,
  SceneUsage,
  SuggestionContext,
} from '@/store/types'

const DAY_MS = 1000 * 60 * 60 * 24

export interface RiskDetectionInput {
  dailyCards: Record<string, DailyCard>
  journalEntries: Record<string, JournalEntry>
  meetings: Meeting[]
  recoveryScenes: Record<string, RecoveryScene>
  sceneUsages: Record<string, SceneUsage>
  jitaiRules: Record<string, JITAIRule>
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function signalId(): string {
  return `signal_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

/** 0-100 severity from cravings (40), low mood (30), meeting gap (20) and scene activations (10). */
export function calculateSeverity(
  cravings: number[],
  moods: number[],
  meetingGapDays: number,
  sceneActivations: number,
): number {
  let score = 0
  if (cravings.length > 0) score += Math.min(40, (average(cravings) / 10) * 40)
  if (moods.length > 0) score += Math.min(30, ((6 - average(moods)) / 5) * 30)
  score += Math.min(20, (meetingGapDays / 7) * 20)
  score += Math.min(10, (sceneActivations / 3) * 10)
  return Math.round(Math.min(100, Math.max(0, score)))
}

/**
 * Severity of the high-cravings signal on its own scale: three or more strong cravings (7 and up) in three days is
 * serious by itself, so it starts at 70, the line where Home opens the suggestions, and reaches 100 at 10 out of 10.
 */
export function cravingSeverity(averageCraving: number): number {
  const clamped = Math.min(10, Math.max(7, averageCraving))
  return Math.round(70 + ((clamped - 7) / 3) * 30)
}

function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm
}

export function getRiskSignalExplanation(type: RiskSignalType | string, inputs: RiskSignalInputs): string {
  switch (type) {
    case 'high-cravings': {
      const days = inputs.days || 0
      return `Cravings have been high (${(inputs.avgCraving || 0).toFixed(1)} out of 10) in ${days} ${plural(days, 'check-in', 'check-ins')} over the last three days.`
    }
    case 'low-mood': {
      const days = inputs.days || 0
      return `Your mood has been low (${(inputs.avgMood || 0).toFixed(1)} out of 5) for ${days} ${plural(days, 'day', 'days')} running.`
    }
    case 'skipped-meetings': {
      const gapDays = inputs.gapDays || 0
      return `It's been ${gapDays} ${plural(gapDays, 'day', 'days')} since your last meeting.`
    }
    case 'isolation': {
      const days = inputs.days || 0
      return `You haven't written in your journal for ${days} ${plural(days, 'day', 'days')}.`
    }
    case 'trigger-scene': {
      const count = inputs.activationCount || 0
      return `You've opened a recovery scene ${count} ${plural(count, 'time', 'times')} lately.`
    }
    case 'custom':
      return inputs.explanation || 'A pattern you set up has come up.'
    default:
      return 'Something in your check-ins is worth a look.'
  }
}

function pulseValuesSince(dailyCards: Record<string, DailyCard>, since: Date, field: 'craving' | 'mood'): number[] {
  const values: number[] = []
  Object.values(dailyCards).forEach((card) => {
    const pulse = card.middayPulseCheck
    if (pulse?.timestampISO && new Date(pulse.timestampISO) >= since) values.push(pulse[field])
  })
  return values
}

function daysSinceLatestMeeting(meetings: Meeting[], now: Date): number {
  const sorted = [...meetings].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  return Math.floor((now.getTime() - new Date(sorted[0].date).getTime()) / DAY_MS)
}

export function evaluateJITAIRule(rule: JITAIRule, input: RiskDetectionInput): boolean {
  if (!rule.enabled) return false
  const { condition } = rule
  const now = new Date()
  const windowStart = new Date(now)
  windowStart.setDate(windowStart.getDate() - condition.windowDays)

  switch (condition.type) {
    case 'craving-threshold': {
      const cravings = pulseValuesSince(input.dailyCards, windowStart, 'craving')
      if (cravings.length === 0) return false
      const averageCraving = average(cravings)
      switch (condition.operator) {
        case 'greater-than':
          return averageCraving >= condition.threshold
        case 'less-than':
          return averageCraving < condition.threshold
        case 'equals':
          return Math.abs(averageCraving - condition.threshold) < 0.5
        default:
          return false
      }
    }
    case 'mood-trend': {
      const moods = pulseValuesSince(input.dailyCards, windowStart, 'mood')
      if (moods.length < 2) return false
      const middle = Math.floor(moods.length / 2)
      switch (condition.operator) {
        case 'trending-down':
          return average(moods.slice(middle)) < average(moods.slice(0, middle)) - 0.5
        case 'trending-up':
          return average(moods.slice(middle)) > average(moods.slice(0, middle)) + 0.5
        case 'less-than':
          return average(moods) <= condition.threshold
        default:
          return false
      }
    }
    case 'meeting-gap': {
      if (input.meetings.length === 0) {
        return Math.floor((now.getTime() - windowStart.getTime()) / 864e5) >= condition.threshold
      }
      const gapDays = daysSinceLatestMeeting(input.meetings, now)
      return condition.operator === 'greater-than' ? gapDays >= condition.threshold : false
    }
    case 'scene-usage': {
      const recent = Object.values(input.sceneUsages).filter((usage) => new Date(usage.activatedAtISO) >= windowStart)
      return condition.operator === 'greater-than' ? recent.length >= condition.threshold : false
    }
    default:
      return false
  }
}

export function detectRiskSignals(input: RiskDetectionInput): RiskSignal[] {
  const signals: RiskSignal[] = []
  const detectedAtISO = new Date().toISOString()
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
  const threeDaysAgo = new Date()
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3)

  const push = (
    type: RiskSignalType,
    severity: number,
    inputs: RiskSignalInputs,
    suggestedActions: InterventionActionType[],
  ) => signals.push({ id: signalId(), type, severity, detectedAtISO, inputs, suggestedActions })

  const recentCravings = pulseValuesSince(input.dailyCards, threeDaysAgo, 'craving')
  if (recentCravings.length >= 3) {
    const high = recentCravings.filter((craving) => craving >= 7)
    if (high.length >= 3) {
      const averageCraving = average(high)
      push('high-cravings', cravingSeverity(averageCraving), { days: high.length, avgCraving: averageCraving }, [
        'show-safety-plan',
        'suggest-meeting',
        'suggest-tool',
      ])
    }
  }

  const recentMoods = pulseValuesSince(input.dailyCards, threeDaysAgo, 'mood')
  if (recentMoods.length >= 3) {
    const low = recentMoods.filter((mood) => mood <= 2)
    if (low.length >= 3) {
      const averageMood = average(low)
      push('low-mood', calculateSeverity([], [averageMood], 0, 0), { days: low.length, avgMood: averageMood }, [
        'show-safety-plan',
        'suggest-meeting',
        'suggest-tool',
      ])
    }
  }

  if (input.meetings.length > 0) {
    const gapDays = daysSinceLatestMeeting(input.meetings, new Date())
    if (gapDays >= 7) push('skipped-meetings', calculateSeverity([], [], gapDays, 0), { gapDays }, ['suggest-meeting'])
  }

  const recentJournals = Object.values(input.journalEntries).filter((entry) => new Date(entry.date) >= threeDaysAgo)
  if (recentJournals.length === 0) {
    push(
      'isolation',
      Math.min(calculateSeverity([], [], 0, 0) + 20, 100),
      { days: Math.floor((new Date().getTime() - threeDaysAgo.getTime()) / DAY_MS) },
      ['suggest-tool'],
    )
  }

  const recentScenes = Object.values(input.sceneUsages).filter((usage) => new Date(usage.activatedAtISO) >= sevenDaysAgo)
  if (recentScenes.length >= 3) {
    push('trigger-scene', calculateSeverity([], [], 0, recentScenes.length), { activationCount: recentScenes.length }, [
      'open-scene',
    ])
  }

  for (const rule of Object.values(input.jitaiRules).filter((candidate) => candidate.enabled)) {
    if (!evaluateJITAIRule(rule, input)) continue
    push(
      'custom',
      Math.min(calculateSeverity([], [], 0, 0) + rule.action.priority * 10, 100),
      { ruleId: rule.id, explanation: rule.explanation },
      [rule.action.type],
    )
  }

  return signals
}

/** Enabled rules' action types, most effective first, de-duplicated. */
export function getPersonalizedSuggestions(_context: SuggestionContext, rules: JITAIRule[]): InterventionActionType[] {
  const sorted = rules
    .filter((rule) => rule.enabled)
    .sort((a, b) => (b.effectivenessScore ?? 0) - (a.effectivenessScore ?? 0))
  const actions: InterventionActionType[] = []
  const seen = new Set<InterventionActionType>()
  for (const rule of sorted) {
    if (!seen.has(rule.action.type)) {
      actions.push(rule.action.type)
      seen.add(rule.action.type)
    }
  }
  return actions.length === 0 ? ['show-safety-plan', 'suggest-meeting'] : actions
}
