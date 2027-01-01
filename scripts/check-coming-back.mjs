// Coming back: a later clean date or an evening that says "No" opens one calm page, once. A person, a meeting and a saved
// voice are one tap each, the safety words are there, nothing is taken, and discreet mode gives nothing away.
// Synthetic data in throwaway profiles on touch screens. Only the local build is reachable, and nothing is ever dialled.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { preview } from 'vite'
import { serveNaList } from './na-list.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const out = process.env.RC_SCREENSHOTS
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome' })
const problems = []

async function open({ width = 360, height = 640, theme = 'dark', reducedMotion = 'reduce', timezoneId = 'Australia/Melbourne' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, reducedMotion, timezoneId, locale: 'en-AU', serviceWorkers: 'block' })
  await ctx.route('**/*', (route) => {
    const target = route.request().url()
    if (target.startsWith(url) && !target.startsWith(`${url}api/`)) return route.continue()
    problems.push(`tried to reach ${target}`)
    return route.abort()
  })
  await serveNaList(ctx)
  await ctx.addInitScript((theme) => {
    localStorage.setItem('theme', theme)
    // A call is noted, never placed.
    addEventListener('click', (event) => {
      const link = event.target.closest?.('a[href^="tel:"]')
      if (link) { event.preventDefault(); window.dialled = link.getAttribute('href') }
    }, true)
  }, theme)
  const page = await ctx.newPage()
  page.setDefaultTimeout(15_000)
  await page.clock.setFixedTime(new Date('2026-12-23T18:30:00+11:00'))
  page.on('pageerror', (error) => problems.push(error.message))
  const id = (key) => page.getByTestId(key)
  const saved = (source = '') =>
    page.evaluate((source) => new Promise((done, fail) => {
      const request = indexedDB.open('keyval-store')
      request.onsuccess = () => {
        const store = () => request.result.transaction('keyval', 'readwrite').objectStore('keyval')
        const get = store().get('recovery-companion-storage')
        get.onsuccess = () => {
          const value = typeof get.result === 'string' ? JSON.parse(get.result) : get.result
          if (!source) { request.result.close(); return done(value.state) }
          new Function('state', source)(value.state)
          const put = store().put(typeof get.result === 'string' ? JSON.stringify(value) : value, 'recovery-companion-storage')
          put.onsuccess = () => { request.result.close(); done(value.state) }
          put.onerror = () => fail(put.error)
        }
      }
    }), source)
  const until = async (test, what) => {
    for (let tries = 0; tries < 60; tries++) {
      if (test(await saved())) return
      await page.waitForTimeout(100)
    }
    assert.fail(what)
  }
  await page.goto(url)
  await id('input-name').fill('Demo')
  await id('input-clean-date').fill('2026-03-01')
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
  await until((state) => state.onboardingComplete && state.celebratedMilestones['seen-baseline'], 'setup was not saved')
  return { ctx, page, id, saved, until }
}

