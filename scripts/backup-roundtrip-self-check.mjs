import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, resolve } from 'node:path'

const source = fileURLToPath(new URL('../src/', import.meta.url))
// Resolve the Vite aliases and extensionless imports in the actual store modules.
registerHooks({
  resolve(specifier, context, nextResolve) {
    let candidate
    if (specifier.startsWith('@/')) candidate = resolve(source, specifier.slice(2))
    else if (specifier.startsWith('.') && context.parentURL?.startsWith('file:')) {
      const parent = fileURLToPath(context.parentURL)
      if (parent.startsWith(source)) candidate = resolve(dirname(parent), specifier)
    }
    if (candidate && existsSync(candidate + '.ts')) return nextResolve(pathToFileURL(candidate + '.ts').href, context)
    return nextResolve(specifier, context)
  },
})
const { createDefaultCopilotSettings, initialRecoveryData, STORE_VERSION } = await import('../src/store/state.ts')
const { createEngagementSlice } = await import('../src/store/slices/engagement.ts')
const { createDailyPracticeSlice } = await import('../src/store/slices/daily-practice.ts')
const { createAccountSlice } = await import('../src/store/slices/account.ts')
const { createBooksAndVoicesSlice } = await import('../src/store/slices/books-and-voices.ts')
const { createSupportSlice } = await import('../src/store/slices/support.ts')
const { allBooks, everyStepAnswer, mergeBooks } = await import('../src/store/step-books.ts')
const { createKeepingSlice } = await import('../src/store/slices/keeping.ts')
const { migrateState } = await import('../src/store/migrations.ts')
const { encryptData, fullBackup, prepareBackupKey } = await import('../src/lib/export.ts')
const { isImportableBackup, readEncryptedBackup, readJSONBackup } = await import('../src/components/settings/backup-files.ts')

// In Node use Blob.text() in place of the browser's FileReader. Crypto, validation,
// export and import are the real application functions, not mocked.
globalThis.FileReader = class {
  readAsText(file) {
    file.text().then(text => { this.result = text; this.onload() }, () => this.onerror())
  }
}
function profile() {
  let state = structuredClone(initialRecoveryData)
  const get = () => state
  const set = updater => { state = { ...state, ...(typeof updater === 'function' ? updater(state) : updater) } }
  state = { ...state, ...createDailyPracticeSlice(set, get), ...createAccountSlice(set, get), ...createKeepingSlice(set, get), ...createBooksAndVoicesSlice(set, get), ...createSupportSlice(set, get), ...createEngagementSlice(set, get) }
  return get
}
const date = '2026-12-24'
const draft = { morningIntention: 'custom', morningIntentionCustom: 'Synthetic intention' }
const sourceProfile = profile()
sourceProfile().setCheckInDraft(date, 'morning', draft)
const passphrase = 'synthetic-test-passphrase'

async function encryptedRoundTrip(data) {
  const file = new File([await encryptData(JSON.stringify(data), passphrase)], 'backup.enc')
  return readEncryptedBackup(file, passphrase)
}
const current = await encryptedRoundTrip(sourceProfile().exportData())
assert.ok(isImportableBackup(current), 'new-day unfinished check-in must produce an importable encrypted backup')
const destination = profile()
destination().importData(current)
assert.deepEqual(destination().getDailyCard(date).checkInDrafts.morning, draft)
assert.equal(destination().getDailyCard(date).morningCompleted, false)
assert.ok(Number.isFinite(Date.parse(destination().getDailyCard(date).updatedAtISO)))
console.log('PASS new-day draft encrypted backup and restore')

// The native writer gets the derived key once, not the passphrase. Its .enc copies use the ordinary reader.
{
  const phrase = 'Synthetic only — cupboard and moonlight'
  const { salt, key } = await prepareBackupKey(phrase)
  const material = Buffer.from(key, 'base64')
  assert.equal(material.length, 32)
  const aes = await crypto.subtle.importKey('raw', material, 'AES-GCM', false, ['encrypt'])
  const contents = await fullBackup(sourceProfile().exportData(), true)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode(JSON.stringify(contents)))
  const envelope = JSON.stringify({version: 1, salt, iv: Buffer.from(iv).toString('base64'), data: Buffer.from(ciphertext).toString('base64')})
  assert.ok(!envelope.includes(phrase) && !envelope.includes(key) && !envelope.includes(draft.morningIntentionCustom))
  const backup = new File([envelope], 'copy.enc')
  await assert.rejects(readEncryptedBackup(backup, 'different phrase'), /passphrase/i)
  const restored = await readEncryptedBackup(backup, phrase)
  assert.ok(isImportableBackup(restored))
  for (const occupied of [false, true]) {
    const member = profile()
    if (occupied) member().setCheckInDraft('2026-12-23', 'morning', {...draft, morningIntentionCustom: 'Existing draft'})
    member().importData(restored)
    member().importData(restored)
    assert.deepEqual(member().getDailyCard(date).checkInDrafts.morning, draft)
    if (occupied) assert.equal(member().getDailyCard('2026-12-23').checkInDrafts.morning.morningIntentionCustom, 'Existing draft')
  }
  console.log('PASS automatic key compatibility, wrong phrase, empty and occupied restore, repeat import')
}

// A member who has never starred a meeting still gets an export a phone can import as it stands.
{
  const plans = profile()
  const plan = { date: '2028-02-29', name: 'Anniversary', person: 'Sam', meeting: 'Town hall, 6 pm' }
  assert.deepEqual(plans().hardDayPlans, [])
  plans().saveHardDayPlan(plan)
  const file = plans().exportData()
  const restored = profile()
  const localPlan = { ...plan, meeting: 'Library, 5 pm' }
  restored().saveHardDayPlan(localPlan)
  for (const data of [await encryptedRoundTrip(file), await readJSONBackup(new File([JSON.stringify(file)], 'plans.json'))]) {
    assert.ok(isImportableBackup(data))
    restored().importData(data)
    assert.deepEqual(restored().hardDayPlans, [localPlan, plan])
  }
  restored().importData({ settings: {} })
  assert.deepEqual(restored().hardDayPlans, [localPlan, plan])
  for (const bad of [null, {}, [null], ...[{ date: '2027-02-29' }, { date: '2026-13-01' }, { name: ' ' }, { person: 5 }, { meeting: {} }].map(change => [{ ...plan, ...change }])]) {
    assert.equal(isImportableBackup({ ...file, hardDayPlans: bad }), false)
  }
  restored().clearAllData()
  assert.deepEqual(restored().hardDayPlans, [])
  console.log('PASS hard-day plans: encrypted and JSON restore, distinct edits retained, invalid data rejected, clear')
}

