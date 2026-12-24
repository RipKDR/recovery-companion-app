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
const { initialRecoveryData } = await import('../src/store/state.ts')
const { createDailyPracticeSlice } = await import('../src/store/slices/daily-practice.ts')
const { createAccountSlice } = await import('../src/store/slices/account.ts')
const { encryptData } = await import('../src/lib/export.ts')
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
  state = { ...state, ...createDailyPracticeSlice(set, get), ...createAccountSlice(set, get) }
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
