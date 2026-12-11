import assert from 'node:assert/strict'
import { checkSobrietyMilestone, daysSince } from '../src/lib/achievements.ts'
import {
  buildCleanDateISO,
  cleanDateInputValue,
  formatDateTime,
  getCleanDays,
  parseCleanDate,
  sanitizeCleanDateISO,
} from '../src/lib/time.ts'

// Exact reproduction of the 2026-12-12 bug: a far-future cleanDate ("2928-07-23T00:00:00.000Z")
// previously produced -329307 in CleanTimeCard and +329307 (via Math.abs) in daysSince/milestones.
const now = new Date('2026-12-12T06:53:00+11:00') // 2026-12-11T19:53:00.000Z
const nowMs = now.getTime()
const farFuture = '2928-07-23T00:00:00.000Z'

assert.equal(parseCleanDate(farFuture, nowMs), null)
assert.equal(getCleanDays(farFuture, nowMs), null)
assert.equal(daysSince(farFuture, nowMs), 0)
assert.equal(checkSobrietyMilestone(farFuture, {}, nowMs), null)

// Invalid and out-of-range dates never produce NaN, negative days, or format crashes.
for (const bad of ['', 'not-a-date', '20260-07-23T00:00:00.000Z', '1899-12-31T00:00:00.000Z', '2026-02-31']) {
  assert.equal(parseCleanDate(bad, nowMs), null, `expected null for ${bad}`)
  assert.equal(getCleanDays(bad, nowMs), null, `expected null days for ${bad}`)
  assert.equal(daysSince(bad, nowMs), 0, `expected 0 daysSince for ${bad}`)
}
assert.equal(formatDateTime('not-a-date'), 'Invalid date')

// Valid past dates compute exact floored elapsed 24h days.
assert.equal(getCleanDays('2026-12-11T19:53:00.000Z', nowMs), 0)
assert.equal(getCleanDays('2026-12-04T19:53:00.000Z', nowMs), 7)
assert.equal(daysSince('2026-11-11T19:53:00.000Z', nowMs), 30)
assert.equal(checkSobrietyMilestone('2026-11-11T19:53:00.000Z', {}, nowMs)?.id, 'sobriety-30d')

// Input builder rejects future calendar days, non-4-digit years, and rollover dates.
assert.equal(buildCleanDateISO('2928-07-23', '00:00', 'Australia/Melbourne', now), null)
assert.equal(buildCleanDateISO('2026-12-13', '00:00', 'Australia/Melbourne', now), null)
assert.equal(buildCleanDateISO('1850-01-01', '00:00', 'Australia/Melbourne', now), null)
assert.equal(buildCleanDateISO('2026-02-29', '00:00', 'Australia/Melbourne', now), null)

// Timezone-aware local date input: on 2026-12-12 06:53 AEDT (when UTC is still 2026-12-11 19:53Z),
// picking today's local date "2026-12-12" at "06:00" yields a valid past timestamp (0 days clean), not -1.
const builtToday = buildCleanDateISO('2026-12-12', '06:00', 'Australia/Melbourne', now)
assert.ok(builtToday, 'expected today in Australia/Melbourne to be accepted')
assert.equal(getCleanDays(builtToday, nowMs), 0)
assert.equal(cleanDateInputValue(builtToday, 'Australia/Melbourne'), '2026-12-12')

// If today's date is paired with a later wall-clock time (e.g. preserving a 21:00 time during Edit Profile),
// buildCleanDateISO clamps to `now` so cleanDate is never stored in the future.
const clampedToday = buildCleanDateISO('2026-12-12', '21:00', 'Australia/Melbourne', now)
assert.equal(clampedToday, now.toISOString())
assert.equal(getCleanDays(clampedToday, nowMs), 0)

// Stored-state sanitizer preserves valid past cleanDate and clamps invalid/future dates to fallback ISO.
const validPast = '2026-06-01T00:00:00.000Z'
assert.equal(sanitizeCleanDateISO(validPast, now), validPast)
assert.equal(sanitizeCleanDateISO(farFuture, now), now.toISOString())
assert.equal(sanitizeCleanDateISO('garbage', now), now.toISOString())

console.log('clean-time self-check ok')