const noStars = profile()
assert.equal(isImportableBackup(noStars().exportData()), true, 'an export with no starred meetings is importable as-is')

// Nothing starred: the last search (where it was made from, what it found) stays on the phone.
const searched = profile()
Object.assign(searched(), { meetingCache: { location: { lat: -37.81, lng: 144.96 }, radiusKm: 20, expiresAtISO: '2026-12-24T00:00:00.000Z',
  meetings: [{ id: 'bmlt_1', date: '', name: 'Synthetic result', isFavorite: false, distanceKm: 3 }] },
  // The first build copied the distance from the search onto a logged attendance.
  meetings: [{ id: 'bmlt_2', date: '2026-12-01', name: 'Synthetic attendance', distanceKm: 4.3 }] })
const unstarred = searched().exportData()
assert.equal('meetingCache' in unstarred, false, 'no search point or results leave when nothing is starred')
assert.deepEqual(unstarred.meetings, [{ id: 'bmlt_2', date: '2026-12-01', name: 'Synthetic attendance' }])
assert.equal(isImportableBackup(unstarred), true)

// Unlocked backgrounds and the one kept come across, and nothing a backup brings back is announced as new.
const unlocked = profile()
Object.assign(unlocked(), { settings: { ...unlocked().settings, scene: 'low-hills' }, celebratedMilestones: { 'scene-low-hills': { id: 'scene-low-hills' }, 'seen-baseline': { id: 'seen-baseline' } } })
const phone = profile()
Object.assign(phone(), { onboardingComplete: true, celebratedMilestones: { 'seen-baseline': { id: 'seen-baseline' } } })
phone().importData(await encryptedRoundTrip(unlocked().exportData()))
assert.equal(phone().settings.scene, 'low-hills')
assert.deepEqual(Object.keys(phone().celebratedMilestones), ['scene-low-hills'])
console.log('PASS backgrounds restore, quietly')

// A backdated return keeps only tags due before the new date, even on a phone with other keepsakes.
const returning = profile()
returning().updateProfile({ cleanDate: '2022-01-01T00:00:00Z' })
returning().updateProfile({ cleanDate: '2022-02-15T00:00:00Z' })
const restoredRing = profile()
restoredRing().celebrateMilestone({ id: 'kept-keytag-90d' })
restoredRing().importData(await encryptedRoundTrip(returning().exportData()))
assert.deepEqual(Object.keys(restoredRing().celebratedMilestones).filter(id => id.startsWith('kept-keytag-')).sort(), ['kept-keytag-30d', 'kept-keytag-90d', 'kept-keytag-welcome'])
// A typo in the new start itself must not permanently award a tag. Keep tags from older periods.
const corrected = profile()
corrected().updateProfile({ cleanDate: '2020-01-01T00:00:00Z' })
corrected().updateProfile({ cleanDate: '2020-02-15T00:00:00Z' })
corrected().updateProfile({ cleanDate: '2020-09-20T00:00:00Z' })
assert.ok(corrected().celebratedMilestones['kept-keytag-6m'])
const freshRing = profile()
freshRing().importData(await encryptedRoundTrip(corrected().exportData()))
freshRing().updateProfile({ cleanDate: '2020-08-01T00:00:00Z' })
assert.equal(freshRing().celebratedMilestones['kept-keytag-6m'], undefined)
assert.ok(freshRing().celebratedMilestones['kept-keytag-90d'])
freshRing().updateProfile({ cleanDate: '2020-02-24T00:00:00Z' })
assert.equal(freshRing().celebratedMilestones['kept-keytag-90d'], undefined)
assert.ok(freshRing().celebratedMilestones['kept-keytag-30d'])
freshRing().updateProfile({ cleanDate: '2020-08-20T00:00:00Z' }, true)
assert.ok(freshRing().celebratedMilestones['kept-keytag-6m'])
assert.equal(freshRing().garden.standing.length, 2)
// A tag is independent of the garden. The previous tree can be too young, removed, or already there on upgrade.
const short = profile()
short().updateProfile({ cleanDate: '2020-01-01T00:00:00Z' })
short().updateProfile({ cleanDate: '2020-01-04T00:00:00Z' })
assert.equal(short().garden.standing.length, 0)
short().updateProfile({ cleanDate: '2021-01-01T00:00:00Z' }, true)
assert.ok(short().celebratedMilestones['kept-keytag-1y'])
short().removeStandingTree(short().garden.standing[0].id)
short().updateProfile({ cleanDate: '2020-02-15T00:00:00Z' })
assert.equal(short().garden.standing.length, 0)
assert.equal(short().celebratedMilestones['kept-keytag-1y'], undefined)
assert.ok(short().celebratedMilestones['kept-keytag-30d'])
short().updateProfile({ cleanDate: '2020-01-01T00:00:00Z' })
short().updateProfile({ cleanDate: '2020-06-01T00:00:00Z' }, true)
assert.deepEqual(Object.keys(short().celebratedMilestones), [], 'undoing a new start leaves no period for a typo fix to revive')
assert.equal(short().garden.standing.length, 0)
const oldRing = profile()
oldRing().updateProfile({ cleanDate: '2020-01-01T00:00:00Z' })
oldRing().garden.standing.push({ id: 'legacy', cleanDateISO: '2020-01-01T00:00:00Z', days: 10 })
oldRing().updateProfile({ cleanDate: '2021-01-01T00:00:00Z' })
assert.ok(oldRing().celebratedMilestones['kept-keytag-1y'])
assert.deepEqual(oldRing().garden.standing.map(tree => tree.days), [366])
oldRing().updateProfile({ cleanDate: '2019-01-01T00:00:00Z' })
assert.equal(oldRing().celebratedMilestones['kept-keytag-1y'], undefined)
oldRing().updateProfile({ cleanDate: '2021-01-01T00:00:00Z' }, true)
assert.ok(oldRing().celebratedMilestones['kept-keytag-1y'])
assert.equal(oldRing().celebratedMilestones['kept-keytag-2y'], undefined)
assert.deepEqual(oldRing().garden.standing.map(tree => tree.days), [366])
console.log('PASS earlier tags merge on encrypted restore, no extra time counted')