/** Two people, a journal page, and two voices: the newest has lost its recording, so the other is the one to play. */
async function furnish({ page, saved }) {
  await page.evaluate(() => new Promise((done, fail) => {
    // One second of a quiet tone.
    const rate = 8000
    const wav = new DataView(new ArrayBuffer(44 + rate * 2))
    const text = (at, word) => [...word].forEach((letter, i) => wav.setUint8(at + i, letter.charCodeAt(0)))
    text(0, 'RIFF'); wav.setUint32(4, 36 + rate * 2, true); text(8, 'WAVEfmt '); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true)
    wav.setUint32(24, rate, true); wav.setUint32(28, rate * 2, true); wav.setUint16(32, 2, true); wav.setUint16(34, 16, true); text(36, 'data'); wav.setUint32(40, rate * 2, true)
    for (let i = 0; i < rate; i++) wav.setInt16(44 + i * 2, Math.sin(i / 6) * 2000, true)
    const request = indexedDB.open('recovery-companion-media')
    request.onupgradeneeded = () => request.result.createObjectStore('media')
    request.onerror = () => fail(request.error)
    request.onsuccess = () => {
      const put = request.result.transaction('media', 'readwrite').objectStore('media').put({ type: 'audio/wav', bytes: wav.buffer }, 'media_kept')
      put.onsuccess = () => { request.result.close(); done() }
    }
  }))
  await saved(`
    const at = '2026-10-01T00:00:00.000Z'
    state.fellowshipContacts = {
      a: { id: 'a', name: 'Dana Example', phone: '0400 000 021', relationshipType: 'sponsor', createdAtISO: at, updatedAtISO: at },
      b: { id: 'b', name: 'Lee Sample', phone: '0400 000 022', relationshipType: 'friend', createdAtISO: at, updatedAtISO: at } }
    const voice = { tagId: '6m', duration: 1, source: 'file', updatedAtISO: at }
    state.voiceNotes = {
      gone: { ...voice, id: 'gone', from: 'Lee Sample', mediaId: 'media_gone', receivedAtISO: '2026-12-02T00:00:00.000Z' },
      kept: { ...voice, id: 'kept', from: 'Dana Example', mediaId: 'media_kept', receivedAtISO: '2026-12-01T00:00:00.000Z' } }
    state.keytagNotes = { '6m': { text: 'Tea with Dana', updatedAtISO: at } }
    state.journalEntries = { j: { id: 'j', content: 'A made-up page', tags: [], createdAtISO: at, updatedAtISO: at } }
  `)
}

async function changeDate({ page, id }, date) {
  await page.goto(url + 'settings')
  await id('button-edit-profile').tap()
  const before = await id('input-profile-clean-date').inputValue()
  await id('input-profile-clean-date').fill(date)
  if (date > before) {
    assert.equal(await id('button-save-profile').isDisabled(), true)
    await page.getByRole('radio', { name: 'New start' }).tap()
  }
  await id('button-save-profile').tap()
  await id('input-profile-clean-date').waitFor({ state: 'hidden' })
}
async function evening({ page, id }, answer) {
  await page.goto(`${url}?checkin=evening`)
  await page.locator(answer).tap()
  await id('complete-evening-inventory').tap()
  await id('evening-inventory-card').waitFor({ state: 'hidden' })
}
const denyWrites = () => {
  const put = IDBObjectStore.prototype.put
  IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError') }
  window.freeSpace = () => { IDBObjectStore.prototype.put = put }
}
const quiet = async ({ page, id }, what) => {
  await page.waitForTimeout(700)
  assert.equal(await id('coming-back').count(), 0, what)
}
async function look({ page }, name) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(550)
  await page.evaluate(axe)
  const report = await page.evaluate(async () => {
    const audit = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
    const small = [...document.querySelectorAll('main :is(a,button,summary)')].filter((el) => el.getClientRects().length && !el.closest('p'))
      .map((el) => [el.dataset.testid ?? el.innerText, Math.round(el.getBoundingClientRect().height)]).filter(([, tall]) => tall < 44)
    return { overflow: document.documentElement.scrollWidth - innerWidth, small, axe: audit.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html.slice(0, 160))]) }
  })
  if (out) await page.screenshot({ path: join(out, `${name}.png`) })
  assert.deepEqual(report, { overflow: 0, small: [], axe: [] }, name)
}

