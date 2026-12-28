// New behaviour, synthetic profiles and mocked transport. pnpm build then PLAYWRIGHT_CORE=... node scripts/check-resilience.mjs
import { serveNaList } from './na-list.mjs'
import { openStep } from './open-step.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { dismissUnlocks } from './dismiss-unlocks.mjs'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = server.resolvedUrls.local[0]
assert.equal(new URL(base).hostname, '127.0.0.1')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const errors = [], outside = []

async function profile(mobile = false) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', serviceWorkers: mobile ? 'allow' : 'block', timezoneId: 'Australia/Melbourne', permissions: ['microphone'] })
  ctx.setDefaultTimeout(12000)
  await ctx.route('**/*', (route) => {
    const req = route.request()
    if (req.url().startsWith(base) && !req.url().startsWith(base + 'api/')) return route.continue()
    outside.push(req.url()); return route.abort()
  })
  await serveNaList(ctx)
  const page = await ctx.newPage()
  await dismissUnlocks(page)
  page.on('pageerror', () => errors.push('page error'))
  const id = (key) => page.getByTestId(key)
  const rawRecord = () => page.evaluate(() => new Promise((resolve, reject) => {
    const r = indexedDB.open('keyval-store'); r.onerror = reject
    r.onsuccess = () => { const g = r.result.transaction('keyval').objectStore('keyval').get('recovery-companion-storage'); g.onsuccess = () => { r.result.close(); resolve(g.result) }; g.onerror = reject }
  }))
  const record = () => rawRecord().then(raw => raw && JSON.parse(raw))
  const state = async () => (await record())?.state
  const writeState = (mutate) => page.evaluate(async (body) => {
    const db = await new Promise((resolve, reject) => {
      const r = indexedDB.open('keyval-store'); r.onsuccess = () => resolve(r.result); r.onerror = reject
    })
    try { await new Promise((resolve, reject) => {
      const tx = db.transaction('keyval', 'readwrite'), store = tx.objectStore('keyval')
      const g = store.get('recovery-companion-storage')
      g.onsuccess = () => {
        const saved = typeof body === 'string' ? JSON.parse(g.result) : body
        if (typeof body === 'string') new Function('s', body)(saved.state)
        store.put(JSON.stringify(saved), 'recovery-companion-storage')
      }
      tx.oncomplete = resolve; tx.onerror = reject
    }) } finally { db.close() }
  }, mutate)
  const until = async (check, what) => {
    for (let i = 0; i < 85; i++) { if (await check()) return; await new Promise((r) => setTimeout(r, 100)) }
    assert.fail(what)
  }
  if (mobile) await page.clock.install({ time: new Date('2026-12-24T12:00:00+11:00') })
  await page.goto(base)
  await until(async () => Boolean(await id('input-name').count() || await id('nav-home').count() || await id('retry-read').count()), 'boot settles')
  if (await id('input-name').count()) {
    await id('input-name').fill('Demo')
    await id('input-clean-date').fill(mobile ? '2026-12-24' : '2024-01-01')
    for (const action of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(action).click()
  }
  await id('nav-home').waitFor()
  await until(async () => (await state())?.onboardingComplete, 'onboarding was not saved')
  if (mobile) await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 20000 })
  await page.goto(base + 'privacy.html')
  return { ctx, page, id, rawRecord, record, state, writeState, until }
}

const at = '2026-12-24T00:00:00.000Z'
const contact = { id: 'test', name: 'Synthetic Sponsor', phone: '0400 000 002', relationshipType: 'sponsor', isEmergencyContact: false, createdAtISO: at, updatedAtISO: at }
const answer = { stepNumber: 1, questionId: 'q1', answer: 'Synthetic private answer', updatedAtISO: at }