const legacy = JSON.parse(JSON.stringify(sourceProfile().exportData()))
delete legacy.dailyCards[date].updatedAtISO
for (const restored of [
  await encryptedRoundTrip(legacy),
  await readJSONBackup(new File([JSON.stringify(legacy)], 'backup.json')),
]) {
  assert.ok(isImportableBackup(restored), 'known legacy draft-only card should be repairable')
  const fresh = profile()
  fresh().importData(restored)
  assert.deepEqual(fresh().getDailyCard(date).checkInDrafts.morning, draft)
  assert.ok(Number.isFinite(Date.parse(fresh().getDailyCard(date).updatedAtISO)))
}
console.log('PASS legacy timestamp-less draft restores from encrypted and JSON files')

const invalid = structuredClone(legacy)
invalid.dailyCards[date].morningCompleted = true
assert.equal(isImportableBackup(await encryptedRoundTrip(invalid)), false, 'missing timestamp on completed card must still be rejected')
const malformed = structuredClone(legacy)
malformed.dailyCards[date].checkInDrafts.morning.morningIntention = 123
assert.equal(isImportableBackup(await encryptedRoundTrip(malformed)), false, 'malformed draft must still be rejected')
// A newly edited draft must not make an existing saved card win restore conflicts.
const completedDate = '2026-12-23'
sourceProfile().updateDailyCard(completedDate, { morningCompleted: true, morningIntention: 'custom', morningIntentionCustom: 'Synthetic completed' })
const originalTimestamp = sourceProfile().getDailyCard(completedDate).updatedAtISO
sourceProfile().setCheckInDraft(completedDate, 'evening', { eveningGratitude: 'Synthetic edit' })
assert.equal(sourceProfile().getDailyCard(completedDate).updatedAtISO, originalTimestamp,
  'draft edits must not change existing completed-card merge precedence')
assert.equal(sourceProfile().getDailyCard(completedDate).morningCompleted, true)
console.log('PASS malformed cards rejected; existing timestamp retained')

// Version 14: reflections, daily notes, the figure and its keepsakes.
const writer = profile()
writer().setReflectionDraft('new', { date, spoke: '   ' })
assert.equal(writer().saveReflection('new'), null, 'a blank reflection is not saved')
assert.equal(writer().saveReflection('missing'), null)
writer().setReflectionDraft('new', { date, spoke: ' Synthetic words ', share: ' ', label: 'hope', meetingId: 'm1', meetingName: 'Synthetic Group' })
const reflectionId = writer().saveReflection('new')
assert.deepEqual(writer().reflectionDrafts, {})
assert.equal(writer().reflections[reflectionId].spoke, 'Synthetic words')
assert.equal(writer().reflections[reflectionId].share, undefined)
const created = writer().reflections[reflectionId].createdAtISO
writer().setReflectionDraft(`edit:${reflectionId}`, { ...writer().reflections[reflectionId], spoke: 'Synthetic edit' })
assert.equal(writer().saveReflection(`edit:${reflectionId}`), reflectionId)
assert.equal(writer().reflections[reflectionId].createdAtISO, created)
writer().setReflectionDraft('new', { date, spoke: 'Synthetic unfinished' })
writer().setDailyNote(date, { share: 'Synthetic share' })
writer().setDailyNote(date, { readingTitle: 'Synthetic title' })
writer().setDailyNote('2026-12-23', { share: 'gone' })
writer().setDailyNote('2026-12-23', { share: ' ' })
assert.deepEqual(Object.keys(writer().dailyNotes), [date], 'an emptied note is removed')
const figure = { skin: 'a', hair: 'a', hairColour: 'a', face: 'a', glasses: 'a', clothing: 'a', clothingColour: 'a', wearing: ['scarf'] }
writer().setAvatar(figure)
writer().findKeepsakes(['scarf'])
const foundAt = writer().keepsakes.scarf.foundAtISO
writer().findKeepsakes(['scarf', 'beanie'])
assert.equal(writer().keepsakes.scarf.foundAtISO, foundAt, 'finding again changes nothing')
writer().updateProfile({ cleanDate: new Date().toISOString() })
assert.deepEqual(Object.keys(writer().keepsakes), ['scarf', 'beanie'], 'a new clean date keeps every keepsake')

