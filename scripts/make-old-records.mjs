// Rebuilds scripts/fixtures/old-records.json: what earlier releases really wrote to the phone. Run by hand, with the full
// git history: node scripts/make-old-records.mjs
// Each release's own store is loaded from its commit and used through its own actions, so the shape is that release's and
// not a guess. An action a release did not have is skipped. Everything in the records is invented, and the clock and the
// random ids are fixed, so a rebuild changes nothing.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { registerHooks, stripTypeScriptTypes } from 'node:module'

const root = new URL('../', import.meta.url)
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 26 })

// The last commit on master with each shape, except where a note says otherwise. Nothing older than version 10 is in git.
const RELEASES = [
  { id: 'v10', commit: '4c0f408', version: 10, note: 'First release. Step answers keyed by question alone; the old in-app sponsor connection.' },
  { id: 'v11', commit: 'e029248', version: 11, note: 'Sponsor link. Onboarding still took a clean date in the future.' },
  { id: 'v12', commit: '6af4bfd', version: 12, note: 'Clean dates checked. Ran for most of December, up to release 1.0.' },
  { id: 'v13', commit: '378ec7d', version: 13, note: 'Release 1.0. Discreet mode, drafts, keytag notes, home words and a share card.' },
  { id: 'v14', commit: '5cc5bc6', version: 14, note: 'Reflections, daily notes, the figure and keepsakes.' },
  { id: 'v15-before-books', commit: 'a16d399', version: 15, note: 'Garden, reading days and the room. No step books or voices, though the version number is today’s.' },
]

const files = new Map(RELEASES.map(({ commit }) => [commit, new Set(git('ls-tree', '-r', '--name-only', commit, 'src').split('\n'))]))
registerHooks({
  resolve(specifier, context, next) {
    const from = context.parentURL?.startsWith('old:') ? new URL(context.parentURL) : undefined
    if (!from) return specifier.startsWith('old:') ? { url: specifier, shortCircuit: true } : next(specifier, context)
    const [, commit] = from.pathname.split('/')
    const path = specifier.startsWith('@/') ? `/${commit}/src/${specifier.slice(2)}`
      : specifier.startsWith('.') ? new URL(specifier, `file://${from.pathname}`).pathname : undefined
    if (!path) return next(specifier, { ...context, parentURL: import.meta.url })
    const file = ['', '.ts', '/index.ts'].map((end) => path.slice(commit.length + 2) + end).find((name) => files.get(commit).has(name))
    if (!file) throw new Error(`${specifier} is not in ${commit}`)
    return { url: `old:/${commit}/${file}`, shortCircuit: true }
  },
  load(url, context, next) {
    if (!url.startsWith('old:')) return next(url, context)
    const [, commit, ...path] = new URL(url).pathname.split('/')
    const source = git('show', `${commit}:${path.join('/')}`).replaceAll('import.meta.env', '({})')
    return { format: 'module', source: stripTypeScriptTypes(source), shortCircuit: true }
  },
})

const RealDate = Date
let clock = 0
globalThis.Date = class extends RealDate {
  constructor(...args) { super(...(args.length ? args : [clock += 1000])) }
  static now() { return clock += 1000 }
}
let seed = 1
Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
// No IndexedDB here, so every release falls back to localStorage. The text written is the same.
const disk = new Map()
globalThis.localStorage = { getItem: (key) => disk.get(key) ?? null, setItem: (key, value) => disk.set(key, value), removeItem: (key) => disk.delete(key) }

const meeting = (id, name, more) => ({
  id, name, dayOfWeek: 3, time: '19:30', format: 'in-person', program: 'NA', source: 'bmlt', isFavorite: false, reminderEnabled: false,
  reminderMinutesBefore: 30, location: { name: 'Sample Hall', address: '1 Sample Street', city: 'Brunswick', state: 'VIC', country: 'Australia', lat: -37.767, lng: 144.96 }, ...more,
})

