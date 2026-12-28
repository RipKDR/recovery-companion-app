import assert from 'node:assert/strict'
import { earnedKeytags, keytagToPickUp, nextKeytag, pickupId, ringKeytags } from '../src/components/home/keytags.ts'
import { daysSince } from '../src/lib/achievements.ts'
import {
  buildCleanDateISO,
  cleanDateInputValue,
  cleanTimeInputValue,
  getTodayDateKey,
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

// Keytag pickups: the newest earned tag drops onto the ring once; tags under it are already there.
const thirtyDays = parseCleanDate('2026-11-11T19:53:00.000Z', nowMs)
assert.ok(thirtyDays)
const thirtyTag = keytagToPickUp(thirtyDays, now, {})
assert.equal(thirtyTag?.id, '30d')
assert.ok(thirtyTag)
assert.equal(keytagToPickUp(thirtyDays, now, { [pickupId(thirtyTag)]: { id: pickupId(thirtyTag) } }), null)
assert.equal(nextKeytag(thirtyDays, now)?.tag.id, '60d')
// A member who arrives with a year clean picks up the one-year tag only, not every tag below it.
const aYear = parseCleanDate('2025-12-01T00:00:00.000Z', nowMs)
assert.ok(aYear)
assert.equal(keytagToPickUp(aYear, now, {})?.id, '1y')
// Day 0 (a clean date set today) picks up the welcome tag.
const today = parseCleanDate('2026-12-11T19:00:00.000Z', nowMs)
assert.ok(today)
assert.equal(keytagToPickUp(today, now, {})?.id, 'welcome')
// Three years: the newest multi-year tag.
const threeYears = parseCleanDate('2023-12-01T00:00:00.000Z', nowMs)
assert.ok(threeYears)
assert.equal(keytagToPickUp(threeYears, now, {})?.id, '3y')
const kept = Object.fromEntries(earnedKeytags(threeYears, now).map(tag => [`kept-keytag-${tag.id}`, {}]))
const restarted = ringKeytags(earnedKeytags(thirtyDays, now), { ...kept, 'kept-keytag-NaNy': {}, 'keytag-10y': {} })
assert.deepEqual(restarted.map(tag => tag.id), ['60d', '90d', '6m', '9m', '1y', '18m', '2y', '3y', 'welcome', '30d'])
assert.equal(keytagToPickUp(thirtyDays, now, kept)?.id, '30d')
const many = Object.fromEntries([2, 3, 4, 5, 6, 7].map(year => [`kept-keytag-${year}y`, {}]))
const seven = earnedKeytags(new Date('2019-12-01T00:00:00Z'), now)
assert.deepEqual(ringKeytags(seven, many).slice(0, 3).map(tag => tag.id), ['2y', '3y', '4y'])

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
// Leaving "Time, if known" blank uses midnight, the same as the old default value.
assert.equal(buildCleanDateISO('2026-12-12', '', 'Australia/Melbourne', now), buildCleanDateISO('2026-12-12', '00:00', 'Australia/Melbourne', now))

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

const melbourne = 'Australia/Melbourne'
assert.equal(getTodayDateKey(melbourne, new Date('2026-12-12T12:59:59Z')), '2026-12-12')
assert.equal(getTodayDateKey(melbourne, new Date('2026-12-12T13:00:00Z')), '2026-12-13')
assert.equal(buildCleanDateISO('2026-10-04', '02:30', melbourne, now), null)
assert.equal(buildCleanDateISO('2026-10-04', '01:59', melbourne, now), '2026-10-03T15:59:00.000Z')
assert.equal(buildCleanDateISO('2026-10-04', '03:00', melbourne, now), '2026-10-03T16:00:00.000Z')
const repeated = buildCleanDateISO('2026-04-05', '02:30', melbourne, now)
assert.equal(cleanTimeInputValue(repeated, melbourne, now), '02:30')
assert.equal(cleanDateInputValue(repeated, melbourne, now), '2026-04-05')
console.log('clean-time self-check ok: Melbourne midnight, DST gap and repeated hour')