const kept = await encryptedRoundTrip(writer().exportData())
assert.ok(isImportableBackup(kept))
const reader = profile()
reader().importData(kept)
for (const key of ['reflections', 'reflectionDrafts', 'dailyNotes', 'avatar', 'keepsakes']) assert.deepEqual(reader()[key], JSON.parse(JSON.stringify(writer()[key])), key)
// Version 15: a meeting still open when the backup was made comes back, and never replaces the one in hand.
const seated = profile()
const session = { startedAtISO: created, meetingName: 'Synthetic Group', meetingProgram: 'AA', lines: ['Synthetic line'], draft: 'Synthetic half', share: 'Synthetic share', marked: [3] }
seated().setRoom(session)
const seatedBackup = await encryptedRoundTrip(seated().exportData())
assert.ok(isImportableBackup(seatedBackup))
const arrived = profile()
arrived().importData(seatedBackup)
assert.deepEqual(arrived().room, session)
const elsewhere = profile()
elsewhere().setRoom({ startedAtISO: created, meetingName: 'Another', lines: ['Local line'], draft: 'Local half', share: '', marked: [1] })
elsewhere().importData(seatedBackup)
assert.deepEqual(elsewhere().room, { startedAtISO: created, meetingName: 'Another', lines: ['Local line', 'Synthetic line', 'Synthetic half'], draft: 'Local half', share: 'Synthetic share', marked: [1] })
assert.ok(isImportableBackup({ ...seatedBackup, room: { ...session, meetingProgram: undefined } }), 'older Room without a fellowship')
for (const damaged of [{ room: { ...session, lines: 'x' } }, { room: { ...session, meetingProgram: 1 } }, { garden: { standing: 'x' } }, { readingDays: [1] }]) {
  assert.equal(isImportableBackup({ ...seatedBackup, ...damaged }), false, 'a damaged garden or room is rejected')
}
const mine = profile()
mine().setAvatar({ ...figure, hair: 'mine' })
mine().setDailyNote(date, { share: 'Newer and local' })
mine().importData(kept)
assert.equal(mine().avatar.hair, 'mine')
assert.equal(mine().dailyNotes[date].share, 'Newer and local\n\nSynthetic share', 'different words on both sides are both kept')
assert.equal(mine().dailyNotes[date].readingTitle, 'Synthetic title', 'a part only the backup has comes back')
const once = JSON.stringify([mine().dailyNotes, mine().reflectionDrafts])
mine().importData(kept)
assert.equal(JSON.stringify([mine().dailyNotes, mine().reflectionDrafts]), once, 'the same backup again adds nothing')
// A newer page in the backup keeps the parts only this phone has. Two phones that swap backups settle on the same words.
const older = profile()
older().setDailyNote(date, { reflection: 'Only on this phone', readingTitle: 'Local title' })
const later = { date, readingTitle: 'Backup title', share: 'Only in the backup', updatedAtISO: '2099-01-01T00:00:00.000Z' }
older().importData({ dailyNotes: { [date]: later } })
const swapped = { date, readingTitle: 'Local title / Backup title', share: 'Only in the backup', reflection: 'Only on this phone', updatedAtISO: later.updatedAtISO }
assert.deepEqual(older().dailyNotes[date], swapped)
older().importData({ dailyNotes: { [date]: { ...later, readingTitle: 'Backup title / Local title' } } })
assert.deepEqual(older().dailyNotes[date], swapped)
// Words added to since the backup are not repeated; a part of a word is not taken for the word.
older().setDailyNote(date, { share: 'Slept badly. Went anyway.', reflection: 'hopeless' })
older().importData({ dailyNotes: { [date]: { date, share: 'Slept badly.', reflection: 'hope', updatedAtISO: created } } })
assert.deepEqual([older().dailyNotes[date].share, older().dailyNotes[date].reflection], ['Slept badly. Went anyway.', 'hopeless\n\nhope'])
// Drafts: a blank one here gives way, and two with words keep both, about the meeting this phone has.
const drafting = profile()
drafting().setReflectionDraft('new', { date, spoke: ' ' })
drafting().importData(kept)
assert.equal(drafting().reflectionDrafts.new.spoke, 'Synthetic unfinished')
drafting().setReflectionDraft('new', { date: '2026-12-20', spoke: 'Begun here', meetingId: 'm9', meetingName: 'Synthetic Other' })
drafting().importData(kept)
drafting().importData(kept)
assert.deepEqual(JSON.parse(JSON.stringify(drafting().reflectionDrafts.new)), { date: '2026-12-20', spoke: 'Begun here\n\nSynthetic unfinished', meetingId: 'm9', meetingName: 'Synthetic Other' })
// A new phone has already found these again, today and unseen. The backup's older dates and its visits come back.
const earlier = '2025-01-02T00:00:00.000Z'
const again = profile()
again().findKeepsakes(['scarf', 'pin'])
const pinAt = again().keepsakes.pin.foundAtISO
again().importData({ keepsakes: { scarf: { id: 'scarf', foundAtISO: earlier, seenAtISO: earlier }, pin: { id: 'pin', foundAtISO: '2099-01-01T00:00:00.000Z' }, tote: { id: 'tote', foundAtISO: earlier } } })
assert.deepEqual(again().keepsakes.scarf, { id: 'scarf', foundAtISO: earlier, seenAtISO: earlier })
assert.equal(again().keepsakes.pin.foundAtISO, pinAt, 'the earlier local date stays')
assert.equal(again().keepsakes.pin.seenAtISO, undefined)
assert.equal(again().keepsakes.tote.foundAtISO, earlier)
assert.equal(isImportableBackup({ settings: {}, avatar: figure }), true, 'a figure saved before facial hair')
assert.equal(isImportableBackup({ settings: {}, avatar: { ...figure, facialHair: 5 } }), false)
{
  const voiceNote = (extra) => ({ settings: {}, voiceNotes: { v: { id: 'v', from: 'Synthetic', tagId: 'welcome', mediaId: 'media_v', duration: 3, source: 'link', receivedAtISO: created, updatedAtISO: created, ...extra } } })
  const { wearing: _, ...look } = figure
  for (const [extra, ok] of [[{}, true], [{ look }, true], [{ look: { ...look, hat: 'x' } }, true], [{ look: 'crop' }, false], [{ look: { ...look, hair: 5 } }, false], [{ look, lookKeptAtISO: 5 }, false]]) {
    assert.equal(isImportableBackup(voiceNote(extra)), ok, `a voice with ${JSON.stringify(extra)}`)
  }
  const friend = profile()
  friend().importData(voiceNote({ look, lookKeptAtISO: created }))
  assert.deepEqual(friend().voiceNotes.v.look, look, 'a friend’s look comes back with their voice')
}
mine().importData({ settings: {} })
assert.equal(Object.keys(mine().reflections).length, 1, 'a backup without these fields removes nothing')
for (const [field, bad] of [['reflections', { x: { id: 'x', date, spoke: 5 } }], ['reflectionDrafts', { other: { date, spoke: '' } }], ['dailyNotes', { [date]: { date, share: 1, updatedAtISO: created } }], ['avatar', { skin: 'a' }], ['keepsakes', { a: { id: 'b', foundAtISO: created } }]]) {
  assert.equal(isImportableBackup({ settings: {}, [field]: bad }), false, `malformed ${field} must be rejected`)
}
// A saved reflection changed on both sides: the newer stays in its place and the older beside it, whichever phone it is on.
const reflection = (spoke, day) => ({ id: 'r', date, spoke, createdAtISO: earlier, updatedAtISO: `2026-01-0${day}T00:00:00.000Z` })
for (const [here, there] of [[reflection('Kept here', 2), reflection('Kept there', 1)], [reflection('Kept there', 1), reflection('Kept here', 2)]]) {
  const both = profile()
  both().importData({ reflections: { r: here } })
  for (let times = 0; times < 2; times++) both().importData({ reflections: { r: there } })
  assert.deepEqual(Object.values(both().reflections).map(({ spoke }) => spoke), ['Kept here', 'Kept there'])
  assert.equal(both().reflections.r.spoke, 'Kept here')
  assert.ok(isImportableBackup({ settings: {}, reflections: both().reflections }))
}
const added = profile()
added().importData({ reflections: { r: reflection('Two cups', 1) } })
added().importData({ reflections: { r: reflection('Two cups in the morning', 2) } })
assert.deepEqual(Object.values(added().reflections).map(({ spoke }) => spoke), ['Two cups in the morning'], 'nothing is lost, so there is no copy')
reader().deleteReflection(reflectionId)
assert.deepEqual(reader().reflections, {})
reader().clearAllData()
for (const key of ['reflectionDrafts', 'dailyNotes', 'keepsakes']) assert.deepEqual(reader()[key], {}, `${key} cleared`)
assert.equal(reader().avatar, undefined)