/** A few weeks of somebody using the app, through whatever this release could do. */
async function live(store, { id }, day) {
  const s = store.getState()
  const cleanDate = id === 'v11' ? '2099-03-01T00:00:00.000Z' : '2026-06-01T00:00:00.000Z'
  s.setProfile({ id: 'user_1', name: 'Robin Sample', cleanDate, timezone: 'Australia/Melbourne', hasPasscode: false, sponsorName: 'Sam Sample', sponsorPhone: '0400 000 001' })
  s.updateDailyCard('2026-11-30', { gratitudeItems: ['Sample gratitude'] })
  s.completeOnboarding()
  // Two consecutive journal days give the upgrade a longest count and history to preserve.
  s.addJournalEntry({ date: new Date().toISOString(), content: 'Sample earlier entry', tags: [] })
  s.updateStreakForJournal()
  s.unlockAchievement({ id: 'unlock_1', achievementId: 'journal-starter', unlockedAtISO: new Date().toISOString() })
  clock += 86_400_000
  // Both steps have a q1. The first release kept only the one written last.
  for (const [stepNumber, questionId, answer] of [[1, 'q1', 'Step one, sample'], [1, 'q2', 'Step one again, sample'], [2, 'q1', 'Step two, sample']]) {
    s.saveStepAnswer({ stepNumber, questionId, answer, updatedAtISO: new Date().toISOString() })
  }
  s.updateStreakForStepWork()
  s.setMorningIntention(day, 'custom', 'Sample intention', 'Sample reminder')
  s.setMiddayPulseCheck(day, 4, 2, ['work'])
  s.setEveningInventory(day, 'yes', { meetings: true, sponsor: false, recoveryFriends: true }, 'Sample evening', 'Sample change')
  s.addJournalEntry({ date: new Date().toISOString(), content: 'Sample journal entry', mood: 7, tags: ['sample'], isTrigger: true, triggerType: 'Stress', triggerIntensity: 4, copingActions: ['Sample walk'] })
  s.updateStreakForJournal()
  s.addContact({ name: 'Sam Sample', phone: '0400 000 001', relationshipType: 'sponsor', isEmergencyContact: true, notes: 'Sample contact note' })
  s.toggleFavoriteQuote('quote-1')
  s.saveWorksheetResponse({ templateId: 'demo-halt', responses: { hungry: 'Sample answer' } })
  // The meeting log wrote the store itself in every release.
  store.setState((state) => ({ meetings: [...state.meetings, { ...meeting('log-1', 'Sample Home Group'), date: '2026-12-01', notes: 'Sample meeting note' }] }))
  s.updateStreakForMeeting()
  s.setMeetingCache({ meetings: [meeting('na-1', 'Sample Hall Group', { distanceKm: 1.3 })], cachedAtISO: new Date().toISOString(), expiresAtISO: new Date(clock + 86_400_000).toISOString(), radiusKm: 25 })
  s.addFavoriteMeeting('na-1')
  s.setMeetingReminder('na-1', true, 30)
  s.updateSettings({ theme: 'dark', enableVoiceRecording: true })
  s.updateNotificationSettings({ morningCheckIn: { enabled: true, time: '09:15' } })
  s.updateAnalyticsSettings({ enabled: true })
  s.celebrateMilestone({ id: 'streak-journaling-7', type: 'streak', milestone: '7', celebratedAtISO: new Date().toISOString() })
  s.completeChallenge('challenge-1', 'Sample challenge note')
  s.awardPoints({ amount: 10, reason: 'Sample reason', source: 'achievement', relatedId: 'journal-starter' })
  s.trackAnalyticsEvent('journal_entry_created', { hasSponsor: true })
  s.addAISponsorMessage({ role: 'user', content: 'Sample question' })
  s.addAISponsorMessage({ role: 'assistant', content: 'Sample reply' })
  s.createSafetyPlan({ contacts: [{ name: 'Sam Sample', phone: '0400 000 001' }], reasonsNotToUse: ['Sample reason'], actionsBeforeUsing: [{ id: 'a1', label: 'Sample action' }], messageFromSoberMe: 'Sample message to myself', crisisResources: [], active: true })
  const scene = s.createRecoveryScene({ label: 'Sample scene', triggers: ['Sample trigger'], earlyWarningSigns: [], actions: [], messageFromSoberMe: 'Sample', active: true })
  s.recordSceneOutcome(s.activateScene(scene, 'manual'), 'helped')
  s.recordToolOutcome(s.recordToolUsage('Box breathing', { mood: 3 }), { result: 'better' })

  // Version 10 only.
  s.generateSponsorCode?.()
  // From version 11. A token is 43 characters; this one opens nothing.
  s.setSponsorLink?.({ id: 'A'.repeat(22), key: 'B'.repeat(43), writeToken: 'C'.repeat(43), createdAtISO: new Date().toISOString(), publishedAtISO: new Date().toISOString() })
  // Release 1.0.
  s.setJournalDraft?.('new', { content: 'Sample unfinished entry', tagsText: 'draft' })
  s.setCheckInDraft?.('2026-12-02', 'evening', { eveningGratitude: 'Sample unfinished check-in' })
  s.setKeytagNote?.('90d', 'Sample keytag note')
  s.setHomeWords?.('Sample words for Home')
  s.setShareCard?.({ name: 'Robin', phone: '0400 000 002' })
  // Version 14.
  s.setReflectionDraft?.('new', { date: day, spoke: 'Sample line that spoke', share: 'Sample share' })
  s.saveReflection?.('new')
  s.setReflectionDraft?.('new', { date: day, spoke: 'Sample unfinished reflection' })
  s.setDailyNote?.(day, { readingTitle: 'Sample title', reflection: 'Sample daily note' })
  s.setAvatar?.({ skin: 'a', hair: 'a', hairColour: 'a', face: 'a', glasses: 'a', clothing: 'a', clothingColour: 'a', wearing: ['scarf'] })
  s.findKeepsakes?.(['scarf'])
  // Version 15.
  s.addToGarden?.({ seeds: ['30d'], visitors: ['wren'] })
  s.plant?.(0, '30d')
  s.markReadingOpened?.(day)
  s.setRoom?.({ startedAtISO: new Date().toISOString(), meetingName: 'Sample Home Group', lines: ['Sample line'], draft: 'Sample half line', share: 'Sample share', marked: [3] })
  await new Promise((done) => setTimeout(done, 50))
}

