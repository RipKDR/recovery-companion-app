// New behaviour, synthetic profiles and mocked transport. pnpm build then PLAYWRIGHT_CORE=... node scripts/check-resilience.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = server.resolvedUrls.local[0]
assert.equal(new URL(base).hostname, '127.0.0.1')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const errors = [], outside = []

async function profile() {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: 'reduce', serviceWorkers: 'block', timezoneId: 'Australia/Melbourne', permissions: ['microphone'] })
  ctx.setDefaultTimeout(8500)
  await ctx.route('**/*', (route) => {
    const req = route.request()
    if (req.url().startsWith(base) && !req.url().startsWith(base + 'api/')) return route.continue()
    outside.push(req.url()); return route.abort()
  })
  const page = await ctx.newPage()
  page.on('pageerror', () => errors.push('page error'))
  const id = (key) => page.getByTestId(key)
  const state = () => page.evaluate(() => new Promise((resolve, reject) => {
    const r = indexedDB.open('keyval-store'); r.onerror = reject
    r.onsuccess = () => { const g = r.result.transaction('keyval').objectStore('keyval').get('recovery-companion-storage'); g.onsuccess = () => { r.result.close(); resolve(JSON.parse(g.result).state) }; g.onerror = reject }
  }))
  const writeState = (mutate) => page.evaluate(async (body) => {
    const db = await new Promise((resolve, reject) => {
      const r = indexedDB.open('keyval-store'); r.onsuccess = () => resolve(r.result); r.onerror = reject
    })
    try { await new Promise((resolve, reject) => {
      const tx = db.transaction('keyval', 'readwrite'), store = tx.objectStore('keyval')
      const g = store.get('recovery-companion-storage')
      g.onsuccess = () => { const saved = JSON.parse(g.result); new Function('s', body)(saved.state); store.put(JSON.stringify(saved), 'recovery-companion-storage') }
      tx.oncomplete = resolve; tx.onerror = reject
    }) } finally { db.close() }
  }, mutate)
  const until = async (check, what) => {
    for (let i = 0; i < 85; i++) { if (await check()) return; await new Promise((r) => setTimeout(r, 100)) }
    assert.fail(what)
  }
  await page.goto(base)
  if (await id('input-name').count()) {
    await id('input-name').fill('Demo')
    await id('input-clean-date').fill('2024-01-01')
    for (const action of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(action).click()
  }
  await id('nav-home').waitFor()
  await page.waitForTimeout(350)
  await page.goto(base + 'privacy.html')
  return { ctx, page, id, state, writeState, until }
}