// Start from independent expected values, not the migration output. Remove fields
// that didn't exist yet and put back the old shapes before each first open.
const answer = { stepNumber: 2, questionId: 'q1', answer: 'Synthetic answer', updatedAtISO: earlier }
const card = { id: date, date, morningCompleted: true, morningIntention: 'custom', morningIntentionCustom: 'Synthetic goal', eveningCompleted: false, updatedAtISO: earlier }
const entry = { id: 'a', date: earlier, content: 'Synthetic journal', tags: ['kept'], updatedAtISO: earlier }
const rhythm = { type: 'recoveryRhythm', current: 0, longest: 0, startDate: '', lastActivityDate: '', history: [] }
const milestone = { id: 'sobriety-30' }
const achievement = { achievementId: 'writing' }
const challenge = { id: 'c', challengeId: 'practice', notes: 'Synthetic note', completedAtISO: earlier }
for (const version of [undefined, ...Array.from({ length: STORE_VERSION + 1 }, (_, i) => i)]) {
  const from = version ?? 0
  const expected = {
    version: 15,
    profile: { id: 'old', name: 'Synthetic', timezone: 'Australia/Melbourne', hasPasscode: false, cleanDate: earlier },
    onboardingComplete: true,
    journalEntries: { a: entry },
    dailyCards: { [date]: { ...card, middayCompleted: from >= 10 } },
    stepAnswers: { '2:q1': answer },
    streaks: { journaling: { ...rhythm, type: 'journaling', longest: 7 }, recoveryRhythm: rhythm },
    settings: {
      theme: 'dark', enableVoiceRecording: from >= 7,
      notifications: {
        enabled: false, morningCheckIn: { enabled: true, time: '09:15' },
        middayPulseCheck: { enabled: false, time: '14:00' },
        jitaiNotifications: { enabled: true, respectQuietHours: true, maxPerDay: 3 },
        meetingReminders: { enabled: false, minutesBefore: [15, 30, 60], respectQuietHours: true },
      },
      analytics: { enabled: false, collectUsageData: true, collectPerformanceData: false, retentionDays: 90 },
      discreetMode: from >= 13, keyringFeedback: from >= 13 ? 'silent' : 'jingle',
    },
    celebratedMilestones: from >= 4 ? { [milestone.id]: milestone } : {},
    unlockedAchievements: from >= 5 ? { writing: achievement } : {},
    completedChallenges: from >= 6 ? { c: challenge } : {},
    analyticsEvents: {},
    recoveryPoints: {
      balance: { current: from >= 8 ? 12 : 0, lifetimeEarned: from >= 8 ? 12 : 0, lifetimeRedeemed: 0 },
      transactions: {}, rewards: initialRecoveryData.recoveryPoints.rewards, redemptions: {},
    },
    reflections: from >= 14 ? { r: reflection('Synthetic reflection', 1) } : {},
    reflectionDrafts: from >= 14 ? { new: { date, spoke: 'Synthetic draft' } } : {},
    dailyNotes: from >= 14 ? { [date]: later } : {},
    keepsakes: from >= 14 ? { scarf: { id: 'scarf', foundAtISO: earlier } } : {},
    garden: { seeds: from >= 15 ? { seed: earlier } : {}, plots: {}, visitors: {}, standing: [] },
    readingDays: from >= 15 ? [date] : [],
  }
  const saved = structuredClone(expected)
  if (version === undefined) delete saved.version
  else saved.version = version
  if (from < 2) delete saved.streaks.recoveryRhythm
  if (from < 3) for (const key of ['middayPulseCheck', 'jitaiNotifications', 'meetingReminders']) delete saved.settings.notifications[key]
  if (from < 4) delete saved.celebratedMilestones
  if (from < 5) delete saved.unlockedAchievements
  if (from < 6) delete saved.completedChallenges
  if (from < 7) delete saved.settings.enableVoiceRecording
  if (from < 8) {
    delete saved.analyticsEvents
    delete saved.settings.analytics
    delete saved.recoveryPoints
  } else if (from === 8) {
    saved.recoveryPoints = { balance: { current: 12, lifetimeEarned: 12 } }
  }
  if (from < 10) delete saved.dailyCards[date].middayCompleted
  if (from < 11) {
    saved.stepAnswers = { q1: saved.stepAnswers['2:q1'] }
    Object.assign(saved, { sponsorRelationships: {}, sharedItems: {}, sponsorMessages: {}, sponsorSummaries: {} })
  }
  if (from < 13) {
    delete saved.settings.discreetMode
    delete saved.settings.keyringFeedback
  }
  if (from < 14) for (const key of ['reflections', 'reflectionDrafts', 'dailyNotes', 'keepsakes']) delete saved[key]
  if (from < 15) {
    delete saved.garden
    delete saved.readingDays
  }
  const upgraded = migrateState(saved)
  assert.deepEqual(upgraded, expected, `upgrade from ${version ?? 'unversioned'}`)
  assert.deepEqual(migrateState(structuredClone(upgraded)), expected, `reopen after ${version ?? 'unversioned'}`)
}

// Version 12 repairs a bad clean date, not the member's unrelated history.
const beforeRepair = Date.now()
const repaired = migrateState({
  version: 11, profile: { cleanDate: 'not a date' }, journalEntries: { a: entry },
  celebratedMilestones: { [milestone.id]: milestone, writing: { id: 'writing' } },
})
const repairedAt = Date.parse(repaired.profile.cleanDate)
assert.ok(repairedAt >= beforeRepair && repairedAt <= Date.now())
assert.deepEqual(repaired.celebratedMilestones, { writing: { id: 'writing' } })
assert.deepEqual(repaired.journalEntries, { a: entry })
for (const version of [null, false, '10', {}, [], -1, 1.5, STORE_VERSION + 1]) {
  assert.throws(() => migrateState({ version, journalEntries: { a: entry } }), /Unsupported data version/)
}
console.log(`PASS unversioned and v0–${STORE_VERSION} records: field preservation, repairs, repeat open, invalid versions rejected`)

const migrated = migrateState({ version: 13, journalEntries: { a: { id: 'a' } } })
assert.equal(migrated.version, 15)
assert.deepEqual([migrated.garden, migrated.readingDays, migrated.room], [{ seeds: {}, plots: {}, visitors: {}, standing: [] }, [], undefined])
assert.deepEqual([migrated.reflections, migrated.reflectionDrafts, migrated.dailyNotes, migrated.keepsakes], [{}, {}, {}, {}])
assert.deepEqual(migrated.journalEntries, { a: { id: 'a' } })
console.log('PASS reflections, daily notes, figure and keepsakes: save, edit, migrate, encrypted restore, merge, reject malformed, clear')