try {
  // A failed correction can reach new scenes and seeds before the storage error returns.
  const retry = await open()
  await changeDate(retry, '2026-12-22')
  await retry.id('coming-back').waitFor()
  const original = await retry.saved()
  await retry.page.goto(url + 'settings')
  await retry.id('button-edit-profile').tap()
  await retry.id('input-profile-clean-date').fill('2016-01-01')
  await retry.page.evaluate(denyWrites)
  await retry.id('button-save-profile').tap()
  await retry.page.getByText('Not saved. Check free space').waitFor()
  await retry.page.evaluate(() => window.freeSpace())
  await retry.id('button-cancel-profile').tap()
  await retry.id('button-edit-profile').tap()
  await retry.id('input-profile-name').fill('Retry')
  await retry.id('button-save-profile').tap()
  await retry.until((state) => state.profile.name === 'Retry', 'the next profile save failed')
  const recovered = await retry.saved()
  assert.equal(recovered.profile.cleanDate, original.profile.cleanDate)
  assert.deepEqual(recovered.celebratedMilestones['keytag-period'], original.celebratedMilestones['keytag-period'])
  assert.ok(recovered.celebratedMilestones['kept-keytag-9m'])
  assert.deepEqual(recovered.garden.standing, original.garden.standing)
  await retry.ctx.close()

  const app = await open()
  const { page, id, saved, until } = app
  await furnish(app)

  // Only a later calendar day opens it, even when the new date is years ago.
  await changeDate(app, '2026-02-20')
  await quiet(app, 'an earlier date opened it')
  await changeDate(app, '2020-02-20')
  await quiet(app, 'an earlier date opened it')
  await changeDate(app, '2020-02-20')
  await quiet(app, 'saving an unchanged date opened it')
  await changeDate(app, '2020-02-25')
  await id('coming-back').waitFor()
  await changeDate(app, '2026-02-20')
  await id('coming-back').waitFor()
  await page.goto(url)
  const before = await saved()

  // A save that fails and then works is still a new start.
  await page.goto(url + 'settings')
  await id('button-edit-profile').tap()
  await id('input-profile-clean-date').fill('2026-12-22')
  await page.getByRole('radio', { name: 'New start' }).tap()
  await page.evaluate(denyWrites)
  await id('button-save-profile').evaluate((button) => { button.click(); button.click() })
  await page.getByText('Not saved. Check free space').waitFor()
  assert.equal(await id('coming-back').count(), 0, 'it opened on a date that was not saved')
  await id('button-cancel-profile').tap()
  await id('input-profile-clean-date').waitFor({ state: 'hidden' })
  await id('button-edit-profile').tap()
  assert.equal(await id('input-profile-clean-date').inputValue(), '2026-02-20', 'a date that was not saved was kept')
  await id('input-profile-clean-date').fill('2026-12-22')
  await page.getByRole('radio', { name: 'New start' }).tap()
  await id('button-save-profile').tap()
  await page.getByText('Not saved. Check free space').waitFor()
  await page.evaluate(() => window.freeSpace())
  await id('button-save-profile').tap()
  await page.getByRole('heading', { name: 'You came back.' }).waitFor()
  assert.equal(new URL(page.url()).pathname, '/coming-back')
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1', 'the page is not read out from its heading')
  await until((state) => state.profile.cleanDate.startsWith('2026-12-2'), 'the new date was not saved')
  await page.goBack()
  await page.waitForURL('**/settings')
  await page.goForward()
  await id('coming-back-voice').waitFor()
  const after = await saved()
  for (const key of ['journalEntries', 'fellowshipContacts', 'voiceNotes', 'stepAnswers']) assert.deepEqual(after[key], before[key], `${key} changed`)
  for (const key of Object.keys(before.celebratedMilestones)) assert.ok(after.celebratedMilestones[key], `${key} was taken back`)
  assert.equal(after.garden.standing.length, before.garden.standing.length + 1, 'the old tree is not standing')
  assert.doesNotMatch(await id('coming-back').innerText(), /\bdays?\b|streak|relapse|lost|start(ing)? over|\bagain\b/i, 'it counts or blames')

  // Everything that matters is on the first screen of a small phone, above the bar, and one tap each.
  await id('coming-back-voice').getByText('Play Dana’s voice').waitFor()
  const bar = (await page.getByRole('navigation', { name: 'Main navigation' }).boundingBox()).y
  for (const key of ['coming-back-close', 'coming-back-call', 'coming-back-meeting', 'coming-back-voice']) {
    const box = await id(key).boundingBox()
    assert.ok(box.y >= 0 && box.y + box.height <= bar, `${key} is not on the first screen`)
  }
  assert.ok((await page.getByRole('heading', { name: 'Go carefully' }).boundingBox()).y < bar, 'nothing shows there are safety words below')
  assert.equal(await page.getByRole('heading', { name: 'You came back.' }).evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight))), 1, 'the headline breaks in two')
  await look(app, 'back-360-dark')
  await id('coming-back-call').tap()
  assert.equal(await page.evaluate(() => window.dialled), 'tel:0400000021')
  await id('coming-back-voice').tap()
  await until((state) => state.voiceNotes.kept.heardAtISO, 'the voice did not play')
  await id('coming-back-voice').getByText('Dana’s voice').waitFor()
  const words = await id('coming-back').innerText()
  for (const said of [/can’t take what it used to/, /If you use, don’t be alone/, /Naloxone can reverse an opioid overdose/, /free at participating pharmacies, with no prescription/, /isn’t breathing or won’t wake up, call 000/]) assert.match(words, said)
  assert.equal(await id('coming-back-emergency').getAttribute('href'), 'tel:000')
  assert.match(await id('coming-back-naloxone').getAttribute('href'), /^https:\/\/www\.health\.gov\.au\//)
  await id('coming-back-home').scrollIntoViewIfNeeded()
  if (out) await page.screenshot({ path: join(out, 'back-360-dark-end.png') })
  await id('nav-emergency').tap()
  await page.getByRole('dialog', { name: 'Talk to someone' }).waitFor()
  await page.keyboard.press('Escape')
  await id('coming-back-meeting').tap()
  await page.waitForURL('**/meetings?tab=finder&day=today')
  assert.equal(await id('meeting-day-0').getAttribute('aria-pressed'), 'true')
  await page.goBack()
  await id('coming-back').waitFor()

  // Monday was saved, but today is Wednesday. A meeting that already ended is next week.
  await saved(`
    state.bmltApiRoot = 'https://bmlt.fixture.invalid/main_server'
    state.meetingSearchFilters = { dayOfWeek: [1] }
    const at = '2026-12-23T07:30:00Z'
    const meeting = { date: '', dayOfWeek: 3, format: 'online', program: 'NA', source: 'bmlt', timeZone: 'Australia/Melbourne' }
    state.meetingCache = { cachedAtISO: at, expiresAtISO: at, meetings: [
      { ...meeting, id: 'bmlt_1', name: 'Tonight Example', time: '20:00' },
      { ...meeting, id: 'bmlt_2', name: 'Earlier Example', time: '10:00' },
      { ...meeting, id: 'bmlt_3', name: 'In progress Example', time: '16:31', timeZone: 'Australia/Brisbane', durationMinutes: 60 },
    ] }
  `)
  // Melbourne changes clocks before next Wednesday, Brisbane doesn't. The last minute still counts.
  await page.clock.setFixedTime(new Date('2027-03-31T18:30:01+11:00'))
  await page.reload()
  await page.route(url + 'assets/MeetingFinder-*.js', async (route) => {
    await page.waitForTimeout(500)
    await route.continue()
  })
  await id('coming-back-meeting').tap()
  await page.waitForURL('**/meetings?tab=finder&day=today')
  await id('meetings-find').getByText('Tonight Example', { exact: true }).waitFor()
  await page.waitForFunction(() => document.querySelector('[data-testid=meetings-find]').getBoundingClientRect().top < 60)
  assert.match(await id('meetings-find').innerText(), /In progress Example/)
  await id('meetings-find').getByRole('heading', { name: 'On now' }).waitFor()
  await id('meetings-find').getByText('5:31', { exact: true }).waitFor()
  await id('button-filters').tap()
  await id('filter-time-evening').tap()
  await id('meetings-find').getByText('In progress Example', { exact: true }).tap()
  await id('meeting-sheet').getByText(/Started at 5:31 PM/).waitFor()
  await page.keyboard.press('Escape')
  await id('meeting-sheet').waitFor({ state: 'hidden' })
  assert.doesNotMatch(await id('meetings-find').innerText(), /Earlier Example/)
  await id('button-clear-filters').tap()
  await id('meetings-find').getByText('Earlier Example', { exact: true }).waitFor()
  await id('filter-time-afternoon').tap()
  await id('meetings-find').getByText('In progress Example', { exact: true }).tap()
  await id('meeting-sheet').getByText(/Wednesday at 4:31 PM/).waitFor()
  await page.keyboard.press('Escape')
  await id('meeting-sheet').waitFor({ state: 'hidden' })
  assert.deepEqual((await saved()).meetingSearchFilters.dayOfWeek, [1])
  await page.clock.setFixedTime(new Date('2026-12-23T18:30:00+11:00'))

  // Closed means closed: not on Home, not after a restart.
  await page.goto(url + 'coming-back?from=date')
  await id('coming-back-close').tap()
  await id('button-arrange-top').waitFor()
  assert.equal(new URL(page.url()).pathname, '/')
  await until((state) => state.celebratedMilestones['keytag-welcome'], 'the white tag was not picked up')
  await page.reload()
  await id('button-arrange-top').waitFor()
  await quiet(app, 'it came back by itself')
  assert.equal(await id('clean-days').innerText(), '1')
  assert.match(await id('next-keytag').innerText(), /orange/)
  assert.match(await id('keyring').getAttribute('aria-label'), /blue,.*white\. Voices on: 6 months/)
  await id('button-keytags').tap()
  await id('big-tag-welcome').waitFor()
  assert.equal(await id('pick-tag-welcome').count(), 1)
  await id('pick-tag-6m').tap()
  await id('big-tag-6m').waitFor()
  assert.equal(await id('input-keytag-note').inputValue(), 'Tea with Dana')
  await id('keytag-voices').getByText('Dana Example').first().waitFor()
  assert.equal(await id('button-share-from-tag').count(), 0)
  await id('button-close-keytags').tap()
  await id('keytag-sheet').waitFor({ state: 'hidden' })
  console.log('PASS earlier keytags, writing and voices after retry and reload, current count and tag first')

  // The evening: only "No" opens it, and only the first time.
  await evening(app, '#clean-close')
  await quiet(app, 'a close call opened it')
  const kept = (await saved()).profile.cleanDate
  await page.goto(`${url}?checkin=evening`)
  await page.locator('#clean-no').tap()
  await page.evaluate(denyWrites)
  await id('complete-evening-inventory').tap()
  await id('coming-back').getByText('Your clean date hasn’t changed.').waitFor()
  await id('coming-back').getByTestId('write-failed').waitFor()
  await id('coming-back').getByText('Latest changes to your evening check-in').waitFor()
  await page.evaluate(() => window.freeSpace())
  await id('write-failed').getByRole('button').tap()
  await id('write-failed').waitFor({ state: 'hidden' })
  await until((state) => state.dailyCards['2026-12-23']?.eveningStayedClean === 'no', 'the evening was not saved')
  assert.equal((await saved()).profile.cleanDate, kept)
  // The sheet it came from leaves nothing behind that blocks a scroll or a tap.
  assert.deepEqual(await page.evaluate(() => [getComputedStyle(document.body).pointerEvents, getComputedStyle(document.body).overflowY === 'hidden', scrollY]), ['auto', false, 0])
  await page.goBack()
  await id('button-arrange-top').waitFor()
  await evening(app, '#clean-no')
  await quiet(app, 'the same evening opened it twice')
  // It can always be found again.
  await page.goto(url + 'resources')
  await id('link-coming-back').tap()
  await id('coming-back').waitFor()

  // Outside Australia nothing Australian is promised.
  await saved(`state.settings.talkRegion = 'New Zealand'`)
  await page.goto(url + 'coming-back')
  assert.equal(await id('coming-back-emergency').getAttribute('href'), 'tel:111')
  assert.equal(await id('coming-back-naloxone').count(), 0)
  assert.doesNotMatch(await id('coming-back').innerText(), /participating|000/)

  // Discreet: no names, nothing that says what it is about until the note is opened.
  await saved(`state.settings.discreetMode = true; delete state.settings.talkRegion`)
  await page.goto(url + 'coming-back?from=day')
  await id('coming-back-voice').getByText('Play a saved message').waitFor()
  assert.doesNotMatch(await id('coming-back').innerText(), /clean|recover|meeting|naloxone|overdose|opioid|Dana|Lee|came back|use/i)
  await look(app, 'back-discreet-360-dark')
  await id('coming-back-safety').locator('summary').tap()
  await id('coming-back-emergency').waitFor()
  await id('coming-back-talk').tap()
  await page.getByRole('dialog', { name: 'Talk to someone' }).waitFor()
  await app.ctx.close()

  // The phone's clock says which number, before any country is chosen. Where it can't, there is none to get wrong.
  for (const [timezoneId, number] of [['Pacific/Auckland', 'tel:111'], ['UTC', null], [undefined, null]]) {
    const abroad = await open({ timezoneId })
    if (!timezoneId) {
      await abroad.page.goto(url + 'resources')
      await abroad.page.evaluate(() => {
        // Playwright's clock gives every formatter its own bound resolvedOptions.
        Intl.DateTimeFormat = new Proxy(Intl.DateTimeFormat, {
          apply(target, self, args) {
            const formatter = Reflect.apply(target, self, args)
            const options = formatter.resolvedOptions()
            formatter.resolvedOptions = () => ({ ...options, timeZone: undefined })
            return formatter
          },
        })
      })
      assert.equal(await abroad.page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone), undefined)
      await abroad.id('link-coming-back').tap()
    } else await abroad.page.goto(url + 'coming-back')
    await abroad.id('coming-back-safety').waitFor()
    const link = abroad.id('coming-back-emergency')
    assert.equal(await link.count() ? await link.getAttribute('href') : null, number, timezoneId)
    assert.doesNotMatch(await abroad.id('coming-back').innerText(), /participating|000/)
    await abroad.ctx.close()
  }

  // Nobody saved, light paper, large text, and with motion on.
  const bare = await open({ width: 390, height: 844, theme: 'light', reducedMotion: 'no-preference' })
  await bare.page.goto(url + 'coming-back?from=date')
  await bare.id('coming-back-talk').waitFor()
  assert.equal(await bare.id('coming-back-voice').count(), 0)
  await bare.page.waitForTimeout(900)
  await look(bare, 'back-nobody-390-light')
  await furnish(bare)
  await bare.page.goto(url + 'coming-back?from=day')
  await bare.id('coming-back-voice').waitFor()
  await bare.page.waitForTimeout(900)
  await look(bare, 'back-390-light')
  // The light comes on once and stays on, whatever the phone's address bar does to the height.
  await bare.page.setViewportSize({ width: 390, height: 780 })
  await bare.page.waitForTimeout(100)
  assert.ok(await bare.page.locator('.door-light').evaluateAll((all) => all.length === 2 && all.every((el) => el.getAnimations().every((move) => move.playState === 'finished'))), 'the light came on twice')
  await bare.page.setViewportSize({ width: 320, height: 640 })
  await bare.page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  await look(bare, 'big-320-light')
  await bare.ctx.close()

  assert.deepEqual(problems, [])
  console.log('PASS coming back: opens once, one tap each, nothing taken, safety words, discreet')
} catch (error) {
  if (out) for (const [i, page] of browser.contexts().flatMap((ctx) => ctx.pages()).entries()) await page.screenshot({ path: join(out, `failed-${i}.png`) }).catch(() => {})
  throw error
} finally {
  await browser.close()
  await server.close()
}
process.exit(0)
