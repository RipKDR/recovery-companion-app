import type { AnalyticsEvent, AnalyticsSettings, DailyCard, JournalEntry, Meeting, Profile, Streaks } from '@/store/types'

/** Event types the metrics count, with their display labels (order matters for ties in the breakdown). */
export const EVENT_LABELS: Record<string, string> = {
  app_opened: 'App Sessions',
  profile_created: 'Profile Created',
  journal_entry_created: 'Journal Entries',
  journal_entry_voice_used: 'Voice Transcription',
  journal_entry_audio_recorded: 'Audio Recordings',
  daily_card_morning_completed: 'Morning Cards',
  daily_card_evening_completed: 'Evening Cards',
  step_answer_saved: 'Step Answers',
  meeting_logged: 'Meetings',
  goal_created: 'Goals Created',
  goal_completed: 'Goals Completed',
  crisis_mode_activated: 'Crisis Mode',
  emergency_contact_called: 'Emergency Calls',
  achievement_unlocked: 'Achievements',
  milestone_celebrated: 'Milestones',
  daily_challenge_completed: 'Challenges',
  streak_extended: 'Streaks Extended',
  recovery_points_awarded: 'Points Awarded',
  recovery_reward_redeemed: 'Rewards Redeemed',
  recovery_points_summary_exported: 'Reward Summary Exports',
}

export interface MetricsInput {
  analyticsEvents: Record<string, AnalyticsEvent>
  streaks: Streaks
  profile: Profile | undefined
  journalEntries: Record<string, JournalEntry>
  dailyCards: Record<string, DailyCard>
  meetings: Meeting[]
}

export interface UsageMetrics {
  totalEvents: number
  eventsByType: Record<string, number>
  activeStreaks: number
  totalJournalEntries: number
  totalMeetings: number
  totalGoals: number
  sobrietyDays: number
  lastActivityDate: string
}

export function calculateMetrics(input: MetricsInput): UsageMetrics {
  const eventsByType: Record<string, number> = Object.fromEntries(Object.keys(EVENT_LABELS).map((type) => [type, 0]))
  for (const event of Object.values(input.analyticsEvents)) {
    if (event.type in eventsByType) eventsByType[event.type]++
  }

  const { journaling, dailyCards, meetings, stepWork } = input.streaks
  const activeStreaks = [journaling, dailyCards, meetings, stepWork].filter((streak) => streak.current > 0).length

  let sobrietyDays = 0
  if (input.profile?.cleanDate) {
    const elapsedMs = Math.abs(Date.now() - new Date(input.profile.cleanDate).getTime())
    sobrietyDays = Math.floor(elapsedMs / (1000 * 60 * 60 * 24))
  }

  const activityDates = [
    ...Object.values(input.journalEntries).map((entry) => entry.date),
    ...Object.values(input.dailyCards).map((card) => card.date),
    ...input.meetings.map((meeting) => meeting.date),
  ]

  return {
    totalEvents: Object.keys(input.analyticsEvents).length,
    eventsByType,
    activeStreaks,
    totalJournalEntries: Object.keys(input.journalEntries).length,
    totalMeetings: input.meetings.length,
    // The store has no goals collection; the original counted `state.goals || {}`, which is always empty.
    totalGoals: 0,
    sobrietyDays,
    lastActivityDate: activityDates.length > 0 ? activityDates.sort().reverse()[0] : new Date().toISOString(),
  }
}

/** Event counts keyed by UTC date (YYYY-MM-DD) for the last `days` days, today included. */
export function getDailyEventCounts(events: Record<string, AnalyticsEvent>, days: number): Record<string, number> {
  const counts: Record<string, number> = {}
  const now = new Date()
  for (let offset = 0; offset < days; offset++) {
    const day = new Date(now)
    day.setDate(day.getDate() - offset)
    counts[day.toISOString().split('T')[0]] = 0
  }
  for (const event of Object.values(events)) {
    const dateKey = event.timestamp.split('T')[0]
    if (dateKey in counts) counts[dateKey]++
  }
  return counts
}

export function downloadAnalyticsExport(metrics: UsageMetrics, events: Record<string, AnalyticsEvent>, settings: AnalyticsSettings) {
  const payload = { metrics, events: Object.values(events), settings }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `analytics-export-${new Date().toISOString().split('T')[0]}.json`
  link.click()
  URL.revokeObjectURL(url)
}