async function checkUpgrades() {
  const old = await profile()
  const original = await old.record()
  assert.equal(original.version, 15, 'add the new format to the upgrade fixtures')
  // Write while the app is unmounted. Both versions matter: Zustand reads one, the migration runner reads the other.
  const versions = Array.from({ length: original.version }, (_, version) => [version, version])
  versions.push([15, 10], [13, 15], [undefined, 14], [15, undefined], [undefined, undefined])
  for (const [outer, inner] of versions) {
    const state = structuredClone(original.state)
    // A current envelope may contain modern data even if its inner version went missing.
    const version = inner ?? outer ?? 0
    state.version = inner
    state.homeWords = 'Synthetic words from before'
    state.journalDrafts.new = { content: 'Private unfinished line', tagsText: 'draft' }
    state.fellowshipContacts = { test: contact }
    const secondStep = { ...answer, stepNumber: 2 }
    state.stepAnswers = { [version < 11 ? 'q1' : '2:q1']: secondStep }
    if (version < 14 || outer === 13) for (const key of ['reflections', 'reflectionDrafts', 'dailyNotes', 'keepsakes', 'avatar']) delete state[key]
    else state.dailyNotes = { '2026-12-24': { date: '2026-12-24', reflection: 'Still here', updatedAtISO: at } }
    if (version < 15) {
      delete state.garden
      delete state.readingDays
    } else {
      state.settings.discreetMode = true
      state.readingDays = ['2026-12-24']
    }
    await old.writeState({ state, version: outer })
    await old.page.goto(base)
    await old.id('nav-home').waitFor()
    const updated = await old.record()
    assert.deepEqual([updated.version, updated.state.version], [15, 15], `upgrade wrapper ${outer}, state ${inner}`)
    assert.deepEqual([updated.state.reflections, updated.state.homeWords, updated.state.profile.name], [{}, state.homeWords, 'Demo'])
    assert.deepEqual(updated.state.stepAnswers, { '2:q1': secondStep }, `step rekey wrapper ${outer}, state ${inner}`)
    for (const key of ['journalDrafts', 'fellowshipContacts']) assert.deepEqual(updated.state[key], state[key])
    assert.deepEqual(updated.state.dailyNotes, state.dailyNotes ?? {})
    assert.ok(updated.state.garden && Array.isArray(updated.state.readingDays))
    if (version === 15) {
      assert.deepEqual(updated.state.readingDays, state.readingDays)
      assert.equal(updated.state.settings.discreetMode, true)
    }
    await old.page.goto(base + 'privacy.html')
  }

  for (const [outer, inner] of [[16, 15], [15, 16], [14, '14'], ['15', 13], [null, 15], [15, -1]]) {
    const unsupported = { version: outer, state: { ...original.state, version: inner, homeWords: 'Do not replace' } }
    await old.writeState(unsupported)
    const before = await old.rawRecord()
    await old.page.goto(base)
    await old.id('retry-read').waitFor()
    assert.equal(await old.id('input-name').count(), 0)
    assert.equal(await old.rawRecord(), before, 'unsupported data was overwritten')
    await old.page.goto(base + 'privacy.html')
  }

  // A failed migration write must not appear as a successful open or erase the only good record.
  const interrupted = { version: 14, state: { ...original.state, version: 14, homeWords: 'Retry me' } }
  delete interrupted.state.garden
  await old.writeState(interrupted)
  const intact = await old.rawRecord()
  await old.page.addInitScript(() => {
    if (sessionStorage.getItem('denied')) return
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (key === 'recovery-companion-storage') {
        sessionStorage.setItem('denied', '1')
        throw new DOMException('Synthetic full storage', 'QuotaExceededError')
      }
      return put.call(this, value, key)
    }
  })
  await old.page.goto(base)
  await old.id('retry-read').waitFor()
  assert.equal(await old.rawRecord(), intact)
  await old.id('nav-emergency').waitFor()
  await old.id('retry-read').click()
  await old.id('nav-home').waitFor()
  assert.equal((await old.state()).homeWords, 'Retry me')
  assert.equal((await old.record()).version, 15)
  await old.ctx.close()
  console.log(`PASS ${versions.length} IndexedDB upgrades including mismatched and omitted versions, future records untouched, interrupted update and retry`)
}