/**
 * Before version 10 there is no code to run, only the steps version 10 took to bring those records forward. This undoes
 * them: a record from the app before it had a version, which zustand marks 0 on the outside and nothing on the inside.
 */
function beforeVersions({ state }) {
  const old = structuredClone(state)
  for (const key of ['version', 'celebratedMilestones', 'unlockedAchievements', 'completedChallenges', 'analyticsEvents', 'recoveryPoints']) delete old[key]
  delete old.streaks.recoveryRhythm
  for (const key of ['middayPulseCheck', 'jitaiNotifications', 'meetingReminders']) delete old.settings.notifications[key]
  delete old.settings.enableVoiceRecording
  delete old.settings.analytics
  for (const card of Object.values(old.dailyCards)) {
    delete card.middayCompleted
    delete card.middayPulseCheck
  }
  return { state: old, version: 0 }
}

const records = []
for (const release of RELEASES) {
  disk.clear()
  clock = RealDate.parse('2026-12-02T00:00:00.000Z')
  seed = 1
  const { useRecoveryStore } = await import(`old:/${release.commit}/src/store/index.ts`)
  await useRecoveryStore.persist.rehydrate()
  await live(useRecoveryStore, release, '2026-12-01')
  const record = JSON.parse(disk.get('recovery-companion-storage'))
  assert.deepEqual([record.version, record.state.version], [release.version, release.version], release.id)
  records.push({ ...release, record })
}
const [first] = records
const unversioned = beforeVersions(first.record)
const { migrateState } = await import(`old:/${first.commit}/src/store/migrations.ts`)
assert.equal(migrateState(structuredClone(unversioned.state)).version, 10, 'the first release opens it')
records.unshift({
  id: 'unversioned', commit: first.commit, version: 0, record: unversioned,
  note: 'Inferred, not run: version 10 with everything its migrations 1 to 10 add taken away again.',
})
writeFileSync(new URL('fixtures/old-records.json', import.meta.url), `${JSON.stringify(records, null, 1)}\n`)
console.log(records.map(({ id, commit, record }) => `${id} ${commit}: ${Object.keys(record.state).length} fields`).join('\n'))
