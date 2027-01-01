// What the Writing Helper is about to send, on a morning east of Greenwich, when UTC is still on yesterday.
// The device clock is pinned to UTC so only the member's time zone can give the right days.
process.env.TZ = 'UTC'

import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { buildContextWindow, getCurrentWeekRange } from '../src/components/ai-sponsor/context.ts'
import type { CopilotSettings, DailyCard } from '../src/store/types.ts'

const timeZone = 'Australia/Melbourne'
// Friday 1 January 2027, 8am in Melbourne (31 December in UTC).
mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-01T08:00:00+11:00') })

const card = (date: string, craving: number): DailyCard =>
  ({ id: date, date, middayPulseCheck: { craving, timestampISO: new Date().toISOString() } }) as DailyCard
const dailyCards = { '2026-12-31': card('2026-12-31', 2), '2027-01-01': card('2027-01-01', 9) }

const context = buildContextWindow(
  { includeDailyCards: true } as CopilotSettings,
  { stepAnswers: {}, journalEntries: {}, dailyCards, timeZone },
)
assert.deepEqual(context.recentCravingsTrend, [2, 9], "today's check-in is sent, oldest first")
assert.deepEqual(getCurrentWeekRange(timeZone), { start: '2026-12-27', end: '2027-01-02' }, 'Sunday to Saturday')

console.log("PASS Writing Helper context uses the member's own days")
