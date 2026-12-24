import { format, subDays } from 'date-fns'
import { getCleanDays } from '@/lib/time'
import type { AnalyticsEvent, AnalyticsSettings, DailyCard, JournalEntry, Meeting, Profile, Streaks } from '@/store/types'

/**
 * Plain names for the event types the app records, as the member did them. Types from older versions keep a name so
 * their counts still read; anything else falls back to its type, made readable.
 */
export const EVENT_LABELS: Record<string, string> = {
  app_opened: 'Opened the app',
  morning_intention_set: 'Morning check-ins',
  midday_pulse_check_completed: 'Midday check-ins',
  evening_inventory_completed: 'Evening check-ins',
  journal_entry_created: 'Journal entries',
  journal_entry_voice_used: 'Spoke a journal entry',
  journal_entry_audio_recorded: 'Voice notes recorded',
  tool_used: 'Coping tools used',
  tool_outcome_recorded: 'Said how a coping tool went',
  ai_sponsor_chat_opened: 'Writing Helper chats opened',
  ai_sponsor_message_sent: 'Messages to the Writing Helper',
  ai_sponsor_message_received: 'Answers from the Writing Helper',
  ai_sponsor_feedback_positive: 'Writing Helper answers that helped',
  ai_sponsor_feedback_negative: 'Writing Helper answers that did not help',
  daily_challenge_completed: 'Daily challenges done',
  achievement_unlocked: 'Achievements',
  // Older versions.
  profile_created: 'Set up the app',
  daily_card_morning_completed: 'Morning check-ins',
  daily_card_evening_completed: 'Evening check-ins',
  step_answer_saved: 'Step answers saved',
  meeting_logged: 'Meetings logged',
  goal_created: 'Goals set',
  goal_completed: 'Goals finished',
  crisis_mode_activated: 'Crisis tools opened',
  emergency_contact_called: 'Emergency calls',
  milestone_celebrated: 'Milestones',
}

/**
 * Bookkeeping the app does for itself, not something the member did; kept in the export, left off the screen
 * (PRODUCT.md: no points or streak language in the UI).
 */
const NOT_LISTED: ReadonlySet<string> = new Set([
  'recovery_points_awarded',
  'recovery_reward_redeemed',
  'recovery_points_summary_exported',
  'streak_extended',
])

export function eventLabel(type: string): string {
  const known = EVENT_LABELS[type]
  if (known) return known
  const words = type.replace(/_/g, ' ').trim()
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Other'
}

export interface ActivityCount {
  type: string
  label: string
  count: number
}

/** What the member did, most first. Types that share a label (a renamed event) are added together. */
export function listActivities(events: Record<string, AnalyticsEvent>): ActivityCount[] {
  const byLabel = new Map<string, ActivityCount>()
  for (const event of Object.values(events)) {
    if (NOT_LISTED.has(event.type)) continue
    const label = eventLabel(event.type)
    const current = byLabel.get(label)
    if (current) current.count += 1
    else byLabel.set(label, { type: event.type, label, count: 1 })
  }
  return [...byLabel.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
}

export interface MetricsInput {
  analyticsEvents: Record<string, AnalyticsEvent>
  streaks: Streaks
  profile: Profile | undefined
  journalEntries: Record<string, JournalEntry>
  dailyCards: Record<string, DailyCard>
  meetings: Meeting[]
}

/** The summary that goes in the export file. */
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
  const eventsByType: Record<string, number> = {}
  for (const event of Object.values(input.analyticsEvents)) {
    eventsByType[event.type] = (eventsByType[event.type] ?? 0) + 1
  }

  const { journaling, dailyCards, meetings, stepWork } = input.streaks
  const activeStreaks = [journaling, dailyCards, meetings, stepWork].filter((streak) => streak.current > 0).length

  const sobrietyDays = getCleanDays(input.profile?.cleanDate) ?? 0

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

/** Event counts for the last `days` days, today included, keyed by local date (yyyy-MM-dd), oldest first. */
export function getDailyEventCounts(events: Record<string, AnalyticsEvent>, days: number, now: Date = new Date()) {
  const counts = new Map<string, number>()
  for (let offset = days - 1; offset >= 0; offset--) {
    counts.set(format(subDays(now, offset), 'yyyy-MM-dd'), 0)
  }
  for (const event of Object.values(events)) {
    const at = new Date(event.timestamp)
    if (Number.isNaN(at.getTime())) continue
    const key = format(at, 'yyyy-MM-dd')
    const current = counts.get(key)
    if (current !== undefined) counts.set(key, current + 1)
  }
  return [...counts.entries()].map(([day, count]) => ({ day, count }))
}

export function downloadAnalyticsExport(metrics: UsageMetrics, events: Record<string, AnalyticsEvent>, settings: AnalyticsSettings) {
  const payload = { metrics, events: Object.values(events), settings }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `analytics-export-${format(new Date(), 'yyyy-MM-dd')}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