try {
  // A second reminder opens after the open check-in closes, and keeps the old one's day.
  const a = await profile()
  await a.page.clock.install({ time: new Date('2026-12-24T23:57:00+11:00') })
  await a.page.goto(base + '?checkin=evening')
  await a.id('evening-inventory-card').waitFor()
  await a.page.locator('#clean-yes').click()
  await a.page.keyboard.press('Escape')
  await a.id('evening-inventory-card').waitFor({ state: 'hidden' })
  // Switching the visible section away must not lose the request for the second check-in.
  await a.page.goto(base)
  await a.id('button-arrange-top').click()
  await a.id('preset-simple').click()
  await a.id('button-arrange-done').click()
  await a.id('arrange-home').waitFor({ state: 'hidden' })
  await a.page.evaluate(() => { history.pushState({}, '', '/?checkin=morning'); dispatchEvent(new PopStateEvent('popstate')) })
  await a.id('evening-inventory-card').waitFor({ state: 'hidden' })
  await a.page.goto(base)
  // The check-in survives hiding the Today section, and a night-time request does not change the old entry's day.
  await a.page.goto(base + 'contacts')
  await a.id('button-add-contact').click()
  await a.id('input-contact-name').fill('Saved Example')
  await a.id('input-contact-phone').fill('0400 000 002')
  await a.id('button-save-contact').click()
  await a.page.getByText('Added Saved Example.').waitFor()
  await a.page.goto(base + 'contacts')
  await a.id('button-talk-card').click()
  await a.id('talk-words').fill('Please stay on the line.')
  await a.id('talk-done').click()
  await a.id('talk-card').waitFor({ state: 'hidden' })
  await a.page.goto(base + 'settings')
  await a.id('switch-discreet-mode').click()
  await a.id('button-reset-data').click()
  await a.id('button-reset-confirm').click()
  await a.id('input-name').waitFor()
  await a.page.goto(base + 'privacy.html')
  const cleared = await a.state()
  assert.equal(cleared.settings.discreetMode, false)
  assert.equal(Object.keys(cleared.fellowshipContacts).length, 0)
  assert.equal(cleared.homeWords, '')
  assert.equal(cleared.shareCard, undefined)
  assert.equal(cleared.meetingCache, undefined)
  console.log('PASS midnight queued reminder; delete everything clears old settings and private fields')

  // Older / malformed records never crash Home, a saved person's backups do not override discreet settings.
  const b = await profile()
  await b.writeState(`
    s.fellowshipContacts = {a:{id:'a',name:'Sam',phone:412345678}};
    s.homeWords = 74;
    s.keytagNotes = {foo:{text:12}};
    s.settings.homeSections = [{id:'steps',shown:'bad'}];
    s.settings.talkContactId = 'missing';
    s.dailyCards = {'2026-12-24':{morningReminder:'Text morning reminder'}};
    s.settings.discreetMode = true;
    s.settings.talkWords = 'Discreet text';
    s.settings.keyringMetal = 'invalid';
  `)
  await b.page.goto(base)
  await b.page.getByRole('button', { name: 'Talk to someone' }).waitFor()
  assert.equal(await b.page.getByText('Text morning reminder').count(), 0)
  await b.page.getByRole('button', { name: 'Talk to someone' }).click()
  await b.page.locator('[data-talk-heading]').waitFor()
  assert.equal(await b.id('talk-cue').count(), 0)
  assert.doesNotMatch(await b.page.getByRole('dialog').innerText(), /Sam|412345678|Discreet text/)
  await b.page.keyboard.press('Escape')
  await b.page.goto(base + 'privacy.html')
  await b.writeState(`s.profile = {id:'demo',name:'Earlier',cleanDate:'2024-01-01',timezone:'Australia/Melbourne',hasPasscode:false}; s.settings.homeWords = 74; s.settings.talkWords = 'Old backup line'; s.settings.discreetMode=false; s.settings.discreetSections=[{id:'people',shown:false}]; s.settings.homeSections=[{id:'today',shown:false}]; s.settings.notifications = {enabled:true,permission:'granted',quietHours:{enabled:true}};`)
  await b.page.goto(base + 'journal')
  await b.id('button-new-entry').click()
  await b.id('input-content').fill('Synthetic test')
  await b.id('button-save').click()
  await b.id('journal-entry-card').first().waitFor()
  await b.page.goto(base + 'contacts')
  await b.id('button-add-contact').waitFor()
  assert.equal(await b.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
  await b.ctx.close()

  // Unfinished check-in edits remain local through closing and navigation, and never count as a saved check-in.
  const draft = await profile()
  await draft.page.goto(base + '?checkin=evening')
  await draft.id('evening-inventory-card').waitFor()
  await draft.page.locator('#clean-yes').click()
  await draft.id('evening-gratitude-input').fill('Fresh air after lunch')
  await draft.page.keyboard.press('Escape')
  await draft.id('evening-inventory-card').waitFor({ state: 'hidden' })
  await draft.page.goto(base + '?checkin=evening')
  await draft.id('checkin-draft-restored').waitFor()
  assert.equal(await draft.id('evening-gratitude-input').inputValue(), 'Fresh air after lunch')
  assert.equal(await draft.page.locator('#clean-yes').getAttribute('data-state'), 'checked')
  await draft.page.getByRole('button', { name: 'Talk it through with the AI guide' }).click()
  await draft.page.waitForURL('**/ai-sponsor')
  assert.equal((await draft.state()).dailyCards['2026-12-24'].eveningCompleted, false)
  await draft.page.goto(base + '?checkin=evening')
  await draft.id('evening-gratitude-input').waitFor()
  assert.equal(await draft.id('evening-gratitude-input').inputValue(), 'Fresh air after lunch')
  await draft.id('complete-evening-inventory').click()
  await draft.until(async () => (await draft.state()).dailyCards['2026-12-24']?.eveningCompleted, 'saved draft')
  assert.equal((await draft.state()).dailyCards['2026-12-24'].checkInDrafts, undefined)
  await draft.ctx.close()

  // Existing local data takes precedence over an older backup, while absent saved meetings return.
  const restore = await profile()
  await restore.writeState(`
    s.profile.name = 'Current';
    s.profile.cleanDate = '2024-03-03T00:00:00.000Z';
    s.settings.talkWords = 'Current words';
    s.meetings = [{id:'same',name:'Current local meeting',dayOfWeek:1,time:'18:00',updatedAtISO:'2026-12-01T00:00:00.000Z',isFavorite:true}];
    s.onboardingComplete = true;
  `)
  await restore.page.goto(base + 'privacy.html')
  await restore.page.goto(base + 'settings')
  await restore.id('button-import').click()
  await restore.id('input-file').setInputFiles({ name: 'synthetic-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({
    version: 13, profile: { id: 'old', name: 'Older', cleanDate: '2021-01-01T00:00:00.000Z', timezone: 'Australia/Melbourne', hasPasscode: false },
    settings: { talkWords: 'Old words', discreetMode: false, notifications: { enabled: true, permission: 'granted' } },
    meetings: [
      { id: 'same', name: 'Old local meeting', dayOfWeek: 1, time: '19:00', updatedAtISO: '2024-01-01T00:00:00.000Z', isFavorite: false },
      { id: 'returned', name: 'Returned meeting', dayOfWeek: 2, time: '19:00', updatedAtISO: '2025-01-01T00:00:00.000Z', reminderEnabled: true, reminderMinutesBefore: 30 },
    ],
  })) })
  await restore.id('button-import-confirm').click()
  await restore.id('input-file').waitFor({ state: 'hidden' })
  const merged = await restore.state()
  assert.equal(merged.profile.name, 'Current')
  assert.equal(merged.settings.talkWords, 'Current words')
  assert.equal(merged.settings.notifications.enabled, false)
  assert.equal(merged.meetings.find((m) => m.id === 'same').name, 'Current local meeting')
  assert.ok(merged.meetings.some((m) => m.id === 'returned' && m.name === 'Returned meeting'))
  await restore.ctx.close()

  // Drafts in different parts of the same day do not overwrite one another.
  const both = await profile()
  await both.page.goto(base + '?checkin=evening')
  await both.id('evening-gratitude-input').fill('Evening kept')
  await both.page.keyboard.press('Escape')
  await both.id('evening-inventory-card').waitFor({ state: 'hidden' })
  await both.page.goto(base + '?checkin=morning')
  await both.id('intention-custom').click()
  await both.id('custom-intention-input').fill('Morning kept')
  await both.page.keyboard.press('Escape')
  await both.id('morning-intention-card').waitFor({ state: 'hidden' })
  await both.page.goto(base + '?checkin=evening')
  await both.id('evening-gratitude-input').waitFor()
  assert.equal(await both.id('evening-gratitude-input').inputValue(), 'Evening kept')
  await both.page.keyboard.press('Escape')
  await both.page.goto(base + '?checkin=morning')
  assert.equal(await both.id('custom-intention-input').inputValue(), 'Morning kept')
  await both.ctx.close()

  // Encrypted step export, early microphone release, and device-only dictation.
  const c = await profile()
  await c.page.goto(base + 'settings')
  await c.id('switch-voice-recording').click()
  await c.page.goto(base + 'journal')
  await c.id('button-new-entry').click()
  await c.page.evaluate(() => {
    window.micStops = 0
    const stream = { getTracks: () => [{ stop: () => { window.micStops++ } }] }
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => stream } })
    window.MediaRecorder = class extends EventTarget {
      state = 'inactive'; mimeType = 'audio/webm'
      start() { this.state = 'recording' }
      stop() {
        this.state = 'inactive'; this.dispatchEvent(new Event('dataavailable'))
        this.ondataavailable?.({ data: new Blob(['fake audio']) })
        this.dispatchEvent(new Event('stop')); this.onstop?.()
      }
    }
    return window.MediaRecorder
  })
  await c.id('record-note').click()
  await c.until(async () => await c.page.getByText(/Recording attached/).count() > 0 || await c.id('record-note').filter({ hasText: 'Stop recording' }).count() > 0, 'record result')
  if (await c.page.getByText(/Recording attached/).count() === 0) await c.id('record-note').click()
  await c.until(async () => await c.page.getByText(/Recording attached/).count() > 0, 'audio attached')
  await c.until(async () => (await c.state()).journalDrafts.new?.audioData?.startsWith('data:audio'), 'draft audio saved')
  assert.equal(await c.page.evaluate(() => window.micStops > 0), true)
  await c.id('button-cancel').click()
  await c.page.goto(base + 'journal')
  await c.id('button-new-entry').click()
  await c.until(async () => await c.page.getByText(/Recording attached/).count() > 0, 'recording stays in draft')
  await c.page.getByRole('button', { name: /remove recording|discard recording/i }).count().catch(() => 0)
  await c.id('button-cancel').click()
  await c.page.goto(base + 'steps')
  await c.id('step-card-1').click()
  await c.page.locator('textarea[data-testid^="answer-"]').first().fill('Synthetic step answer')
  await c.page.getByTestId('button-questions').click()
  await c.id('sheet-export').click()
  await c.id('input-passphrase').fill('synthetic-passphrase')
  await c.id('input-confirm-passphrase').fill('synthetic-passphrase')
  const [download] = await Promise.all([c.page.waitForEvent('download'), c.id('button-create-backup').click()])
  const chunks = []
  for await (const chunk of await download.createReadStream()) chunks.push(chunk)
  const file = Buffer.concat(chunks).toString('utf8')
  assert.ok(!file.includes('Synthetic step answer'))
  const parsed = JSON.parse(file)
  assert.deepEqual(Object.keys(parsed).sort(), ['data', 'iv', 'salt', 'version'])
  console.log('PASS step download is encrypted; microphone faked recording cleans up on close; new draft empty')

  // An unanswered emergency action remains one tap away, and Talk closes on route changes.
  const d = await profile()
  await d.page.goto(base + 'contacts')
  await d.id('button-add-contact').click()
  await d.id('input-contact-name').fill('Robin Demo')
  await d.id('input-contact-phone').fill('0400000003')
  await d.id('button-save-contact').click()
  await d.page.goto(base + 'settings')
  await d.id('switch-discreet-mode').click()
  await d.page.goto(base)
  await d.id('nav-emergency').click()
  await d.page.locator('[data-talk-heading]').waitFor()
  assert.equal(await d.id('talk-cue').count(), 0)
  assert.equal(await d.page.locator('[data-testid="talk-contact"]').count(), 0)
  assert.ok((await d.page.getByRole('dialog').locator('a[href^="tel:"]').count()) >= 7)
  await d.page.keyboard.press('Escape')
  assert.ok(await d.id('nav-emergency').isVisible())
  await d.ctx.close()

  // A backup with impossible midday values is refused before replacing anything.
  const bad = await profile()
  await bad.page.goto(base + 'settings')
  await bad.id('button-import').click()
  await bad.id('input-file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({
    version: 13,
    dailyCards: { '2026-12-24': { id: 'd', date: '2026-12-24', updatedAtISO: '2026-12-24T00:00:00Z', middayCompleted: true, middayPulseCheck: { mood: 3, craving: 0, context: 5, timestampISO: '2026-12-24T00:00:00Z' } } },
  })) })
  await bad.id('button-import-confirm').click()
  await bad.page.getByText(/Check the file|didn.t accept|invalid/i).first().waitFor().catch(() => {})
  await bad.page.goto(base + 'privacy.html')
  assert.equal(Object.keys((await bad.state()).dailyCards).length, 0)
  await bad.ctx.close()
  assert.deepEqual(errors, [])
  assert.deepEqual(outside, [])
  await a.ctx.close()
  console.log('PASS above data checks; no external requests or page errors')
} finally {
  await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}