// Step books: a second time through never mixes with the first, on this phone or through a backup.
{
  const at = (day) => `2026-12-${day}T00:00:00.000Z`
  const answer = (text, day) => ({ questionId: 'q1', stepNumber: 1, answer: text, updatedAtISO: at(day) })
  const answersOf = (get) => allBooks(get()).map((book) => [book.id, book.answers['1:q1']?.answer])
  const phone = profile()
  phone().saveStepAnswer(answer('first time', '01'))
  const oldBackup = JSON.parse(JSON.stringify(phone().exportData()))
  for (const key of ['stepBooks', 'openBookId', 'voiceNotes', 'voiceLinks']) delete oldBackup[key]
  const second = phone().startNewBook({ title: 'Again', colour: 'jade' })
  assert.deepEqual(answersOf(phone), [['book-1', 'first time'], [second, undefined]])
  phone().saveStepAnswer(answer('second time', '20'))
  phone().saveBookAnswer('book-1', answer('first time, reworded', '21'))
  assert.deepEqual(answersOf(phone), [['book-1', 'first time, reworded'], [second, 'second time']])
  assert.equal(everyStepAnswer(phone()).length, 2)
  phone().deleteBook(second)
  assert.equal(phone().openBookId, second, 'the open book cannot be deleted')

  const file = await encryptedRoundTrip(phone().exportData())
  assert.ok(isImportableBackup(file))
  const fresh = profile()
  fresh().importData(file)
  fresh().importData(file)
  assert.deepEqual(answersOf(fresh), answersOf(phone), 'a new phone gets the same shelf, once')
  assert.equal(fresh().openBookId, second)

  assert.ok(isImportableBackup(oldBackup))
  phone().importData(oldBackup)
  assert.deepEqual(answersOf(phone), [['book-1', 'first time, reworded'], [second, 'second time']], 'an old backup belongs to the first book')

  const other = profile()
  other().saveStepAnswer(answer('written on another phone', '25'))
  other().importData(file)
  assert.equal(other().openBookId, 'book-1', 'the book being written here stays open')
  assert.deepEqual(answersOf(other), [['book-1', 'written on another phone'], [second, 'second time']])

  const untouched = profile()
  untouched().saveStepAnswer(answer('x', '01'))
  untouched().importData(oldBackup)
  assert.deepEqual(untouched().stepBooks, {}, 'one plain book stays as it always was')

  const bad = structuredClone(file)
  bad.stepBooks['book-1'].cover.title = 5
  assert.equal(isImportableBackup(bad), false)
  assert.equal(isImportableBackup({ ...file, media: { media_a: { type: 'text/html', data: 'AAAA' } } }), false, 'only sound and pictures')

  phone().setVoiceLink({ id: 'l', contactId: 'c', name: 'n', key: 'k', readToken: 'secret', createdAtISO: at('01') })
  assert.deepEqual(phone().exportData().voiceLinks, {}, 'link secrets never leave in a backup')
  console.log('PASS step books stay apart, restore once, and keep link secrets out')

  // A home group is a live listing choice, not an attendance log. An existing choice wins; a fresh phone recovers one.
  const listing = (id, updatedAtISO, extra = {}) => ({ id, date: '', name: id, dayOfWeek: 1, time: '18:00', isFavorite: true, updatedAtISO, ...extra })
  const outgoing = profile()
  outgoing().importData({ meetings: [listing('home', created, { isHomeGroup: true }), listing('attended', earlier, { date })] })
  const recovered = await encryptedRoundTrip(outgoing().exportData())
  assert.ok(isImportableBackup(recovered))
  const restoredHome = profile()
  restoredHome().importData(recovered)
  assert.equal(restoredHome().getFavoriteMeetings().filter((m) => m.isHomeGroup && !m.date).length, 1)
  assert.equal(restoredHome().getFavoriteMeetings().find((m) => m.isHomeGroup).id, 'home')
  assert.equal(restoredHome().meetings.find((m) => m.id === 'attended').isHomeGroup, undefined, 'attendance is not a home-group choice')
  restoredHome().importData(recovered)
  assert.deepEqual(restoredHome().meetings, recovered.meetings, 'importing twice does not change the home group')
  const local = profile()
  local().importData({ meetings: [listing('mine', earlier, { isHomeGroup: true }), listing('home', earlier)] })
  local().importData(recovered)
  assert.equal(local().getFavoriteMeetings().find((m) => m.isHomeGroup).id, 'mine', 'local choice stays')
  assert.equal(local().meetings.find((m) => m.id === 'home').name, 'home', 'newer facts still arrive')
  const empty = profile()
  empty().importData({ meetings: [listing('mine', earlier, { isHomeGroup: true })] })
  empty().importData({ meetings: [listing('mine', later, { isHomeGroup: false })] })
  assert.equal(empty().getFavoriteMeetings().find((m) => m.isHomeGroup).id, 'mine', 'a newer row without a choice does not remove it')
  console.log('PASS one home group round-trips, a local choice wins, and checking a box never duplicates it')

  // Before finder stars were restored, full backups held the entire last search, sometimes without dates.
  const root = 'https://other.fixture.invalid/main_server'
  const star = { ...listing('bmlt_1', created), date: undefined, updatedAtISO: undefined, time: '18:00:00',
    isHomeGroup: true, reminderEnabled: true, distanceKm: 10, location: { name: 'Venue', lat: -37, lng: 145 } }
  const search = { meetings: [star, { ...star, id: 'bmlt_2', isFavorite: false }], expiresAtISO: created,
    cachedAtISO: created, location: { lat: -36, lng: 144 }, radiusKm: 20 }
  const previous = await encryptedRoundTrip({ settings: { meetingPlace: { near: search.location } }, meetings: [], meetingCache: search, bmltApiRoot: root })
  assert.ok(isImportableBackup(previous))
  const transfer = profile()
  transfer().setMeetingCache({ meetings: [listing('bmlt_1', earlier, { name: 'Other directory', isHomeGroup: true, reminderEnabled: true, reminderMinutesBefore: 15 })], expiresAtISO: created })
  transfer().importData(previous)
  transfer().importData(previous)
  const rows = transfer().getFavoriteMeetings()
  assert.deepEqual(rows.map(m => m.id), ['bmlt_1', `bmlt_1@${root}`])
  assert.deepEqual(rows.filter(m => m.isHomeGroup).map(m => m.name), ['Other directory'])
  assert.deepEqual(transfer().getMeetingsWithReminders().map(m => m.reminderMinutesBefore), [15])
  assert.equal(rows[1].location.name, 'Venue')
  assert.equal(rows[1].time, '18:00')
  assert.equal(rows[1].distanceKm, undefined)
  assert.equal(transfer().meetingCache.location, undefined)
  assert.equal(transfer().settings.meetingPlace, undefined)
  const match = profile()
  match().setBMLTConfig(root, 'synthetic-only')
  match().updateSettings({ meetingPlace: { state: 'VIC' }, meetingPlan: { id: 'bmlt_1', start: 123 } })
  match().setMeetingCache({ ...search, meetings: [listing('bmlt_1', later, { name: 'Live facts', isFavorite: false })] })
  match().updateMeetingSearchFilters({ startsSoon: true })
  match().importData(previous)
  assert.equal(match().meetingCache.meetings.length, 1)
  assert.equal(match().getFavoriteMeetings()[0].name, 'Live facts')
  assert.equal(match().getFavoriteMeetings()[0].isHomeGroup, true)
  assert.deepEqual(match().meetingCache.location, search.location, 'an existing local search stays')
  assert.deepEqual(match().settings.meetingPlace, { state: 'VIC' })
  assert.deepEqual(match().getMeetingsWithReminders(), [])
  match().setMeetingCache(search)
  const portable = await encryptedRoundTrip(match().exportData())
  assert.ok(isImportableBackup(portable))
  assert.equal(portable.meetingCache.meetings.length, 1)
  assert.deepEqual(portable.meetingSearchFilters, {})
  assert.doesNotMatch(JSON.stringify(portable), /synthetic-only|bmltApiRoot|distanceKm|radiusKm|bmlt_2/)
  assert.equal(portable.meetingCache.location, undefined)
  assert.equal(portable.settings.meetingPlace, undefined)
  assert.equal(portable.settings.meetingPlan, undefined)
  assert.deepEqual(match().settings.meetingPlan, { id: 'bmlt_1', start: 123 })
  const sameList = profile()
  sameList().setBMLTConfig(root)
  sameList().importData(portable)
  assert.equal(sameList().getFavoriteMeetings()[0].id, 'bmlt_1')
  sameList().setBMLTConfig('https://elsewhere.fixture.invalid')
  sameList().importData(portable)
  sameList().setBMLTConfig(root)
  assert.deepEqual(sameList().getFavoriteMeetings().map(m => m.id), ['bmlt_1'])
  const longRoot = root + '/' + 'a'.repeat(160)
  const partial = profile()
  partial().setBMLTConfig(longRoot)
  partial().setMeetingCache({ ...search, meetings: [{ ...star, dayOfWeek: undefined, time: '25:00' }] })
  const incomplete = await encryptedRoundTrip(partial().exportData())
  assert.ok(isImportableBackup(incomplete), 'an incomplete star on a long list address must not block restore')
  assert.doesNotMatch(JSON.stringify(incomplete), /distanceKm|radiusKm/)
  assert.equal(isImportableBackup({ ...incomplete, meetings: [{ ...incomplete.meetings[0], id: 'x'.repeat(2048) }] }), false)
  assert.equal(isImportableBackup({ ...incomplete, meetings: [{ ...incomplete.meetings[0], keptAfterSearch: false }] }), false)
  for (const existing of [false, true]) {
    const target = profile()
    target().setBMLTConfig(longRoot)
    if (existing) target().setMeetingCache({ ...search, meetings: [{ ...star, time: '20:00' }] })
    target().importData(incomplete)
    target().importData(incomplete)
    const favorites = target().getFavoriteMeetings()
    assert.equal(favorites.length, 1)
    assert.equal(favorites[0].id, star.id)
    assert.equal(favorites[0].isHomeGroup, true)
    assert.equal(favorites[0].dayOfWeek, existing ? star.dayOfWeek : undefined)
    assert.equal(favorites[0].time, existing ? '20:00' : undefined)
    assert.equal(favorites[0].reminderEnabled, existing)
  }
  console.log('PASS incomplete saved meeting survives encrypted restore without inventing a time or replacing live facts')
  for (const bad of [{ isHomeGroup: 'yes' }, { dayOfWeek: 7 }, { time: '25:00' }, { name: {} }, { id: 1 }]) {
    assert.equal(isImportableBackup({ ...previous, meetingCache: { meetings: [{ ...star, ...bad }] } }), false)
  }
  assert.equal(isImportableBackup({ ...previous, meetingCache: { meetings: {} } }), false)
  assert.equal(isImportableBackup({ ...previous, meetings: [{ ...listing('bad', created), isHomeGroup: 1 }] }), false)
  console.log('PASS older finder caches, same-number collisions across lists, local facts and alerts, redacted export, invalid records')
}

