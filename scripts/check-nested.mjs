// Screens and sheets two or three taps in: mood ranges, usage counts, swapping numbers, support suggestions, the sponsor's
// page, stopping the Writing Helper, a meeting's calendar file and reminder, and the notice that a new version is ready.
// Synthetic data in throwaway browser profiles. Both servers are answered here, other origins are blocked, and a tap on a
// phone number is noted and goes nowhere.
import { serveNaList } from './na-list.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { preview } from 'vite'
import { seal } from '../src/lib/sponsor-link/crypto.ts'
import { buildLinkUrl, bytesToBase64Url } from '../src/lib/sponsor-link/format.ts'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const SHOTS = process.env.RC_SCREENSHOTS
// The next release's service worker, once `newer` names one: the same build under a new cache version.
let newer = ''
const nextRelease = {
  name: 'next-release',
  configurePreviewServer({ middlewares }) {
    // A release whose download fails part way, as on a patchy signal.
    middlewares.use('/assets/never-arrives.js', (_request, response) => {
      response.statusCode = 503
      response.end()
    })
    middlewares.use('/sw.js', (_request, response, next) => {
      if (!newer) return next()
      response.setHeader('Content-Type', 'text/javascript')
      const release = readFileSync(new URL('../dist/sw.js', import.meta.url), 'utf8').replace(/"version":"[0-9a-f]+"/, `"version":"${newer}"`)
      return response.end(newer === 'broken' ? release.replace('"files":[', '"files":["/assets/never-arrives.js",') : release)
    })
  },
}
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, plugins: [nextRelease] })
const base = server.resolvedUrls.local[0]
const { origin, hostname } = new URL(base)
assert.equal(hostname, '127.0.0.1')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const outside = []
const problems = []
const DAY = 86_400_000
// Keep fixture dates and the phone on the same day, away from midnight and daylight-saving changes.
const NOW = new Date('2026-12-23T12:00:00+11:00')
const ago = (days) => new Date(NOW.getTime() - days * DAY).toISOString()

/** A phone with nothing on it. `api` answers this site's own server; without it any call there is a failure. */
async function phone({ api, userAgent, serviceWorkers = 'block' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', timezoneId: 'Australia/Melbourne', locale: 'en-AU', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'], userAgent, serviceWorkers })
  ctx.setDefaultTimeout(12_000)
  await ctx.addInitScript(() => {
    window.__dialled = []
    addEventListener('click', (event) => {
      const href = event.target.closest?.('a')?.getAttribute('href') ?? ''
      if (!/^(tel|sms|mailto):/.test(href)) return
      event.preventDefault()
      window.__dialled.push(href)
    }, true)
  })
  await ctx.route('**/*', (route) => {
    const target = new URL(route.request().url())
    if (target.origin === origin && !target.pathname.startsWith('/api/')) return route.continue()
    if (target.origin === origin && api) return api(route, target)
    outside.push(target.href)
    return route.abort()
  })
  await serveNaList(ctx)
  const page = await ctx.newPage()
  await page.clock.setSystemTime(NOW)
  page.on('pageerror', (error) => problems.push(error.message))
  const id = (key) => page.getByTestId(key)
  const state = () => page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('keyval-store')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const get = request.result.transaction('keyval').objectStore('keyval').get('recovery-companion-storage')
      get.onsuccess = () => { request.result.close(); resolve(get.result && JSON.parse(get.result).state) }
    }
  }))
  const until = async (check, what) => {
    for (let tries = 0; tries < 100; tries++) {
      if (await check()) return
      await new Promise((done) => setTimeout(done, 100))
    }
    assert.fail(what)
  }
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: join(SHOTS, `${name}.png`) }) }
  return { ctx, page, id, state, until, shot }
}

/** The record a new member has after setting up, for each case to add to. */
const start = await (async () => {
  const { ctx, page, id, state, until } = await phone()
  await page.goto(base)
  await id('input-name').fill('Demo')
  await id('input-clean-date').fill('2024-01-01')
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
  await id('nav-home').waitFor()
  await until(async () => (await state())?.onboardingComplete, 'setup is saved')
  const made = await state()
  await ctx.close()
  return made
})()

