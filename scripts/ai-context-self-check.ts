// What the Writing Helper is about to send, just after midnight, when most of the world is still on yesterday.
// The device clock is pinned to UTC and the member's zone is not the app's default, so only their own zone can pass.
process.env.TZ = 'UTC'

import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { buildContextWindow, getCurrentWeekRange } from '../src/components/ai-sponsor/context.ts'
import type { CopilotSettings, DailyCard } from '../src/store/types.ts'

const timeZone = 'Pacific/Auckland'
// 00:30 on Friday 1 January 2027 there: still 31 December in Melbourne (the default) and in UTC.
mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-01T00:30:00+13:00') })

const card = (date: string, craving: number): DailyCard =>
  ({ id: date, date, middayPulseCheck: { craving, timestampISO: new Date().toISOString() } }) as DailyCard
const dailyCards = { '2026-12-31': card('2026-12-31', 2), '2027-01-01': card('2027-01-01', 9) }

const context = buildContextWindow(
  { includeDailyCards: true } as CopilotSettings,
  { stepAnswers: {}, journalEntries: {}, dailyCards, timeZone },
)
assert.deepEqual(context.recentCravingsTrend, [2, 9], "today's check-in is sent, oldest first")

// 00:30 on Sunday there: a new week has begun, while it is still Saturday in Melbourne and in UTC.
mock.timers.setTime(Date.parse('2027-01-03T00:30:00+13:00'))
assert.deepEqual(getCurrentWeekRange(timeZone), { start: '2027-01-03', end: '2027-01-09' }, 'Sunday to Saturday')

console.log("PASS Writing Helper context uses the member's own days")