// account.ts spreads mergeBooks(state, data) over the whole store. The helper must hand back only the
// four books keys, or an early return would bring stale top-level fields back over the merged import.
{
  const store = { ...structuredClone(initialRecoveryData), meetings: [{ id: 'keep' }], profile: { name: 'Stay' } }
  const untouched = mergeBooks(store, {})
  assert.deepEqual(Object.keys(untouched).sort(), ['lastStepQuestion', 'openBookId', 'stepAnswers', 'stepBooks'])
  assert.equal('meetings' in untouched, false, 'an import without step data must not get the whole store back')
  const merged = mergeBooks(store, {
    stepAnswers: { 'book-1:q1': { stepNumber: 1, questionId: 'q1', answer: 'Synthetic', updatedAtISO: '2026-12-01T00:00:00.000Z' } },
  })
  assert.deepEqual(Object.keys(merged).sort(), ['lastStepQuestion', 'openBookId', 'stepAnswers', 'stepBooks'])
  console.log('PASS mergeBooks returns only the four books fields')
}

// Rounds keep their own key through a restore; wording and signoff travel with a book; local signoff wins.
{
  const { rekeyStepAnswers, stepAnswerKey, currentAnswer, questionAnswers } = await import('../src/store/step-answer-key.ts')
  const first = { questionId: 'q1', stepNumber: 1, answer: 'First round', updatedAtISO: '2026-12-01T00:00:00.000Z', questionText: 'The question' }
  const second = { questionId: 'q1', stepNumber: 1, answer: 'Second round', round: 2, updatedAtISO: '2026-12-02T00:00:00.000Z', questionText: 'The question' }
  const rekeyed = rekeyStepAnswers({ [stepAnswerKey(1, 'q1')]: first, [stepAnswerKey(1, 'q1', 2)]: second })
  assert.deepEqual(Object.keys(rekeyed).sort(), ['1:q1', '1:q1:r2'])
  assert.deepEqual(questionAnswers(rekeyed, 1, 'q1').map((answer) => answer.answer), ['First round', 'Second round'])
  assert.equal(currentAnswer(rekeyed, 1, 'q1').answer, 'Second round')

  const source = profile()
  source().saveStepAnswer(first)
  source().saveStepAnswer(second)
  source().setStepSignoff('book-1', 1, { name: 'Marcus', dateISO: '2026-12-02' })
  const backup = await readEncryptedBackup(new File([await encryptData(JSON.stringify(source().exportData()), passphrase)], 'backup.enc'), passphrase)
  assert.ok(isImportableBackup(backup))
  const target = profile()
  target().importData(backup)
  assert.equal(target().stepAnswers['1:q1'].answer, 'First round')
  assert.equal(target().stepAnswers['1:q1:r2'].round, 2)
  assert.equal(target().stepAnswers['1:q1:r2'].questionText, 'The question')
  assert.deepEqual(target().stepBooks['book-1'].signoffs[1], { name: 'Marcus', dateISO: '2026-12-02' })
  // Restoring again changes nothing, and another phone's different signoff does not replace this phone's own.
  target().importData(backup)
  assert.equal(Object.keys(target().stepAnswers).length, 2)
  const other = profile()
  other().saveStepAnswer(first)
  other().setStepSignoff('book-1', 1, { name: 'Other', dateISO: '2026-12-03' })
  other().importData(backup)
  assert.equal(other().stepBooks['book-1'].signoffs[1].name, 'Other', 'this phone keeps its own signoff')
  const used = profile()
  used().saveStepAnswer({ ...second, answer: 'Another second pass', updatedAtISO: '2026-12-03T00:00:00.000Z' })
  used().importData(backup)
  used().importData(backup)
  assert.equal(used().stepAnswers['1:q1:r2'].answer, 'Another second pass')
  assert.deepEqual(everyStepAnswer(used()).map((a) => a.answer).sort(), ['Another second pass', 'First round', 'Second round'])
  const saved = allBooks(used()).find((book) => book.id !== used().openBookId)
  assert.deepEqual(saved.answers['1:q1:r2'], second)
  const fresh = profile()
  fresh().importData(used().exportData())
  assert.deepEqual(fresh().stepBooks[saved.id].answers, saved.answers)
  const dressed = profile()
  dressed().setBookCover('book-1', { title: 'My own title', colour: 'graphite' })
  const marked = profile()
  marked().setStepSignoff('book-1', 1, { name: 'Sam', dateISO: '2026-12-04' })
  marked().importData(dressed().exportData())
  assert.equal(marked().stepBooks['book-1'].cover.title, 'My own title')
  assert.equal(marked().stepBooks['book-1'].signoffs[1].name, 'Sam')
  assert.equal(currentAnswer({ ...rekeyed, '1:q1:r3': { ...second, round: 3 } }, 1, 'q1').round, 3)
  assert.equal(currentAnswer(rekeyed, 1, 'q1').round, 2)
  console.log('PASS conflicting rounds restore once in a separate book, and a signoff keeps the restored cover')
  // A malformed round or wording is refused rather than losing the answer.
  const bad = structuredClone(backup)
  bad.stepAnswers['1:q1:r2'].round = 0
  assert.equal(isImportableBackup(bad), false)
  console.log('PASS rounds, wording and sponsor signoff survive backup and restore; a bad round is refused')
}