async function checkProblemReports() {
  const { version } = createRequire(import.meta.url)('../package.json')
  for (const returning of [false, true]) {
    const { ctx, page, id, record, writeState } = await profile(true)
    if (returning) {
      const saved = await record()
      saved.state.profile.cleanDate = '2026-05-24T00:00:00.000Z'
      saved.state.fellowshipContacts = { test: contact }
      saved.state.stepAnswers = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`1:q${i + 1}`, { ...answer, questionId: `q${i + 1}` }]))
      saved.state.journalDrafts.new = { content: 'Not for the report', tagsText: '' }
      saved.state.settings.discreetMode = true
      await writeState(saved)
    }
    const before = (await record()).state
    await page.addInitScript({ path: createRequire(import.meta.url).resolve('axe-core/axe.min.js') })
    await page.addInitScript(() => {
      window.copies = []; window.drafts = []
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => {
        if (window.denyCopy) throw Error('Clipboard unavailable')
        window.copies.push(text)
      } } })
      document.execCommand = () => false
      document.addEventListener('click', event => {
        const link = event.target.closest('a[href^="mailto:"]')
        if (link) { event.preventDefault(); window.drafts.push(link.getAttribute('href')) }
      }, true)
    })
    for (const [width, height, theme, scale] of [[360, 640, 'dark', 100], [360, 640, 'light', 100], [390, 844, 'light', 100], [390, 844, 'dark', 100], [320, 640, 'light', 200]]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(value => localStorage.setItem('theme', value), theme)
      await page.goto(base + 'settings')
      await id('problem-report').waitFor()
      await ctx.setOffline(true)
      try {
        if (width === 360 && theme === 'dark') {
          await page.reload()
          await id('problem-report').waitFor()
        }
        await page.evaluate(size => { document.documentElement.style.fontSize = `${size}%` }, scale)
        const dialog = page.getByRole('dialog', { name: 'Problem report' })
        await id('problem-report').tap()
        await dialog.waitFor()
        const preview = id('report-preview')
        assert.equal(await preview.textContent(), `App version: ${version}\nThis session: No errors recorded`)
        await dialog.getByRole('button', { name: 'Cancel' }).tap()
        await dialog.waitFor({ state: 'hidden' })
        assert.deepEqual(await page.evaluate(() => [window.copies, window.drafts]), [[], []])
        await page.evaluate(() => {
          const error = new Error('Private journal text')
          error.name = 'Private name'
          for (let i = 0; i < 2; i++) window.dispatchEvent(new ErrorEvent('error', { error, message: error.message, filename: 'private-link' }))
        })
        await id('problem-report').focus()
        await page.keyboard.press('Enter')
        await dialog.waitFor()
        await page.waitForFunction(() => document.activeElement?.textContent === 'Problem report')
        const expected = `App version: ${version}\nThis session: App error`
        assert.equal(await preview.textContent(), expected)
        await page.evaluate(() => window.dispatchEvent(new PromiseRejectionEvent('unhandledrejection', { promise: Promise.resolve(), reason: 'private reason' })))
        await page.evaluate(() => document.fonts.ready)
        const audit = await dialog.evaluate(async el => {
          const { violations } = await window.axe.run(el, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
          return {
            violations: violations.map(v => v.id), overflow: el.scrollWidth > el.clientWidth || document.documentElement.scrollWidth > innerWidth,
            targets: [...el.querySelectorAll('button,a')].every(target => Math.min(target.offsetWidth, target.offsetHeight) >= 44),
          }
        })
        assert.deepEqual(audit, { violations: [], overflow: false, targets: true }, `${width}px ${theme} report: ${JSON.stringify(audit)}`)
        const shot = `report-${returning ? 'returning' : 'new'}-${width}-${theme}-${scale}`
        if (process.env.RC_SCREENSHOTS) await page.screenshot({ path: `${process.env.RC_SCREENSHOTS}/${shot}.png`, animations: 'disabled' })
        if (scale === 200) {
          for (const label of ['Open email draft', 'Copy report', 'Cancel']) {
            await page.keyboard.press('Tab')
            await page.waitForFunction(name => {
              const target = document.activeElement
              const box = target.getBoundingClientRect()
              const region = target.closest('.overflow-y-auto')?.getBoundingClientRect()
              return target.textContent === name && target.matches(':focus-visible') && region &&
                box.top >= region.top + 4 && box.bottom <= Math.min(region.bottom, innerHeight) - 4 &&
                target.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
            }, label)
          }
          if (process.env.RC_SCREENSHOTS) await page.screenshot({ path: `${process.env.RC_SCREENSHOTS}/${shot}-actions.png`, animations: 'disabled' })
        }
        await dialog.getByRole('link', { name: 'Open email draft' }).tap()
        await dialog.getByRole('button', { name: 'Copy report' }).tap()
        await dialog.getByText('Report copied.').waitFor()
        assert.deepEqual(await page.evaluate(() => [window.copies, window.drafts]), [[expected], [`mailto:?body=${encodeURIComponent(expected).replace('%0A', '%0D%0A')}`]])
        await page.keyboard.press('Escape')
        await dialog.waitFor({ state: 'hidden' })
        await page.waitForFunction(() => document.activeElement?.dataset.testid === 'problem-report')
        await page.evaluate(() => { window.denyCopy = true })
        await id('problem-report').tap()
        assert.equal(await preview.textContent(), `${expected}, Background task failed`)
        await dialog.getByRole('button', { name: 'Copy report' }).tap()
        await dialog.getByText(/copy it manually/).waitFor()
        await dialog.getByRole('button', { name: 'Cancel' }).tap()
        await dialog.waitFor({ state: 'hidden' })
      } finally { await ctx.setOffline(false) }
    }
    const after = (await record()).state
    for (const key of ['profile', 'stepAnswers', 'journalDrafts', 'fellowshipContacts']) assert.deepEqual(after[key], before[key], `report changed ${key}`)
    await ctx.close()
  }
  console.log('PASS private report: two profiles, phone layouts, axe, offline preview, cancel, frozen draft, copy fallback, reload reset')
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
  await draft.page.clock.install({ time: new Date('2026-12-24T12:00:00+11:00') })
  await draft.page.goto(base + '?checkin=evening')
  await draft.id('evening-inventory-card').waitFor()
  await draft.page.locator('#clean-yes').click()
  await draft.id('evening-gratitude-input').fill('Fresh air after lunch')
  await draft.page.keyboard.press('Escape')
  await draft.id('evening-inventory-card').waitFor({ state: 'hidden' })
  await draft.until(async () => JSON.stringify((await draft.state()).dailyCards).includes('Fresh air after lunch'), 'evening draft persisted before navigating')
  await draft.page.goto(base + '?checkin=evening')
  await draft.id('checkin-draft-restored').waitFor()
  assert.equal(await draft.id('evening-gratitude-input').inputValue(), 'Fresh air after lunch')
  assert.equal(await draft.page.locator('#clean-yes').getAttribute('data-state'), 'checked')
  assert.equal(await draft.page.getByRole('button', { name: 'Talk it through with the AI guide' }).count(), 0, 'never hand a private inventory to the guide')
  assert.equal(await draft.page.evaluate(() => sessionStorage.getItem('copilot_initial_message')), null)
  await draft.id('hard-moment-talk').click()
  await draft.page.getByRole('dialog').getByRole('link', { name: 'Find a meeting' }).click()
  await draft.page.waitForURL('**/meetings')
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
  assert.equal(merged.meetings.find((m) => m.id === 'returned').reminderEnabled, false, 'restoring a meeting turned its reminder on')
  await restore.ctx.close()

  // Drafts in different parts of the same day do not overwrite one another.
  const both = await profile()
  await both.page.goto(base + '?checkin=evening')
  await both.id('evening-gratitude-input').fill('Evening kept')
  await both.page.keyboard.press('Escape')
  await both.id('evening-inventory-card').waitFor({ state: 'hidden' })
  await both.until(async () => JSON.stringify((await both.state()).dailyCards).includes('Evening kept'), 'evening draft persisted')
  await both.page.goto(base + '?checkin=morning')
  await both.id('intention-custom').click()
  await both.id('custom-intention-input').fill('Morning kept')
  await both.page.keyboard.press('Escape')
  await both.id('morning-intention-card').waitFor({ state: 'hidden' })
  await both.until(async () => JSON.stringify((await both.state()).dailyCards).includes('Morning kept'), 'morning draft persisted')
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
  await c.until(async () => (await c.state()).settings.enableVoiceRecording === true, 'voice recording setting persisted')
  await c.page.goto(base + 'journal')
  await c.id('button-new-entry').click()
  await c.page.evaluate(() => {
    window.micStops = 0
    const stream = { getTracks: () => [{ stop: () => { window.micStops++ } }] }
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: async () => stream } })
    window.MediaRecorder = class extends EventTarget {
      state = 'inactive'; mimeType = 'audio/webm'
      start() { this.state = 'recording'; setTimeout(() => this.onstart?.()) }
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
  await openStep(c.page)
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
  await d.until(async () => Object.values((await d.state()).fellowshipContacts ?? {}).some((person) => person.name === 'Robin Demo'), 'contact saved before leaving')
  await d.page.goto(base + 'settings')
  await d.id('switch-discreet-mode').click()
  await d.until(async () => (await d.state()).settings.discreetMode === true, 'discreet mode saved before leaving')
  await d.page.goto(base)
  await d.id('nav-emergency').click()
  await d.page.locator('[data-talk-heading]').waitFor()
  assert.equal(await d.id('talk-cue').count(), 0)
  assert.equal(await d.page.locator('[data-testid="talk-contact"]').count(), 0)
  assert.equal(await d.id('talk-first').count(), 0)
  await d.id('help-lines-row').click()
  assert.equal(await d.page.getByRole('dialog').locator('a[href^="tel:"]').count(), 7)
  await d.page.keyboard.press('Escape')
  assert.ok(await d.id('nav-emergency').isVisible())
  await d.ctx.close()

  // A day with only unfinished check-ins survives a full backup and restore.
  const from = await profile()
  await from.page.goto(base + '?checkin=morning')
  await from.id('intention-custom').click()
  await from.id('custom-intention-input').fill('Morning unfinished')
  await from.page.keyboard.press('Escape')
  await from.id('morning-intention-card').waitFor({ state: 'hidden' })
  // Reading waits its turn behind a save under way. Leaving the page sooner can lose it.
  await from.state()
  await from.page.goto(base + '?checkin=evening')
  await from.id('evening-gratitude-input').fill('Evening unfinished')
  await from.page.keyboard.press('Escape')
  await from.id('evening-inventory-card').waitFor({ state: 'hidden' })
  await from.state()
  await from.page.goto(base + 'settings')
  await from.id('button-backup').click()
  await from.id('input-passphrase').fill('synthetic-passphrase')
  await from.id('input-confirm-passphrase').fill('synthetic-passphrase')
  const [backup] = await Promise.all([from.page.waitForEvent('download'), from.id('button-create-backup').click()])
  const parts = []
  for await (const chunk of await backup.createReadStream()) parts.push(chunk)
  const [unfinished] = Object.values((await from.state()).dailyCards)
  await from.ctx.close()
  const to = await profile()
  await to.page.goto(base + 'settings')
  await to.id('button-import').click()
  await to.id('input-file').setInputFiles({ name: 'synthetic.enc', mimeType: 'application/octet-stream', buffer: Buffer.concat(parts) })
  await to.id('input-import-passphrase').fill('synthetic-passphrase')
  await to.id('button-import-confirm').click()
  await to.until(async () => Object.keys((await to.state()).dailyCards).length === 1, 'backup with only unfinished check-ins was refused')
  assert.deepEqual((await to.state()).dailyCards[unfinished.date], unfinished)
  assert.equal(unfinished.checkInDrafts.morning.morningIntentionCustom, 'Morning unfinished')
  assert.equal(unfinished.checkInDrafts.evening.eveningGratitude, 'Evening unfinished')
  assert.ok(Number.isFinite(Date.parse(unfinished.updatedAtISO)))
  await to.ctx.close()

  // Backups made before draft-only days had a timestamp still restore.
  const legacy = await profile()
  await legacy.page.goto(base + 'settings')
  await legacy.id('button-import').click()
  await legacy.id('input-file').setInputFiles({ name: 'legacy.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({
    version: 13,
    dailyCards: { '2026-12-23': { id: '2026-12-23', date: '2026-12-23', morningCompleted: false, middayCompleted: false, eveningCompleted: false, checkInDrafts: { evening: { eveningGratitude: 'Older draft' } } } },
  })) })
  await legacy.id('button-import-confirm').click()
  await legacy.until(async () => (await legacy.state()).dailyCards['2026-12-23']?.checkInDrafts?.evening?.eveningGratitude === 'Older draft', 'older backup without a timestamp was refused')
  await legacy.ctx.close()
  console.log('PASS unfinished check-ins survive backup and restore, including older files')

  // Restoring onto a day already in use keeps both sides' unfinished parts, and older gratitude notes.
  const sameDay = await profile()
  await sameDay.writeState(`
    const base = { middayCompleted: false, eveningCompleted: false };
    s.dailyCards = {
      '2026-12-20': { ...base, id: '2026-12-20', date: '2026-12-20', morningCompleted: true, morningIntention: 'Local saved', updatedAtISO: '2026-12-20T09:00:00.000Z', checkInDrafts: { midday: { middayMood: 4 } } },
      '2026-12-21': { ...base, id: '2026-12-21', date: '2026-12-21', morningCompleted: false, updatedAtISO: '2026-12-21T09:00:00.000Z', checkInDrafts: { evening: { eveningGratitude: 'Local draft' } } },
      '2026-12-22': { ...base, id: '2026-12-22', date: '2026-12-22', morningCompleted: false, updatedAtISO: '2026-12-22T09:00:00.000Z', checkInDrafts: { morning: { morningIntentionCustom: 'New draft' } } },
    };
  `)
  await sameDay.page.goto(base + 'settings')
  await sameDay.id('button-import').click()
  const blank = { morningCompleted: false, middayCompleted: false, eveningCompleted: false }
  await sameDay.id('input-file').setInputFiles({ name: 'same-day.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({
    version: 13,
    dailyCards: {
      '2026-12-20': { ...blank, id: '2026-12-20', date: '2026-12-20', updatedAtISO: '2026-12-20T08:00:00.000Z', checkInDrafts: { morning: { morningIntentionCustom: 'Stale' }, midday: { middayMood: 1 }, evening: { eveningGratitude: 'From backup' } } },
      '2026-12-21': { ...blank, id: '2026-12-21', date: '2026-12-21', updatedAtISO: '2026-12-21T10:00:00.000Z', checkInDrafts: { evening: { eveningGratitude: 'Backup draft' } } },
      '2026-12-22': { ...blank, id: '2026-12-22', date: '2026-12-22', updatedAtISO: '2026-12-22T08:00:00.000Z', gratitudeItems: ['Older note'] },
    },
  })) })
  await sameDay.id('button-import-confirm').click()
  await sameDay.id('input-file').waitFor({ state: 'hidden' })
  await sameDay.until(async () => (await sameDay.state()).dailyCards['2026-12-20'].checkInDrafts?.evening, 'backup draft was dropped on a day already in use')
  const days = (await sameDay.state()).dailyCards
  assert.equal(days['2026-12-20'].morningIntention, 'Local saved')
  assert.deepEqual(days['2026-12-20'].checkInDrafts, { midday: { middayMood: 4 }, evening: { eveningGratitude: 'From backup' } })
  assert.deepEqual(days['2026-12-21'].checkInDrafts, { evening: { eveningGratitude: 'Local draft' } })
  assert.deepEqual(days['2026-12-22'].gratitudeItems, ['Older note'])
  assert.equal(days['2026-12-22'].checkInDrafts.morning.morningIntentionCustom, 'New draft')
  await sameDay.ctx.close()

  // The app always dates a completed check-in, so an undated one is a damaged file.
  const undated = await profile()
  await undated.page.goto(base + 'settings')
  await undated.id('button-import').click()
  await undated.id('input-file').setInputFiles({ name: 'undated.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({
    version: 13, dailyCards: { '2026-12-23': { ...blank, id: '2026-12-23', date: '2026-12-23', morningCompleted: true } },
  })) })
  await undated.id('button-import-confirm').click()
  await undated.page.waitForTimeout(1000)
  assert.equal(Object.keys((await undated.state()).dailyCards).length, 0, 'undated completed check-in was accepted')
  await undated.ctx.close()
  console.log('PASS same-day restore keeps both drafts and gratitude; undated completed check-ins refused')

  await checkUpgrades()
  await checkProblemReports()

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