/** A member whose record is already there when the app first opens. */
async function member(change, options) {
  const made = await phone(options)
  const state = structuredClone(start)
  change(state)
  await made.page.goto(`${base}privacy.html`)
  await made.page.evaluate((text) => new Promise((resolve, reject) => {
    const request = indexedDB.open('keyval-store')
    request.onupgradeneeded = () => request.result.createObjectStore('keyval')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const tx = request.result.transaction('keyval', 'readwrite')
      tx.objectStore('keyval').put(text, 'recovery-companion-storage')
      tx.oncomplete = () => { request.result.close(); resolve() }
      tx.onerror = () => reject(tx.error)
    }
  }), JSON.stringify({ state, version: state.version }))
  return made
}

async function saveFile(page, press) {
  const [download] = await Promise.all([page.waitForEvent('download'), press()])
  return { name: download.suggestedFilename(), text: readFileSync(await download.path(), 'utf8') }
}

const entry = (id, days, mood) => ({ id, date: ago(days), content: `Sample ${id}`, mood, tags: [], updatedAtISO: ago(days) })
const byId = (list) => Object.fromEntries(list.map((item) => [item.id, item]))

const CASES = {
  async 'mood ranges count only the entries inside them'() {
    const v = await member((state) => {
      state.journalEntries = byId([entry('a', 2, 9), entry('b', 5, 2), entry('c', 20, 6), entry('d', 60, 5), entry('e', 61), entry('f', 200, 10)])
    })
    await v.page.goto(`${base}analytics`)
    const read = async () => {
      const values = []
      for (const key of ['text-avg-mood', 'text-total-entries', 'text-high-mood-days', 'text-low-mood-days']) values.push(/^[\d.–]+/.exec((await v.id(key).innerText()).trim())?.[0])
      return values
    }
    const chosen = () => v.page.locator('[data-testid=tabs-time-range] [aria-checked=true]').innerText()
    await v.id('tab-30-days').waitFor()
    assert.equal(await chosen(), '30 days')
    assert.deepEqual(await read(), ['5.7', '3', '1', '1'])
    await v.id('tab-7-days').click()
    assert.equal(await chosen(), '7 days')
    assert.deepEqual(await read(), ['5.5', '2', '1', '1'])
    await v.id('tab-90-days').click()
    assert.equal(await chosen(), '90 days')
    assert.deepEqual(await read(), ['5.5', '5', '1', '1'])
    await v.page.getByText('From 4 entries with a mood').waitFor()
    await v.shot('analytics-90')
    await v.ctx.close()

    const quiet = await member((state) => { state.journalEntries = byId([entry('old', 40, 6)]) })
    await quiet.page.goto(`${base}analytics`)
    await quiet.id('analytics-range-empty').getByText('No journal entries in the last 30 days.').waitFor()
    await quiet.id('tab-90-days').click()
    await quiet.id('analytics-range-empty').waitFor({ state: 'detached' })
    assert.match(await quiet.id('text-avg-mood').innerText(), /^6\.0/)
    await quiet.ctx.close()
  },

  async 'usage counts save to a file, and deleting them can be undone'() {
    const events = byId([
      { id: 'e1', type: 'journal_entry_created', timestamp: ago(3), metadata: { words: 12 } },
      { id: 'e2', type: 'journal_entry_created', timestamp: ago(2) },
      { id: 'e3', type: 'morning_intention_set', timestamp: ago(1) },
      { id: 'e4', type: 'streak_extended', timestamp: ago(1) },
    ])
    const v = await member((state) => {
      state.settings.analytics.enabled = true
      state.analyticsEvents = events
      state.journalEntries = byId([entry('a', 2, 9)])
    })
    const headline = (text) => v.id('text-usage-headline').getByText(text, { exact: true }).waitFor()
    await v.page.goto(`${base}usage-insights`)
    await headline('4 things counted')
    assert.match(await v.id('activity-journal_entry_created').innerText(), /Journal entries\s+2/)
    assert.equal(await v.id('activity-streak_extended').count(), 0, 'the app’s own bookkeeping is not listed')
    const file = await saveFile(v.page, () => v.id('button-export-analytics').click())
    assert.match(file.name, /^analytics-export-\d{4}-\d\d-\d\d\.json$/)
    const saved = JSON.parse(file.text)
    assert.deepEqual(byId(saved.events), events, 'every count is in the file, unlisted ones too')
    assert.deepEqual([saved.metrics.totalEvents, saved.metrics.eventsByType.journal_entry_created, saved.settings.enabled], [4, 2, true])
    assert.ok(!file.text.includes('Sample a'), 'nothing written is in the file')

    const stored = async () => Object.keys((await v.state()).analyticsEvents).filter((key) => key in events).length
    await v.id('button-delete-analytics').click()
    await headline('Nothing counted yet')
    assert.equal(await stored(), 4, 'kept until the undo runs out')
    await v.id('button-undo-delete-analytics').click()
    await headline('4 things counted')
    await v.id('button-delete-analytics').click()
    await v.id('undo-delete-analytics').waitFor()
    await v.shot('usage-deleted')
    await v.page.mouse.move(0, 0) // The countdown waits while a pointer is on the bar.
    await v.until(async () => await stored() === 0, 'deleted once the undo runs out')
    assert.ok(await v.id('button-export-analytics').isDisabled())
    assert.equal((await v.state()).journalEntries.a.content, 'Sample a', 'the journal is not touched')
    await v.page.reload()
    await headline('Nothing counted yet')
    await v.ctx.close()
  },

  async 'swapping numbers makes a code, keeps it, and goes on to adding theirs'() {
    const v = await member(() => {})
    await v.page.goto(`${base}contacts`)
    await v.id('button-swap-numbers').click()
    await v.id('swap-sheet').waitFor()
    assert.equal(await v.id('input-share-name').inputValue(), 'Demo')
    assert.ok(await v.id('button-show-code').isDisabled(), 'no code without a number')
    await v.id('input-share-phone').fill('not a number')
    assert.ok(await v.id('button-show-code').isDisabled())
    await v.id('input-share-phone').fill('0400 000 009')
    await v.id('button-show-code').click()
    await v.id('swap-sheet').getByText('0400 000 009').waitFor()
    const code = () => v.id('share-code').evaluate((el) => [...el.querySelectorAll('path')].map((path) => path.getAttribute('d')).join())
    const first = await code()
    assert.ok(first.length > 500)
    await v.shot('swap-code')
    await v.until(async () => (await v.state()).shareCard?.phone === '0400 000 009', 'the card is kept')

    await v.page.reload()
    await v.id('button-swap-numbers').click()
    await v.id('share-code').waitFor()
    assert.equal(await code(), first, 'straight to the same code next time')
    await v.id('button-edit-share').click()
    await v.id('input-share-name').fill('Dee')
    await v.id('button-show-code').click()
    await v.id('swap-sheet').getByText('Dee', { exact: true }).waitFor()
    assert.notEqual(await code(), first)
    await v.until(async () => (await v.state()).shareCard?.name === 'Dee', 'the change is kept')

    await v.id('button-add-theirs').click()
    await v.id('swap-sheet').waitFor({ state: 'detached' })
    await v.id('input-contact-name').fill('Sam')
    await v.id('input-contact-phone').fill('0400 000 010')
    await v.id('button-save-contact').click()
    await v.until(async () => Object.values((await v.state()).fellowshipContacts).some(({ name, phone }) => name === 'Sam' && phone === '0400 000 010'), 'their number is saved')
    await v.ctx.close()

    const shared = await member((state) => { state.settings.discreetMode = true })
    await shared.page.goto(`${base}contacts`)
    await shared.id('button-add-contact').waitFor()
    assert.equal(await shared.id('button-swap-numbers').count(), 0, 'not offered on a shared phone')
    await shared.ctx.close()
  },

  async 'support suggestions open from a serious note, lead somewhere, and clear when answered'() {
    const hard = (state) => {
      for (const days of [0.1, 1, 2]) {
        const at = ago(days)
        const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Melbourne' }).format(new Date(at))
        state.dailyCards[date] = { id: date, date, morningCompleted: false, middayCompleted: true, eveningCompleted: false, middayPulseCheck: { mood: 3, craving: 8, context: [], timestampISO: at }, updatedAtISO: at }
      }
    }
    const v = await member(hard)
    const signal = async () => Object.values((await v.state()).riskSignals).find(({ type }) => type === 'high-cravings')
    const openSheet = async () => {
      await v.page.goto(base)
      await v.id('noticed-note').getByText('Cravings have been high (8.0 out of 10) in 3 check-ins').waitFor()
      assert.equal(await v.id('risk-sheet').count(), 0, 'never opens by itself')
      await v.page.getByRole('button', { name: 'See support options' }).click()
      await v.id('risk-sheet').getByText('Cravings have been high (8.0 out of 10)').waitFor()
    }
    await openSheet()
    await v.shot('risk-sheet')
    await v.id('risk-action-suggest-meeting').click()
    await v.page.waitForURL('**/meetings')
    await v.id('meetings-find').waitFor()
    assert.equal(await v.id('risk-sheet').count(), 0)
    await v.until(async () => (await signal())?.actedUponAtISO, 'acting on it is remembered')
    await openSheet()
    await v.id('risk-action-send-message').click()
    await v.page.waitForURL('**/contacts')
    await openSheet()
    await v.id('risk-sheet').getByRole('button', { name: 'Yes', exact: true }).click()
    await v.id('risk-sheet').getByText('Nothing stands out right now.').waitFor()
    await v.id('risk-sheet').getByRole('button', { name: 'Close' }).last().click()
    await v.id('risk-sheet').waitFor({ state: 'detached' })
    assert.equal(await v.id('noticed-note').count(), 0)
    await v.until(async () => (await signal())?.dismissedAtISO, 'the answer is saved')
    assert.deepEqual(Object.values((await v.state()).interventionFeedback).map(({ helpful, interventionType }) => [helpful, interventionType]), [[true, 'high-cravings']])
    await v.page.reload()
    await v.id('today-rhythm').waitFor()
    await v.page.waitForTimeout(500)
    assert.equal(await v.id('noticed-note').count(), 0, 'it stays away')
    await v.ctx.close()

    const shared = await member((state) => { hard(state); state.settings.discreetMode = true })
    await shared.page.goto(base)
    await shared.id('noticed-note').waitFor()
    assert.equal(await shared.page.getByRole('button', { name: 'See support options' }).count(), 0)
    assert.doesNotMatch(await shared.id('noticed-note').innerText(), /craving/i, 'a shared phone does not say what was noticed')
    await shared.ctx.close()
  },

  async 'the sponsor’s page copies notes and links, keeps a note through a reload, and gets past an old page'() {
    const at = '2026-01-02T00:00:00.000Z'
    const link = { id: 'N'.repeat(22), key: crypto.getRandomValues(new Uint8Array(32)) }
    const url = buildLinkUrl(origin, link.id, bytesToBase64Url(link.key))
    const snapshot = (answer, more) => ({ v: 1, publishedAtISO: NOW.toISOString(), lastActivityISO: at, memberName: 'Demo', answers: [{ questionId: 'q1', stepNumber: 1, answer, updatedAtISO: at }], ...more })
    const publish = async (content) => Buffer.from(await seal(link.key, link.id, content))
    let box = await publish(snapshot('Sample first answer'))
    const api = (route, target) => {
      if (target.pathname === '/api/sponsor-link' && route.request().method() === 'GET' && target.searchParams.get('id') === link.id) {
        return route.fulfill({ status: 200, contentType: 'application/octet-stream', body: box })
      }
      outside.push(`${route.request().method()} ${target.pathname}`)
      return route.abort()
    }
    const v = await phone({ api })
    const copied = () => v.page.evaluate(() => navigator.clipboard.readText())
    await v.page.goto(url)
    await v.id('text-sponsor-title').getByText('Demo\'s step work').waitFor()
    assert.equal(new URL(v.page.url()).hash, '', 'the key leaves the address bar')
    await v.id('button-sponsor-step-1').click()
    await v.page.getByText('Sample first answer', { exact: true }).waitFor()
    await v.id('button-sponsor-add-note-1:q1').click()
    await v.id('input-sponsor-note-1:q1').fill('Sample note, reloaded at once')
    // Straight after the last word. A save left for the page's last moment would be dropped.
    await v.page.reload()
    await v.id('button-sponsor-step-1').click()
    await v.id('input-sponsor-note-1:q1').waitFor()
    assert.equal(await v.id('input-sponsor-note-1:q1').inputValue(), 'Sample note, reloaded at once')

    box = await publish(snapshot('Sample second answer'))
    await v.id('button-sponsor-refresh').click()
    await v.page.getByText('Sample second answer', { exact: true }).waitFor()

    await v.id('tab-sponsor-notes').click()
    await v.id('select-sponsor-notes-step').selectOption('1')
    await v.id('input-sponsor-note-1:step').fill('Sample note on the step')
    await v.id('button-sponsor-copy-notes').click()
    await v.id('text-sponsor-copy-status').getByText('Step 1 notes copied.').waitFor()
    assert.match(await copied(), /^Sponsor notes, Step 1 \(2 notes\)\r?\n\r?\nWhole step:\r?\nSample note on the step\r?\n\r?\nQ1\. .+\r?\nSample note, reloaded at once$/)
    await v.shot('sponsor-notes')
    await v.page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('refused')) })
    await v.id('button-sponsor-copy-notes').click()
    await v.id('text-sponsor-copy-status').getByText('Select and copy them by hand.').waitFor()

    // A member whose app is newer than this page.
    box = await publish(snapshot('Sample third answer', { v: 2 }))
    await v.page.reload()
    await v.page.getByText('This page is out of date').waitFor()
    box = await publish(snapshot('Sample third answer'))
    await v.id('button-sponsor-reload').click()
    await v.id('button-sponsor-step-1').click()
    await v.page.getByText('Sample third answer', { exact: true }).waitFor()
    assert.equal(await v.id('input-sponsor-note-1:q1').inputValue(), 'Sample note, reloaded at once')
    await v.ctx.close()

    const inside = await phone({ api, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 350.0' })
    await inside.page.goto(url)
    await inside.id('button-sponsor-copy-link').click()
    await inside.id('text-sponsor-copy-link').getByText('Link copied.').waitFor()
    assert.equal(await inside.page.evaluate(() => navigator.clipboard.readText()), url, 'the whole link, key and all')
    await inside.id('button-sponsor-continue-here').click()
    await inside.id('text-sponsor-title').waitFor()
    await inside.ctx.close()
  },

  async 'stopping the Writing Helper asks again before anything more is sent, and keeps the chat'() {
    const sent = []
    const api = (route, target) => {
      if (target.pathname !== '/api/ai-sponsor/chat') {
        outside.push(target.pathname)
        return route.abort()
      }
      sent.push(route.request().postDataJSON().message)
      return route.fulfill({ json: { response: 'Sample answer for the test only.' } })
    }
    const v = await member(() => {}, { api })
    const consent = () => v.page.evaluate(() => localStorage.getItem('ai-sponsor-consent-v2'))
    await v.page.goto(`${base}ai-sponsor`)
    await v.id('button-ai-consent-accept').click()
    await v.id('input-ai-message').fill('Sample question')
    await v.id('button-ai-send').click()
    await v.page.getByText('Sample answer for the test only.').waitFor()
    assert.equal(await consent(), 'granted')
    await v.until(async () => Object.keys((await v.state()).aiSponsorChat.messages).length === 2, 'the chat is saved')

    await v.id('button-ai-options').click()
    await v.id('button-ai-sources').click()
    await v.id('ai-sources').waitFor()
    await v.shot('helper-stop')
    await v.id('button-ai-withdraw-consent').click()
    await v.page.waitForURL('**/more')
    assert.equal(await consent(), null)
    for (const again of ['in the same visit', 'after a restart']) {
      if (again === 'in the same visit') await v.page.goBack()
      else await v.page.goto(`${base}ai-sponsor`)
      await v.id('button-ai-consent-accept').waitFor()
      assert.equal(await v.id('input-ai-message').count(), 0, `nowhere to type ${again}`)
    }
    assert.deepEqual(sent, ['Sample question'])
    assert.equal(Object.keys((await v.state()).aiSponsorChat.messages).length, 2, 'the chat stays on the phone')
    await v.id('button-ai-consent-accept').click()
    await v.page.getByText('Sample answer for the test only.').waitFor()
    assert.deepEqual(sent, ['Sample question'], 'agreeing again sends nothing by itself')
    await v.ctx.close()
  },

  async 'a meeting goes into the calendar, and its reminder shows on Home until it is turned off'() {
    const v = await member((state) => {
      state.meetings = [{
        id: 'm1', name: 'Sample Hall; Group', dayOfWeek: 3, time: '19:30', timeZone: 'Australia/Melbourne', format: 'hybrid', program: 'NA', source: 'bmlt', isFavorite: true, reminderEnabled: false, reminderMinutesBefore: 30,
        location: { name: 'Sample Hall', address: '1 Sample Street', city: 'Brunswick', state: 'VIC', country: 'Australia', lat: -37.767, lng: 144.96 },
        onlineDetails: { phone: '+61 2 5550 0123,,1234567890#' },
      }]
    })
    const saved = async () => (await v.state()).meetings.find(({ id }) => id === 'm1')
    const pressed = async () => {
      const on = []
      for (const key of ['reminder-off', 'reminder-15', 'reminder-30', 'reminder-60']) if (await v.id(key).getAttribute('aria-pressed') === 'true') on.push(key)
      return on
    }
    const openSheet = async () => {
      await v.page.goto(`${base}meetings`)
      await v.id('button-open-saved-m1').click()
      await v.id('meeting-sheet').waitFor()
    }
    await openSheet()
    assert.deepEqual(await pressed(), ['reminder-off'])
    await v.id('text-reminder-note').getByText('Shows on Home before it starts.').waitFor()
    const file = await saveFile(v.page, () => v.id('button-export-calendar').click())
    assert.equal(file.name, 'Sample_Hall__Group.ics')
    const lines = file.text.split('\r\n')
    for (const line of ['BEGIN:VCALENDAR', 'SUMMARY:Sample Hall\\; Group', 'RRULE:FREQ=WEEKLY;BYDAY=WE', 'LOCATION:Sample Hall\\, 1 Sample Street\\, Brunswick\\, VIC', 'END:VCALENDAR']) assert.ok(lines.includes(line), `${line}\n${file.text}`)
    assert.ok(lines.some((line) => /^DTSTART;TZID=Australia\/Melbourne:\d{8}T193000$/.test(line)), file.text)
    await v.id('text-calendar-status').getByText('Calendar file saved.').waitFor({ state: 'attached' })
    await v.id('meeting-dial-in').click()
    assert.deepEqual(await v.page.evaluate(() => window.__dialled), ['tel:+61255500123'])

    await v.id('reminder-60').click()
    assert.deepEqual(await pressed(), ['reminder-60'])
    await v.shot('meeting-reminder')
    await v.until(async () => { const { reminderEnabled, reminderMinutesBefore } = await saved(); return reminderEnabled && reminderMinutesBefore === 60 }, 'the reminder is saved')
    await v.page.goto(base)
    await v.id('home-next-reminder').getByText('Sample Hall; Group').waitFor()
    await openSheet()
    assert.deepEqual(await pressed(), ['reminder-60'])
    await v.id('reminder-off').click()
    await v.until(async () => !(await saved()).reminderEnabled, 'turning it off is saved')
    assert.equal((await saved()).isFavorite, true, 'and the meeting is still kept')
    await v.page.goto(base)
    await v.id('today-rhythm').waitFor()
    assert.equal(await v.id('home-next-reminder').count(), 0)
    await v.ctx.close()
  },

  async 'a new version is offered in a row, never takes the screen away, and Reload or the next opening starts it'() {
    const v = await member(() => {}, { serviceWorkers: 'allow' })
    const waiting = async (page) => {
      try {
        return await page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration()).waiting))
      } catch (error) {
        if (!/Execution context was destroyed|navigation/i.test(String(error))) throw error
        await page.waitForLoadState('domcontentloaded').catch(() => {})
        return true
      }
    }
    const caches = (page) => page.evaluate(() => window.caches.keys())
    const open = async () => {
      const page = await v.ctx.newPage()
      page.on('pageerror', (error) => problems.push(error.message))
      await page.clock.setSystemTime(NOW)
      return page
    }
    await v.page.goto(base)
    await v.page.evaluate(() => navigator.serviceWorker.ready.then(() => {}))
    await v.page.reload()
    await v.id('nav-home').waitFor()
    await v.page.waitForFunction(() => navigator.serviceWorker.controller)
    assert.equal(await v.id('update-prompt').count(), 0, 'nothing to say yet')
    const old = await caches(v.page)
    try {
      // An installed app left open: nothing loads, the member only comes back to it.
      await v.page.evaluate(() => { window.__same = true })
      const comeBack = async (minutes) => {
        await v.page.clock.setSystemTime(new Date(NOW.getTime() + minutes * 60_000))
        await v.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
      }
      // Downloads that fail part way, and a later return that still finds the release.
      for (const minutes of [2, 4]) {
        newer = 'broken'
        await v.page.evaluate(() => navigator.serviceWorker.getRegistration().then((registration) => {
          window.__failed = false
          registration.addEventListener('updatefound', () => {
            const worker = registration.installing
            worker.addEventListener('statechange', () => { if (worker.state === 'redundant') window.__failed = true })
          }, { once: true })
        }))
        await comeBack(minutes)
        await v.page.waitForFunction(() => window.__failed)
        assert.equal(await v.id('update-prompt').count(), 0, 'a failed download offers nothing')
      }
      newer = 'next'
      await comeBack(6)
      await v.id('update-prompt').getByText('A newer version is ready').waitFor()
      await v.shot('update-row')

      // Not over writing: the row is on Today and More only.
      await v.id('nav-more').click()
      await v.id('update-prompt').waitFor()
      await v.id('nav-journal').click()
      await v.id('button-new-entry').click()
      assert.equal(await v.id('update-prompt').count(), 0, 'nothing over the writing')
      await v.page.keyboard.press('Escape')
      await v.id('nav-more').click()
      await v.id('update-prompt').waitFor()
      assert.equal(await v.page.evaluate(() => window.__same), true, 'the page is not reloaded by itself')

      // Another window still using the old build holds the update back, and Reload says why.
      const other = await open()
      await other.goto(base)
      await other.getByTestId('nav-home').waitFor()
      // Something kept in the other window, which this one has not seen.
      await other.getByTestId('home-voices-dismiss').click()
      await v.until(async () => (await v.state()).settings.voiceInviteOff === true, 'kept in the other window')
      await v.id('button-reload-update').click()
      await v.id('update-prompt').getByText('Close your other windows').waitFor()
      assert.equal(await waiting(v.page), true, 'another open window keeps the update waiting')
      assert.equal(await v.page.evaluate(() => window.__same), true, 'the open page is still untouched')
      assert.equal((await v.state()).settings.voiceInviteOff, true, 'Reload wrote nothing over it')
      await other.close()

      await v.id('button-reload-update').click()
      await v.until(async () => {
        try {
          return await v.page.evaluate(() => window.__same === undefined)
        } catch {
          return false
        }
      }, 'Reload starts the new version')
      await v.id('nav-home').waitFor()
      assert.equal(await waiting(v.page), false)
      assert.equal(await v.id('update-prompt').count(), 0)
      const now = await caches(v.page)
      assert.deepEqual(now, ['recovery-shell-next'], `the old build ${old} is replaced`)

      // Without a tap: closed everywhere, then opened again.
      newer = 'later'
      await v.page.reload()
      await v.id('update-prompt').waitFor()
      await v.page.close()
      const next = await open()
      await v.until(async () => {
        try {
          await next.goto(base)
          await next.getByTestId('nav-home').waitFor()
          return !(await waiting(next))
        } catch (error) {
          // The waiting worker may deliberately reload the fresh page just as it is being opened.
          if (!/Execution context was destroyed|Navigation to .* is interrupted|ERR_ABORTED|navigation/i.test(String(error))) throw error
          return false
        }
      }, 'the new version took over')
      await next.waitForTimeout(500)
      await next.getByTestId('nav-home').waitFor()
      assert.equal(await next.getByTestId('update-prompt').count(), 0)
      assert.deepEqual(await caches(next), ['recovery-shell-later'])
    } finally {
      newer = ''
    }
    await v.ctx.close()
  },
}

let failures = 0
for (const [name, run] of Object.entries(CASES)) {
  if (process.env.RC_ONLY && !name.includes(process.env.RC_ONLY)) continue
  try {
    await run()
    console.log(`PASS ${name}`)
  } catch (error) {
    failures++
    console.log(`FAIL ${name}: ${String(error.stack).slice(0, 1200)}`)
  }
}
assert.deepEqual(problems, [])
assert.deepEqual(outside, [], 'nothing left the phone but what was answered here')
assert.equal(failures, 0, `${failures} failed`)
await browser.close()
process.exit(0)