// Sponsor and friend numbers are what a member most needs on a new phone.
{
  const keeper = profile()
  keeper().addContact({ name: 'Synthetic Sponsor', phone: '0400 000 000', relationshipType: 'sponsor' })
  const fresh = profile()
  fresh().importData(await encryptedRoundTrip(keeper().exportData()))
  assert.deepEqual(
    Object.values(fresh().fellowshipContacts).map((c) => [c.name, c.phone, c.relationshipType]),
    [['Synthetic Sponsor', '0400 000 000', 'sponsor']],
  )
  console.log('PASS fellowship contacts survive an encrypted backup and restore')
}

// What the member wrote to the Writing Helper comes to the new phone. A backup can switch sharing off, never on.
{
  const keeper = profile()
  keeper().addAISponsorMessage({ role: 'user', content: 'Synthetic question' })
  keeper().updateCopilotSettings({ includeJournals: false, autoGenerateDigest: true })
  keeper().setWeeklyDigest({ summary: 'Synthetic week' })
  keeper().setDetectedPatterns([{ pattern: 'Synthetic pattern' }])
  const payload = await encryptedRoundTrip(keeper().exportData())
  const fresh = profile()
  fresh().importData(payload)
  fresh().importData(payload)
  assert.deepEqual(
    [fresh().aiSponsorChat.weeklyDigest, fresh().aiSponsorChat.detectedPatterns],
    [{ summary: 'Synthetic week' }, [{ pattern: 'Synthetic pattern' }]],
    'a phone without a summary or patterns gets the saved ones',
  )
  assert.deepEqual(
    Object.values(fresh().aiSponsorChat.messages).map((m) => [m.role, m.content]),
    [['user', 'Synthetic question']],
    'the chat comes back once, however often it is restored',
  )
  assert.deepEqual(fresh().aiSponsorChat.settings, { ...createDefaultCopilotSettings(), includeJournals: false })

  const used = profile()
  used().addAISponsorMessage({ role: 'user', content: 'Written on this phone' })
  used().updateCopilotSettings({ includeScenes: false })
  used().importData(payload)
  assert.equal(Object.keys(used().aiSponsorChat.messages).length, 2, 'both phones’ messages are kept')
  assert.equal(used().aiSponsorChat.settings.includeScenes, false, 'this phone’s opt-out stays')

  // A backup file is untrusted: a broken message must not reach the chat screen.
  const broken = profile()
  broken().importData({ ...payload, aiSponsorChat: { messages: { a: null, b: { id: 'b', role: 'system', content: 1 } } } })
  assert.deepEqual(broken().aiSponsorChat.messages, {})
  console.log('PASS Writing Helper chat survives backup and restore, and sharing is never widened')
}
