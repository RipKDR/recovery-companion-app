import assert from 'node:assert/strict'
import { rekeyStepAnswers, stepAnswerKey } from '../src/store/step-answer-key.ts'
import { open, seal } from '../src/lib/sponsor-link/crypto.ts'
import {
  bytesToBase64Url,
  deriveLinkId,
  isSnapshotV1,
  parseLinkFragment,
  readSponsorLink,
} from '../src/lib/sponsor-link/format.ts'

const step1 = { questionId: 'q1', stepNumber: 1, answer: 'one', updatedAtISO: '2026-01-01T00:00:00.000Z' }
const step2 = { questionId: 'q1', stepNumber: 2, answer: 'two', updatedAtISO: '2026-01-02T00:00:00.000Z' }
const saved: Record<string, typeof step1> = {}
saved[stepAnswerKey(step1.stepNumber, step1.questionId)] = step1
saved[stepAnswerKey(step2.stepNumber, step2.questionId)] = step2
assert.equal(saved['1:q1']?.answer, 'one')
assert.equal(saved['2:q1']?.answer, 'two')

const migrated = rekeyStepAnswers({ q1: step1 })
assert.equal(migrated['1:q1']?.answer, 'one')
assert.equal(migrated.q1, undefined)

const newer = { ...step1, answer: 'newer', updatedAtISO: '2026-02-01T00:00:00.000Z' }
const collision = rekeyStepAnswers({ q1: step1, '1:q1': newer })
assert.equal(collision['1:q1']?.answer, 'newer')

const token = new Uint8Array(32).fill(7)
const key = new Uint8Array(32).fill(9)
const id = await deriveLinkId(token)
assert.equal(id.length, 22)
const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', token))
assert.equal(id, bytesToBase64Url(digest.slice(0, 16)))

const snapshot = {
  v: 1 as const,
  publishedAtISO: '2026-12-12T00:00:00.000Z',
  lastActivityISO: step1.updatedAtISO,
  memberName: 'Alex',
  answers: [step1],
}
const blob = await seal(key, id, snapshot)
assert.equal(blob[0], 1)
assert.equal(blob.length > 29, true)
const opened = await open(key, id, blob)
assert.equal(opened.ok, true)
if (opened.ok) assert.equal(opened.snapshot.answers[0]?.answer, 'one')

const otherId = await deriveLinkId(new Uint8Array(32).fill(8))
const wrongId = await open(key, otherId, blob)
assert.equal(wrongId.ok, false)
if (!wrongId.ok) assert.equal(wrongId.reason, 'auth')

const tampered = new Uint8Array(blob)
tampered[tampered.length - 1] ^= 0xff
const badAuth = await open(key, id, tampered)
assert.equal(badAuth.ok, false)
if (!badAuth.ok) assert.equal(badAuth.reason, 'auth')

const badVersion = new Uint8Array(blob)
badVersion[0] = 2
const badFormat = await open(key, id, badVersion)
assert.equal(badFormat.ok, false)
if (!badFormat.ok) assert.equal(badFormat.reason, 'format')

assert.equal(isSnapshotV1({ ...snapshot, v: 2 }), false)
const keyText = bytesToBase64Url(key)
assert.equal(parseLinkFragment(`#1.${id}.${keyText}`)?.id, id)
assert.equal(parseLinkFragment('#0.aa.bb'), null)
assert.equal(readSponsorLink({ id, key: keyText, writeToken: bytesToBase64Url(token), createdAtISO: '2026-12-12T00:00:00.000Z' })?.id, id)
assert.equal(readSponsorLink({ id: 'short', key: keyText, writeToken: keyText, createdAtISO: 'x' }), undefined)

console.log('sponsor-link self-check ok')

// ponytail: appended checks, pure helpers only
const { answersFingerprint, sendDelayMs } = await import('../src/lib/sponsor-link/format.ts')
assert.equal(answersFingerprint([step1, { ...step2, answer: '  ' }]), '1:2026-01-01T00:00:00.000Z:3')
assert.notEqual(answersFingerprint([step1]), answersFingerprint([newer]))
assert.equal(sendDelayMs(9_000_000, 9_000_000, 0, 0), 20_000)
assert.equal(sendDelayMs(9_000_000, 0, 9_000_000, 0), 300_000)
assert.equal(sendDelayMs(9_000_000, 0, 0, 9_030_000), 30_000)
assert.equal(sendDelayMs(9_000_000, 0, 0, 0), 0)
const { isInAppBrowser, isNotesBackupV1, mergeNotes } = await import('../src/lib/sponsor-link/format.ts')
const oldNote = { text: 'old', updatedAtISO: '2026-01-01T00:00:00.000Z' }
const newNote = { text: 'new', updatedAtISO: '2026-02-01T00:00:00.000Z' }
assert.deepEqual(mergeNotes({ '1:q1': newNote, '1:q2': oldNote }, { '1:q1': oldNote, '1:q3': oldNote }), {
  '1:q1': newNote,
  '1:q2': oldNote,
  '1:q3': oldNote,
})
assert.equal(isNotesBackupV1({ v: 1, kind: 'sponsor-notes', exportedAtISO: 'x', notes: { a: oldNote } }), true)
assert.equal(isNotesBackupV1({ v: 1, kind: 'sponsor-notes', notes: { a: { text: 1 } } }), false)
assert.equal(isInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 300'), true)
assert.equal(isInAppBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'), false)
assert.equal(isInAppBrowser('Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36'), false)
assert.equal(
  isInAppBrowser(
    'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36 WhatsApp/2.24.20.0',
  ),
  true,
)
assert.equal(
  isInAppBrowser(
    'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36 Telegram-Android/11.1.0',
  ),
  true,
)
assert.equal(
  isInAppBrowser(
    'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36 [FB_IAB/MESSENGER;FBAV/470.0.0.0]',
  ),
  true,
)
console.log('sponsor-link publisher and notes checks ok')

const { sponsorShareMessage, sponsorShareTargets } = await import('../src/lib/sponsor-link/share.ts')
const shareUrl =
  'https://example.test/sponsor#1.abcdefghijklmnopqrstuv.abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ'
const encodedShareUrl = encodeURIComponent(shareUrl)
assert.ok(sponsorShareMessage(shareUrl).includes(shareUrl))
for (const platform of ['ios', 'android', 'web'] as const) {
  const targets = sponsorShareTargets(shareUrl, platform)
  assert.deepEqual(
    targets.map((target) => target.id),
    ['whatsapp', 'telegram', 'messenger', 'instagram', 'gmail', 'sms'],
  )
  for (const target of targets) {
    assert.equal(target.href.includes('#'), false, target.id)
    if (target.mode === 'prefill') assert.ok(target.href.includes(encodedShareUrl), target.id)
    else assert.equal(target.href.includes(encodedShareUrl), false, target.id)
  }
  const sms = targets.find((target) => target.id === 'sms')
  assert.ok(sms?.href.startsWith(platform === 'ios' ? 'sms:&body=' : 'sms:?body='))
}
const webTargets = sponsorShareTargets(shareUrl, 'web')
assert.equal(webTargets.find((target) => target.id === 'messenger')?.href, 'https://www.messenger.com/')
assert.equal(webTargets.find((target) => target.id === 'instagram')?.href, 'https://www.instagram.com/direct/inbox/')
assert.equal(webTargets.find((target) => target.id === 'gmail')?.href.startsWith('mailto:?subject='), true)
console.log('sponsor-link share checks ok')
