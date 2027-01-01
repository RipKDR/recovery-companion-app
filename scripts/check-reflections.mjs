// What spoke to the member at a meeting, and the daily page: writing, drafts, undo, midnight, discreet mode, privacy.
// Synthetic data in a throwaway browser profile. Nothing is called, sent or requested outside the local preview.
import { serveNaList } from './na-list.mjs'
import { openStep } from './open-step.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer, preview } from 'vite'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const axeSource = require.resolve('axe-core/axe.min.js')
const SHOTS = process.env.RC_SCREENSHOTS

// ---- rules that need no browser
const dev = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error' })
try {
  const { dailyReading } = await dev.ssrLoadModule('/src/lib/daily-reading.ts')
  const invented = { title: ' The blue kettle ', body: 'An invented paragraph about a kettle.', attribution: 'Invented for this test' }
  for (let day = 1; day <= 31; day++) assert.equal(dailyReading(`2026-12-${String(day).padStart(2, '0')}`), null, 'no reading ships with the app')
  assert.deepEqual(dailyReading('2026-12-25', { '12-25': invented }), { ...invented, title: 'The blue kettle' })
  assert.equal(dailyReading('2026-12-26', { '12-25': invented }), null)
  for (const part of ['title', 'body', 'attribution']) {
    assert.equal(dailyReading('2026-12-25', { '12-25': { ...invented, [part]: ' ' } }), null, `a reading without its ${part} is not shown`)
    assert.equal(dailyReading('2026-12-25', { '12-25': { ...invented, [part]: 5 } }), null)
  }
  for (const broken of [null, 'text', 5, []]) assert.equal(dailyReading('2026-12-25', { '12-25': broken }), null)
  console.log('PASS no reading ships; a licensed one needs its title, text and attribution')
} finally {
  await dev.close()
}

// ---- in the app
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const outside = []
const problems = []
const KEY = 'recovery-companion-storage'

const until = async (check, what) => {
  for (let i = 0; i < 80; i++) {
    if (await check()) return
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  assert.fail(what)
}

async function open({ width = 360, height = 740, at, colorScheme = 'dark', serviceWorkers = 'block', holdRegistration = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: 'reduce', colorScheme, timezoneId: 'Australia/Melbourne', serviceWorkers })
  ctx.setDefaultTimeout(9000)
  await ctx.route('**/*', (route) => {
    const target = route.request().url()
    if (target.startsWith(url) && !target.startsWith(`${url}api/`)) return route.continue()
    outside.push(target)
    return route.abort()
  })
  await serveNaList(ctx)
  await ctx.addInitScript({ path: axeSource })
  const page = await ctx.newPage()
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (entry) => {
    if (entry.text().includes('RC-private-')) problems.push('member words in the console')
  })
  if (at) await page.clock.install({ time: new Date(at) })
  const id = (key) => page.getByTestId(key)
  /** Reads the saved record, or changes it when given a function's source. Changes are made from a static page, so the app is not running. */
  const stored = (change) =>
    page.evaluate(
      ([key, source]) =>
        new Promise((resolve, reject) => {
          const request = indexedDB.open('keyval-store')
          request.onerror = reject
          request.onsuccess = () => {
            const store = request.result.transaction('keyval', 'readwrite').objectStore('keyval')
            const get = store.get(key)
            get.onerror = reject
            get.onsuccess = () => {
              const record = JSON.parse(get.result)
              if (!source) return resolve(record.state)
              new Function('record', source)(record)
              const put = store.put(JSON.stringify(record), key)
              put.onerror = reject
              put.onsuccess = () => resolve(record.state)
            }
          }
        }),
      [KEY, change],
    )
  const seed = async (change) => {
    await page.goto(`${url}privacy.html`)
    await stored(change)
  }
  const shot = async (name) => {
    if (!SHOTS) return
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `${SHOTS}/${name}.png`, animations: 'disabled' })
  }
  const visit = async (path, ready) => {
    await page.goto(url + path)
    await id(ready).first().waitFor()
  }
  const setDiscreet = async (on) => {
    await visit('settings', 'switch-discreet-mode')
    await id('switch-discreet-mode').click()
    await until(async () => (await stored()).settings.discreetMode === on, 'discreet mode saved')
  }
  if (colorScheme === 'light') await ctx.addInitScript(() => localStorage.setItem('theme', 'light'))
  if (serviceWorkers === 'allow') {
    // Start navigation before installation but deliver the document after the worker's first claim.
    const installer = await ctx.newPage()
    await installer.goto(`${url}privacy.html`)
    await page.route(url, async route => {
      await installer.evaluate(async () => { await navigator.serviceWorker.register('/sw.js') })
      await installer.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated', null, { timeout: 20000 })
      await route.continue()
    }, { times: 1 })
    await page.addInitScript(() => { window.startedUncontrolled = !navigator.serviceWorker.controller })
    if (holdRegistration) await page.addInitScript(() => {
      const workers = navigator.serviceWorker
      const register = workers.register.bind(workers)
      const gate = Promise.withResolvers()
      window.releaseRegistration = gate.resolve
      workers.register = (...args) => gate.promise.then(() => register(...args))
    })
    await page.goto(url, { timeout: 30000 })
    await installer.close()
    assert.ok(await page.evaluate(() => window.startedUncontrolled), 'the first claim missed this page')
  } else {
    await page.goto(url)
  }
  await id('input-name').fill('Demo')
  await id('input-clean-date').fill('2024-01-01')
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
  await id('nav-home').waitFor()
  await until(async () => (await stored()).onboardingComplete, 'setup saved')
  return { ctx, page, id, stored, seed, shot, visit, setDiscreet }
}

const savedWords = ({ id }) => id('write-status').filter({ hasText: /saved on this phone/i }).first().waitFor()

async function logMeeting({ id, page }, name) {
  await page.goto(`${url}meetings`)
  await id('button-add-meeting').click()
  await id('input-meeting-name').fill(name)
  await id('button-save-meeting').click()
  await id('link-reflect-logged').waitFor()
}

const denyWrites = (page) =>
  page.evaluate((key) => {
    const put = IDBObjectStore.prototype.put
    window.allowWrites = () => { IDBObjectStore.prototype.put = put }
    IDBObjectStore.prototype.put = function (...args) {
      if (args[1] === key) throw new DOMException('synthetic', 'QuotaExceededError')
      return put.apply(this, args)
    }
  }, KEY)

const focused = (page) => page.evaluate(() => document.activeElement?.dataset.testid)

const LISTING = `record.state.meetings.push({ id: 'listing/1?x=<b>', name: 'Synthetic Listed Group', dayOfWeek: 2, time: '19:30', format: 'in-person', program: 'NA', isFavorite: true, reminderEnabled: false, reminderMinutesBefore: 30, updatedAtISO: '2026-12-20T01:00:00.000Z' })`

/** Source for seed: reflections as [id, date, words], newest first in the list by date. */
const REFLECTIONS = (rows) => `for (const [id, date, spoke] of ${JSON.stringify(rows)}) {
  record.state.reflections[id] = { id, date, spoke, createdAtISO: date + 'T09:00:00.000Z', updatedAtISO: date + 'T09:00:00.000Z' }
}`
const NOTES = (rows) => `for (const [date, share] of ${JSON.stringify(rows)}) {
  record.state.dailyNotes[date] = { date, share, updatedAtISO: date + 'T09:00:00.000Z' }
}`
const DAY = 86_400_000

const CASES = {
  'late worker control keeps unsaved Journal writing in the same editor': async () => {
    const { ctx, page, id, stored } = await open({ serviceWorkers: 'allow', holdRegistration: true })
    await id('nav-more').click()
    await id('nav-journal').click()
    await id('button-new-entry').click()
    await denyWrites(page)
    const editor = id('input-content')
    await editor.fill('RC-private-unsaved')
    const original = await editor.elementHandle()
    assert.equal(await page.evaluate(() => navigator.serviceWorker.controller === null), true)
    await page.evaluate(() => window.releaseRegistration())
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    assert.ok(await original.evaluate(el => el.isConnected && el.value === 'RC-private-unsaved'), 'the open editor keeps its words')
    assert.equal((await stored()).journalDrafts.new, undefined, 'not restored from disk')
    await page.evaluate(() => window.allowWrites())
    await ctx.close()
  },

  'first words take the member’s day, unless they or a logged meeting set it': async () => {
    // Ten to midnight in Perth, already the next day where the browser is.
    const app = await open({ at: '2026-12-26T02:50:00+11:00' })
    const { page, id, stored, seed, visit } = app
    await seed(`record.state.profile.timezone = 'Australia/Perth'
      record.state.meetings = [['m1', '2026-12-22'], ['m2', '2026-12-26']].map(([id, date]) => ({ id, name: 'Synthetic ' + id, date, createdAtISO: date + 'T09:00:00.000Z' }))
      ${REFLECTIONS([['r1', '2026-12-18', 'RC-private-older']])}`)
    await visit('journal', 'button-new-reflection')
    const day = id('input-reflection-date')
    const close = async () => {
      await page.keyboard.press('Escape')
      await id('reflection-sheet').waitFor({ state: 'hidden' })
    }
    const discard = async () => {
      await close()
      await seed('record.state.reflectionDrafts = {}')
      await visit('journal', 'button-new-reflection')
    }
    await id('button-new-reflection').click()
    assert.equal(await day.inputValue(), '2026-12-25')
    await page.clock.runFor(20 * 60_000)
    await id('input-reflection-spoke').fill('RC-private-first')
    assert.equal(await day.inputValue(), '2026-12-26', 'the field says the day it was written')
    await until(async () => (await stored()).reflectionDrafts.new?.date === '2026-12-26', 'the draft has the day it was written')
    await page.clock.fastForward(DAY)
    await id('input-reflection-spoke').fill('RC-private-first and more')
    assert.equal(await day.inputValue(), '2026-12-26', 'words already begun keep their day')
    await discard()

    await id('button-new-reflection').click()
    await day.fill('2026-12-20')
    await page.clock.fastForward(DAY)
    await id('input-reflection-spoke').fill('RC-private-chosen')
    assert.equal(await day.inputValue(), '2026-12-20', 'a day the member chose stays')
    await discard()

    for (const [meeting, date] of [['m1', '2026-12-22'], ['m2', '2026-12-26']]) {
      await visit(`journal?reflect=new&meeting=${meeting}`, 'input-reflection-spoke')
      assert.equal(await day.inputValue(), date, 'the reflection takes the day of the logged meeting')
      await page.clock.fastForward(DAY)
      await id('input-reflection-spoke').fill('RC-private-meeting')
      assert.equal(await day.inputValue(), date, 'and keeps it overnight')
      await until(async () => (await stored()).reflectionDrafts.new?.date === date, 'saved with the meeting’s day')
      await discard()
    }

    await id('button-edit-reflection').click()
    await id('input-reflection-spoke').fill('')
    await id('input-reflection-spoke').fill('RC-private-rewritten')
    assert.equal(await day.inputValue(), '2026-12-18', 'rewriting an old one keeps its day')
    await app.ctx.close()
  },

  'a delete that does not reach storage says so and brings the words back': async () => {
    const app = await open({ at: '2026-12-25T19:00:00+11:00' })
    const { page, id, stored, seed, visit } = app
    await seed(`${NOTES([['2026-12-25', 'RC-private-today'], ['2026-12-20', 'RC-private-earlier']])}
      ${REFLECTIONS([['r1', '2026-12-18', 'RC-private-kept']])}
      record.state.journalEntries = { a: { id: 'a', date: '2026-12-24T09:00:00.000Z', content: 'RC-private-entry', tags: [], updatedAtISO: '2026-12-24T09:00:00.000Z' } }`)
    for (const [day, words] of [['2026-12-25', 'RC-private-today'], ['2026-12-20', 'RC-private-earlier']]) {
      await visit('today-reflection', 'daily-heading')
      if (day !== '2026-12-25') await id(`daily-day-${day}`).click()
      await denyWrites(page)
      const heading = await id('daily-heading').innerText()
      await id('button-delete-daily').click()
      await id('button-confirm-delete-daily').click()
      await id('delete-daily-failed').waitFor()
      await id('button-keep-daily').click()
      await id('button-confirm-delete-daily').waitFor({ state: 'hidden' })
      assert.equal(await focused(page), 'button-delete-daily')
      assert.equal(await id('daily-heading').innerText(), heading, 'the page stays on its day')
      assert.equal(await id('input-daily-share').inputValue(), words)
      assert.equal((await stored()).dailyNotes[day].share, words)
      await page.evaluate(() => window.allowWrites())
      await id('button-delete-daily').click()
      assert.equal(await id('delete-daily-failed').count(), 0, 'an old failure is not shown again')
      await id('button-keep-daily').click()
      await id('button-confirm-delete-daily').waitFor({ state: 'hidden' })
    }

    // Emptied by hand.
    await visit('today-reflection', 'daily-heading')
    await denyWrites(page)
    await id('input-daily-share').fill('')
    await page.clock.runFor(1000)
    await id('write-failed').waitFor()
    await id('nav-more').click()
    await page.getByText('Not saved', { exact: true }).waitFor()
    assert.equal((await stored()).dailyNotes['2026-12-25'].share, 'RC-private-today')

    // Undo runs out on the page, or the page is left.
    for (const leave of [false, true]) {
      await visit('journal', 'reflection')
      await denyWrites(page)
      await id('button-delete-reflection').click()
      await id('journal-undo').waitFor()
      await page.mouse.move(2, 2)
      if (leave) await id('nav-more').click()
      else await page.clock.runFor(9000)
      await page.getByText('Not deleted', { exact: true }).waitFor()
      if (leave) await id('nav-journal').click()
      await id('reflection').filter({ hasText: 'RC-private-kept' }).waitFor()
      assert.equal((await stored()).reflections.r1.spoke, 'RC-private-kept')
    }
    await visit('journal', 'journal-entry-card')
    await denyWrites(page)
    await id('journal-entry-card').click({ button: 'right' })
    await page.getByRole('menuitem', { name: /delete/i }).click()
    await id('journal-undo').waitFor()
    await page.mouse.move(2, 2) // the bar comes up under the pointer, and waits while it is there
    await page.clock.runFor(9000)
    await page.getByText('Not deleted', { exact: true }).waitFor()
    await id('journal-entry-card').filter({ hasText: 'RC-private-entry' }).waitFor()
    await app.ctx.close()
  },

  'discarding asks first, for a new draft and for an edit': async () => {
    const app = await open()
    const { page, id, stored, seed, visit } = app
    await seed(REFLECTIONS([['r1', '2026-12-18', 'RC-private-kept']]))
    await visit('journal', 'reflection')
    for (const [opener, key] of [['button-new-reflection', 'new'], ['button-edit-reflection', 'edit:r1']]) {
      await id(opener).click()
      await id('input-reflection-spoke').waitFor()
      assert.equal(await id('button-discard-reflection').count(), 0, 'nothing to discard yet')
      await id('input-reflection-spoke').fill('RC-private-draft')
      await savedWords(app)
      const colour = (key) => id(key).evaluate((el) => getComputedStyle(el).color)
      assert.notEqual(await colour('button-discard-reflection'), await colour('button-close-reflection'), 'it does not look like Close')
      await id('button-discard-reflection').click()
      await id('button-confirm-discard').waitFor()
      assert.equal((await stored()).reflectionDrafts[key].spoke, 'RC-private-draft', 'one tap discards nothing')
      await id('button-keep-draft').click()
      await id('button-confirm-discard').waitFor({ state: 'hidden' })
      assert.equal(await id('input-reflection-spoke').inputValue(), 'RC-private-draft')
      assert.equal(await focused(page), 'button-discard-reflection')
      await id('button-discard-reflection').click()
      await id('button-confirm-discard').waitFor()
      await app.shot(`sheet-discard-${key.slice(0, 4)}`)
      await id('button-confirm-discard').click()
      await id('reflection-sheet').waitFor({ state: 'hidden' })
      await until(async () => (await stored()).reflectionDrafts[key] === undefined, 'the draft is gone')
      await until(async () => (await focused(page)) === opener, 'focus returns to the opener')
    }
    assert.equal((await stored()).reflections.r1.spoke, 'RC-private-kept')
    await app.ctx.close()
  },

  'a meeting whose date is not text does not take the sheet down': async () => {
    const app = await open()
    const { id, seed, visit } = app
    await seed(`record.state.meetings = [
      { id: 'm1', name: 'Synthetic Numeric', date: 20261222, createdAtISO: '2026-12-22T09:00:00.000Z' },
      { id: 'm2', name: 'Synthetic Dated', date: '2026-12-20', createdAtISO: '2026-12-20T09:00:00.000Z' },
    ]`)
    await visit('journal?reflect=new&meeting=m1', 'input-reflection-spoke')
    assert.equal(await id('select-reflection-meeting').inputValue(), 'm1')
    assert.match(await id('input-reflection-date').inputValue(), /^\d{4}-\d{2}-\d{2}$/)
    await id('input-reflection-spoke').fill('RC-private-numeric')
    await id('button-save-reflection').click()
    await id('reflection').waitFor()
    await visit('meetings', 'meeting-reflection')
    await app.ctx.close()
  },

  'an erased page turns over at midnight, and an earlier one can be rewritten': async () => {
    const app = await open({ at: '2026-12-25T23:50:00+11:00' })
    const { page, id, stored, seed, visit } = app
    await seed(NOTES([['2026-12-20', 'RC-private-earlier']]))
    await visit('today-reflection', 'daily-heading')
    await id('input-daily-share').fill('RC-private-erased')
    await page.clock.runFor(1000)
    await id('input-daily-share').fill('')
    await page.clock.runFor(20 * 60_000)
    await id('daily-heading').filter({ hasText: 'Saturday 26 December' }).waitFor()
    assert.equal(await id('button-daily-today').count(), 0)
    await id('daily-day-2026-12-20').click()
    await id('input-daily-share').fill('')
    await page.clock.runFor(2000)
    assert.match(await id('daily-heading').innerText(), /Sunday 20 December/, 'clearing a page to write it again keeps its day')
    await id('input-daily-share').fill('RC-private-again')
    await page.clock.runFor(1000)
    await until(async () => (await stored()).dailyNotes['2026-12-20']?.share === 'RC-private-again', 'rewritten on its own day')
    // Discreet mode never covers a field in use, also when its words are erased.
    await seed('record.state.settings.discreetMode = true')
    await visit('today-reflection', 'button-show-daily')
    await id('input-daily-share').fill('RC-private-typed')
    await page.clock.runFor(1000)
    await id('input-daily-share').fill('')
    assert.equal(await focused(page), 'input-daily-share')
    await page.clock.runFor(1000)
    assert.equal(await focused(page), 'input-daily-share')
    await app.ctx.close()
  },

  'every writing page shows keyboard focus, in either theme and any ink': async () => {
    // [where, what opens it, the ruled fields there]
    const PAGES = [
      ['journal', 'button-new-entry', ['input-content']],
      ['journal', 'button-new-reflection', ['input-reflection-spoke', 'input-reflection-share']],
      ['today-reflection', null, ['input-daily-share', 'input-daily-reflection']],
    ]
    /** How the field is drawn now, and what of its outline a scrolling or clipping parent would cut off. */
    const drawn = (field) => field.evaluate((el) => {
      const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      const rgba = (colour) => {
        paint.clearRect(0, 0, 1, 1)
        paint.fillStyle = colour
        paint.fillRect(0, 0, 1, 1)
        return [...paint.getImageData(0, 0, 1, 1).data]
      }
      const light = (colour) => rgba(colour).slice(0, 3)
        .map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
        .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
      const style = getComputedStyle(el)
      let parent = el.parentElement
      while (parent && rgba(getComputedStyle(parent).backgroundColor)[3] < 255) parent = parent.parentElement
      const [one, two] = [light(style.outlineColor), light(getComputedStyle(parent ?? document.body).backgroundColor)]
      const box = el.getBoundingClientRect()
      const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
      const cut = []
      for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
        const { overflowX, overflowY } = getComputedStyle(up)
        const edge = up.getBoundingClientRect()
        if (overflowX !== 'visible' && (box.left - reach < edge.left || box.right + reach > edge.right)) cut.push(`sides: ${up.className}`)
        if (overflowY !== 'visible' && (box.top - reach < edge.top || box.bottom + reach > edge.bottom)) cut.push(`ends: ${up.className}`)
      }
      return {
        outline: style.outlineStyle === 'none' ? 0 : parseFloat(style.outlineWidth),
        colour: style.outlineColor,
        solid: rgba(style.outlineColor)[3] === 255,
        contrast: (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05),
        shadow: style.boxShadow,
        size: [el.offsetWidth, el.offsetHeight, el.offsetLeft, el.offsetTop],
        cut,
      }
    })
    for (const colorScheme of ['dark', 'light']) {
      const app = await open({ colorScheme })
      const { page, id, seed, visit } = app
      for (const ink of ['keytag', 'graphite', 'jade', 'berry', 'ocean', 'custom']) {
        await seed(`record.state.settings.ink = '${ink}'; record.state.settings.inkColour = '#7a1fd0'`)
        for (const [path, opener, fields] of PAGES) {
          await visit(path, opener ?? fields[0])
          if (opener) await id(opener).click()
          await id(fields.at(-1)).waitFor()
          await page.waitForTimeout(400) // the sheet comes up
          assert.equal(await page.evaluate(() => document.documentElement.dataset.ink), ink)
          for (const key of fields) {
            const what = `${key}, ${colorScheme}, ${ink} ink`
            const field = id(key)
            await field.evaluate((el) => { el.scrollIntoView({ block: 'center' }); el.blur() })
            await page.waitForTimeout(100)
            const rest = await drawn(field)
            // Reached by the keyboard: out by one stop and back.
            await field.focus()
            await page.keyboard.press('Shift+Tab')
            await page.keyboard.press('Tab')
            assert.equal(await focused(page), key, `${what}: Tab reaches it`)
            await page.waitForTimeout(100)
            const active = await drawn(field)
            assert.equal(rest.outline, 0, `${what}: no outline until it has focus`)
            assert.ok(active.outline >= 2 && active.solid, `${what}: a solid outline of 2px or more, got ${active.outline}px ${active.colour} (shadow ${active.shadow})`)
            assert.ok(active.contrast >= 3, `${what}: outline stands 3:1 from the page, got ${active.contrast.toFixed(2)}`)
            assert.deepEqual(active.size, rest.size, `${what}: nothing moves`)
            assert.deepEqual(active.cut, [], `${what}: the outline is not cut off`)
          }
        }
      }
      await app.ctx.close()
    }
  },

  'focus follows what was shown or deleted': async () => {
    const app = await open({ at: '2026-12-25T19:00:00+11:00' })
    const { page, id, stored, seed, visit } = app
    const days = ['20', '19', '18', '17', '16', '15', '14']
    await seed(`record.state.settings.discreetMode = true
      ${REFLECTIONS(days.map((day) => [`r${day}`, `2026-12-${day}`, `RC-private-${day}`]))}
      ${NOTES(days.map((day) => [`2026-12-${day}`, `RC-private-${day}`]))}`)
    const press = async (key) => {
      await id(key).first().focus()
      await page.keyboard.press('Enter')
    }
    const at = (what) => page.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.innerText ?? ''}`).then((text) => assert.match(text, what))
    const settle = () => page.clock.runFor(100)
    await visit('journal', 'button-show-reflections')
    await press('button-show-reflections')
    await settle()
    await at(/^H2 What spoke to you/)
    await press('button-earlier-reflections')
    await settle()
    await at(/^LI [^]*RC-private-17/)
    await press('button-delete-reflection')
    await settle()
    assert.equal(await focused(page), 'button-undo-delete')
    await page.clock.runFor(20_000)
    assert.equal(await id('journal-undo').count(), 1, 'the countdown waits for a keyboard on Undo')
    await page.keyboard.press('Enter')
    await settle()
    await at(/^LI [^]*RC-private-20/)
    // A tap leaves no one on Undo, so the countdown runs.
    await id('button-delete-reflection').first().click()
    await page.mouse.move(2, 2)
    await settle()
    assert.equal(await focused(page), 'button-undo-delete')
    await page.clock.runFor(9000)
    await until(async () => (await stored()).reflections.r20 === undefined, 'a tapped delete settles by itself')

    await visit('today-reflection', 'button-show-daily')
    await press('button-show-daily')
    await settle()
    await at(/^H1 /)
    await press('button-earlier-days')
    await settle()
    await at(/^BUTTON [^]*RC-private-15/)
    await app.ctx.close()
  },

  'putting the phone away saves the daily page at once': async () => {
    const app = await open({ at: '2026-12-25T19:00:00+11:00' })
    const { page, id, stored, visit } = app
    await visit('today-reflection', 'input-daily-share')
    await page.clock.pauseAt(new Date('2026-12-25T20:00:00+11:00'))
    await id('input-daily-share').fill('RC-private-put-away')
    await new Promise((resolve) => setTimeout(resolve, 700))
    assert.equal((await stored()).dailyNotes['2026-12-25'], undefined, 'the half second has not passed')
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await until(async () => (await stored()).dailyNotes['2026-12-25']?.share === 'RC-private-put-away', 'saved as the phone was put away')
    await app.ctx.close()
  },
}

try {
  // One behaviour at a time, each on a fresh phone. All of them run, so one failure does not hide the next.
  let failures = 0
  for (const [name, run] of Object.entries(CASES)) {
    try {
      await run()
      console.log(`PASS ${name}`)
    } catch (error) {
      failures++
      console.log(`FAIL ${name}: ${String(error.stack).slice(0, 900)}`)
    }
  }
  assert.equal(failures, 0, `${failures} failed`)

  // Reflections: every way in, drafts, storage failure, edits and undo. Offline from the first draft on.
  const app = await open({ serviceWorkers: 'allow' })
  let backup
  {
    const { ctx, page, id, stored, seed, visit } = app
    await id('nav-more').click()
    await id('nav-journal').waitFor()
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await ctx.setOffline(true)
    await id('nav-journal').click()
    await id('button-new-reflection').waitFor()
    assert.ok(await page.evaluate(() => window.startedUncontrolled), 'Journal opened offline without a reload')
    await ctx.setOffline(false)
    console.log('PASS a page that missed activation opens Journal offline before any reload')
    assert.equal(await id('reflections').count(), 0, 'nothing is said about having written nothing')
    await id('button-new-reflection').click()
    await id('input-reflection-spoke').waitFor()
    assert.ok(await id('button-save-reflection').isDisabled())
    await id('input-reflection-spoke').fill('   ')
    assert.ok(await id('button-save-reflection').isDisabled(), 'blank words are not savable')
    const today = await id('input-reflection-date').inputValue()
    assert.equal(today, new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Melbourne' }).format(new Date()))
    await id('input-reflection-date').fill('2099-01-01')
    await id('input-reflection-label').focus()
    assert.equal(await id('input-reflection-date').inputValue(), today, 'a day still to come is not kept')
    await page.keyboard.press('Escape')
    await id('reflection-sheet').waitFor({ state: 'hidden' })
    assert.equal(await focused(page), 'button-new-reflection', 'focus returns to the row')
    await until(async () => Object.keys((await stored()).reflectionDrafts).length === 0, 'a blank page is not kept as a draft')

    await logMeeting(app, 'Synthetic Tuesday')
    await id('link-reflect-logged').click()
    await id('input-reflection-spoke').waitFor()
    await page.waitForFunction(() => location.pathname === '/journal' && !location.search)
    const first = (await stored()).meetings.find((meeting) => meeting.name === 'Synthetic Tuesday')
    assert.equal(await id('select-reflection-meeting').inputValue(), first.id)
    await id('input-reflection-spoke').fill('RC-private-spoke')
    await id('input-reflection-share').fill('RC-private-share')
    await id('input-reflection-label').fill('hope')
    await savedWords(app)
    assert.equal(Object.keys((await stored()).reflections).length, 0)
    await page.keyboard.press('Escape')
    await id('reflection-sheet').waitFor({ state: 'hidden' })
    assert.equal(await focused(page), 'button-new-reflection', 'arriving from a meeting, focus lands on the journal’s own row')
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 20000 }).catch(async () => {
      const worker = await page.evaluate(async () => {
        const found = await navigator.serviceWorker.getRegistration()
        return found ? { installing: found.installing?.state, waiting: found.waiting?.state, active: found.active?.state } : 'not registered'
      })
      assert.fail(`the offline worker did not take over: ${JSON.stringify(worker)}`)
    })
    await ctx.setOffline(true)
    await page.reload()
    await id('button-new-reflection').click()
    assert.equal(await id('input-reflection-spoke').inputValue(), 'RC-private-spoke')
    assert.equal(await id('input-reflection-share').inputValue(), 'RC-private-share')
    assert.equal(await id('select-reflection-meeting').inputValue(), first.id)
    console.log('PASS blank and future days refused; a draft from the log outlives closing, reload and going offline')

    // Another meeting, from the log and then from a listing: the words and their meeting stay as they were.
    await logMeeting(app, 'Synthetic Friday')
    const second = await until(async () => (await stored()).meetings.length === 2, 'second meeting logged').then(async () => (await stored()).meetings[1])
    await id('link-reflect-' + second.id).click()
    await id('reflection-other-meeting').waitFor()
    assert.match(await id('reflection-other-meeting').innerText(), /Synthetic Tuesday/)
    assert.equal(await id('input-reflection-spoke').inputValue(), 'RC-private-spoke')
    assert.equal((await stored()).reflectionDrafts.new.meetingId, first.id)
    await seed(LISTING)
    const fromListing = async () => {
      await page.goto(`${url}meetings`)
      await page.getByRole('button', { name: /Synthetic Listed Group/ }).first().click()
      await id('link-reflect-meeting').waitFor()
      // Read both in one go: the pop-up is centred, so anything that resizes it between two reads shifts only one of them.
      const [submit, row] = await page.evaluate(() => ['button-log-attendance', 'link-reflect-meeting'].map((t) => document.querySelector(`[data-testid="${t}"]`).getBoundingClientRect().toJSON()))
      assert.ok(row.y >= submit.y + submit.height && row.y - submit.y - submit.height < 20 && row.height >= 44, `the row sits directly under Log that I went (gap ${row.y - submit.y - submit.height}, row ${row.height})`)
      await id('link-reflect-meeting').click()
      await id('input-reflection-spoke').waitFor()
      await page.waitForFunction(() => location.pathname === '/journal' && !location.search)
    }
    await fromListing()
    assert.match(await id('reflection-other-meeting').innerText(), /Synthetic Tuesday/)
    assert.equal((await stored()).reflectionDrafts.new.meetingId, first.id)
    console.log('PASS starting from another meeting keeps the words and the meeting they belong to')

    await denyWrites(page)
    await id('button-save-reflection').click()
    await page.getByText('Not saved. Your words are still here. Try Save again.').waitFor()
    await id('write-failed').waitFor()
    assert.equal(await id('input-reflection-spoke').inputValue(), 'RC-private-spoke')
    assert.deepEqual((await stored()).reflections, {})
    assert.equal((await stored()).reflectionDrafts.new.spoke, 'RC-private-spoke')
    await page.evaluate(() => window.allowWrites())
    await id('button-save-reflection').click()
    await id('reflection-sheet').waitFor({ state: 'hidden' })
    await page.reload()
    await id('reflection').waitFor()
    assert.equal(await id('reflection').count(), 1, 'the retry made one reflection')
    const [one] = Object.values((await stored()).reflections)
    assert.deepEqual([one.spoke, one.share, one.label, one.meetingId, one.meetingName, one.date], ['RC-private-spoke', 'RC-private-share', 'hope', first.id, 'Synthetic Tuesday', today])
    assert.deepEqual((await stored()).reflectionDrafts, {})
    console.log('PASS full storage: the words stay in the sheet and in the saved draft, and a retry saves once')

    // A draft with words and no meeting takes the one it is opened from. An unknown id takes nothing.
    await visit('journal?reflect=new&meeting=%3Cimg%20src%3Dx%3E', 'input-reflection-spoke')
    assert.equal(await id('select-reflection-meeting').inputValue(), '')
    assert.ok(!(await page.locator('body').innerText()).includes('img src'))
    await id('input-reflection-spoke').fill('RC-private-new')
    await savedWords(app)
    await fromListing()
    assert.equal(await id('reflection-other-meeting').count(), 0)
    assert.equal((await stored()).reflectionDrafts.new.meetingName, 'Synthetic Listed Group')
    assert.equal(await id('input-reflection-spoke').inputValue(), 'RC-private-new')
    await id('button-close-reflection').click()
    await id('reflection-sheet').waitFor({ state: 'hidden' })

    // An edit and a new one, side by side.
    await id('button-edit-reflection').click()
    assert.equal(await id('input-reflection-spoke').inputValue(), 'RC-private-spoke')
    await id('input-reflection-spoke').fill('RC-private-edited')
    await savedWords(app)
    await page.keyboard.press('Escape')
    await id('reflection-sheet').waitFor({ state: 'hidden' })
    assert.equal(await focused(page), 'button-edit-reflection', 'focus returns to the edit button')
    const both = await stored()
    assert.deepEqual([both.reflectionDrafts.new.spoke, both.reflectionDrafts[`edit:${one.id}`].spoke, both.reflections[one.id].spoke], ['RC-private-new', 'RC-private-edited', 'RC-private-spoke'])
    await page.reload()
    await id('button-edit-reflection').click()
    assert.equal(await id('input-reflection-spoke').inputValue(), 'RC-private-edited')
    await id('button-discard-reflection').click()
    await id('button-confirm-discard').click()
    await id('reflection-sheet').waitFor({ state: 'hidden' })
    await id('button-edit-reflection').click()
    assert.equal(await id('input-reflection-spoke').inputValue(), 'RC-private-spoke', 'discarding goes back to the saved words')
    await id('input-reflection-spoke').fill('RC-private-edited')
    await denyWrites(page)
    await id('button-save-reflection').click()
    await page.getByText('Not saved. Your words are still here. Try Save again.').waitFor()
    assert.equal(await id('input-reflection-spoke').inputValue(), 'RC-private-edited')
    assert.equal((await stored()).reflections[one.id].spoke, 'RC-private-spoke')
    await page.evaluate(() => window.allowWrites())
    await id('button-save-reflection').click()
    await id('reflection-sheet').waitFor({ state: 'hidden' })
    await until(async () => (await stored()).reflections[one.id].spoke === 'RC-private-edited', 'edit saved')
    assert.equal((await stored()).reflectionDrafts.new.spoke, 'RC-private-new')
    await id('button-new-reflection').click()
    await id('button-save-reflection').click()
    await id('reflection-sheet').waitFor({ state: 'hidden' })
    assert.equal(await id('reflection').count(), 2)
    console.log('PASS an edit and a new one keep separate drafts; a failed edit leaves the original alone')

    await id('input-search').fill('private-NEW')
    assert.deepEqual(await id('reflection').locator('.font-serif').first().allInnerTexts(), ['RC-private-new'])
    assert.equal(await id('reflection').count(), 1)
    await id('input-search').fill('nothing like this')
    await id('journal-no-match').waitFor()
    assert.equal(await id('reflection').count(), 0)
    await id('button-clear-search').click()
    assert.equal(await id('reflection').count(), 2)

    const target = id('reflection').filter({ hasText: 'RC-private-new' })
    await target.getByTestId('button-delete-reflection').click()
    await id('journal-undo').filter({ hasText: 'Reflection deleted' }).waitFor()
    assert.equal(await target.count(), 0)
    await id('button-undo-delete').click()
    await target.waitFor()
    assert.equal(Object.keys((await stored()).reflections).length, 2)
    await target.getByTestId('button-delete-reflection').click()
    await id('nav-more').click()
    await until(async () => Object.keys((await stored()).reflections).length === 1, 'leaving the page settles the deletion')
    await visit('meetings', 'meeting-reflection')
    assert.deepEqual(await id('meeting-reflection').allInnerTexts(), ['RC-private-edited'], 'the log shows what was written about that meeting')
    console.log('PASS search finds reflections; delete has an undo; the log shows them; all of it offline')

    // Backup through the app, with a daily page and an unfinished draft in it.
    await visit('today-reflection', 'input-daily-share')
    await id('input-daily-share').fill('RC-private-daily')
    await savedWords(app)
    await visit('journal', 'button-new-reflection')
    await id('button-new-reflection').click()
    await id('input-reflection-spoke').fill('RC-private-unfinished')
    await savedWords(app)
    backup = await stored()
    await visit('settings', 'button-backup')
    await id('button-backup').click()
    const phrase = crypto.randomUUID()
    await id('input-passphrase').fill(phrase)
    await id('input-confirm-passphrase').fill(phrase)
    const [download] = await Promise.all([page.waitForEvent('download'), id('button-create-backup').click()])
    const chunks = []
    for await (const chunk of await download.createReadStream()) chunks.push(chunk)
    const buffer = Buffer.concat(chunks)
    assert.equal(buffer.includes('RC-private-'), false, 'the backup file is not readable')
    const other = await open()
    await other.visit('settings', 'button-import')
    await other.id('button-import').click()
    await other.id('input-file').setInputFiles({ name: 'synthetic.enc', mimeType: 'application/octet-stream', buffer })
    await other.id('input-import-passphrase').fill(phrase)
    await other.id('button-import-confirm').click()
    await other.id('input-import-passphrase').waitFor({ state: 'hidden' })
    await until(async () => Object.keys((await other.stored()).reflections).length === 1, 'restored')
    const restored = await other.stored()
    for (const key of ['reflections', 'reflectionDrafts', 'dailyNotes']) assert.deepEqual(restored[key], backup[key], key)
    await other.visit('journal', 'reflection')
    console.log('PASS encrypted backup carries reflections, their draft and the daily page to another phone')

    // A record saved by the version before this one.
    await other.seed(`record.version = 13; record.state.version = 13
      for (const key of ['reflections', 'reflectionDrafts', 'dailyNotes', 'keepsakes', 'avatar']) delete record.state[key]
      record.state.journalEntries = { a: { id: 'a', date: '2026-12-20T01:00:00.000Z', content: 'Synthetic older entry', tags: [], updatedAtISO: '2026-12-20T01:00:00.000Z' } }`)
    await other.visit('journal', 'journal-entry-card')
    assert.equal(await other.id('reflections').count(), 0)
    await other.id('button-new-reflection').click()
    await other.id('input-reflection-spoke').fill('RC-private-after-update')
    await other.id('button-save-reflection').click()
    await other.id('reflection').waitFor()
    await until(async () => Object.keys((await other.stored()).reflections).length === 1, 'saved after migrating')
    assert.equal((await other.stored()).journalEntries.a.content, 'Synthetic older entry')
    console.log('PASS a version 13 record opens with its journal intact and takes a reflection')
    await other.ctx.close()
    await ctx.setOffline(false)
    await ctx.close()
  }

  // Discreet mode, the Writing Helper and the sponsor link.
  {
    const quiet = await open({ height: 900 })
    const { page, id, stored, seed, visit, shot, setDiscreet } = quiet
    await visit('steps', 'book-open')
    await openStep(page)
    await page.locator('textarea[data-testid^=answer-]').first().fill('Synthetic step answer')
    await savedWords(quiet)
    await seed(`const now = new Date().toISOString(), day = now.slice(0, 10)
      record.state.journalEntries = { a: { id: 'a', date: now, content: 'Synthetic entry words', tags: [], updatedAtISO: now } }
      record.state.meetings = [{ id: 'm1', name: 'Synthetic Tuesday', date: day, createdAtISO: now }]
      record.state.reflections = { r1: { id: 'r1', date: day, spoke: 'RC-private-spoke', share: 'RC-private-share', label: 'RC-private-label', meetingId: 'm1', meetingName: 'Synthetic Tuesday', createdAtISO: now, updatedAtISO: now } }
      record.state.reflectionDrafts = { new: { date: day, spoke: 'RC-private-draft' } }
      record.state.dailyNotes = { '2026-01-02': { date: '2026-01-02', readingTitle: 'RC-private-title', share: 'RC-private-daily', reflection: 'RC-private-thought', updatedAtISO: now } }
      record.state.aiSponsorChat = { messages: {}, isTyping: false, settings: { includeJournals: true, includeStepWork: true, includeDailyCards: true } }`)

    await page.goto(`${url}ai-sponsor`)
    await id('button-ai-consent-accept').click()
    for (const [view, button] of [['digest', 'button-ai-make-digest'], ['patterns', 'button-ai-find-patterns']]) {
      await id('button-ai-options').click()
      await id(`button-ai-${view}`).click()
      await id(button).click()
      const text = await id('ai-send-preview-text').textContent()
      assert.ok(text.includes('Synthetic entry words') && text.includes('Synthetic step answer'), `${view}: the preview does hold the journal and steps`)
      assert.ok(!text.includes('RC-private-') && !text.includes('Synthetic Tuesday'), `${view}: no reflection or daily page`)
      await id('button-ai-preview-cancel').click()
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
    }
    await visit('sponsor-connection', 'button-choose-answers')
    const choices = await page.locator('body').innerText()
    assert.ok(choices.includes('Synthetic step answer') && !choices.includes('RC-private-'))
    assert.equal(await page.locator('[data-testid^=checkbox-share-]').count(), 1)
    console.log('PASS Writing Helper previews and sponsor choices hold no reflection or daily page')

    const body = () => page.locator('body').innerText()
    const talk = async () => {
      await id('nav-emergency').click()
      await page.locator('[data-talk-heading]').waitFor()
      const words = await body()
      await page.keyboard.press('Escape')
      await page.locator('[data-talk-heading]').waitFor({ state: 'hidden' })
      return words
    }
    await visit('', 'today-rhythm')
    assert.ok(!(await body()).includes('RC-private-'), 'nothing on Home even with discreet mode off')
    await setDiscreet(true)
    await visit('', 'nav-home')
    assert.doesNotMatch(await body(), /RC-private-|reflection|spoke to you/i)
    assert.doesNotMatch(await talk(), /RC-private-|reflection|spoke to you/i)
    await visit('meetings', 'meeting-m1')
    assert.ok(!(await body()).includes('RC-private-'), 'the log keeps the words out of sight')

    await visit('journal', 'button-show-reflections')
    assert.ok(!(await body()).includes('RC-private-'))
    await shot('journal-discreet-360')
    const section = await id('reflections').innerText()
    for (const query of ['RC-private-spoke', 'zzz']) {
      await id('input-search').fill(query)
      assert.equal(await id('reflections').innerText(), section, 'a search says nothing about covered words')
      assert.ok(!(await body()).includes('RC-private-'))
      await id('journal-no-match').waitFor()
    }
    await id('input-search').fill('')
    await id('button-new-reflection').click()
    await id('button-show-draft').waitFor()
    assert.ok(!(await page.content()).includes('RC-private-'), 'the unfinished one is covered too')
    await shot('sheet-discreet-360')
    await page.keyboard.press('Escape')
    await id('reflection-sheet').waitFor({ state: 'hidden' })
    await id('button-show-reflections').click()
    await id('reflection').filter({ hasText: 'RC-private-spoke' }).waitFor()
    await page.reload()
    await id('button-show-reflections').waitFor()
    assert.ok(!(await page.content()).includes('RC-private-'), 'covered again on the next visit')

    await visit('today-reflection', 'button-show-daily')
    assert.ok(!(await page.content()).includes('RC-private-'))
    await id('input-daily-share').pressSequentially('Written today')
    assert.equal(await id('input-daily-share').inputValue(), 'Written today', 'typing is never covered up')
    await savedWords(quiet)
    await page.reload()
    await id('button-show-daily').waitFor()
    assert.equal(await id('input-daily-share').count(), 0)
    await shot('daily-discreet-360')
    await id('button-show-daily').click()
    assert.equal(await id('input-daily-share').inputValue(), 'Written today')
    await id('daily-day-2026-01-02').filter({ hasText: 'RC-private-daily' }).waitFor()
    assert.equal((await stored()).settings.discreetMode, true)
    console.log('PASS discreet mode: nothing on Home, Talk or the log; Journal, its search and the daily page wait for Show')
    await quiet.ctx.close()
  }

  // The day is the member's own. Half past midnight in Melbourne is still the evening before in Perth.
  {
    const night = await open({ at: '2026-12-26T00:30:00+11:00' })
    const { page, id, stored, seed, visit } = night
    const heading = () => id('daily-heading').innerText()
    await visit('today-reflection', 'daily-heading')
    assert.match(await heading(), /Today’s reflection\s+Saturday 26 December/)
    await seed(`record.state.profile.timezone = 'Australia/Perth'`)
    await visit('today-reflection', 'daily-heading')
    assert.match(await heading(), /Today’s reflection\s+Friday 25 December/)
    await visit('journal', 'button-new-reflection')
    await id('button-new-reflection').click()
    assert.equal(await id('input-reflection-date').inputValue(), '2026-12-25')
    await page.keyboard.press('Escape')
    await id('reflection-sheet').waitFor({ state: 'hidden' })

    // 9:30 pm in Perth. A blank page turns over at midnight; one with words keeps its day.
    await visit('today-reflection', 'daily-heading')
    await page.clock.fastForward(2 * 3_600_000 + 29 * 60_000)
    assert.match(await heading(), /Friday 25 December/)
    await page.clock.runFor(2 * 60_000)
    await id('daily-heading').filter({ hasText: 'Saturday 26 December' }).waitFor()
    assert.equal(await id('button-daily-today').count(), 0)
    await page.clock.fastForward(23 * 3_600_000 + 58 * 60_000 + 30_000)
    assert.match(await heading(), /Saturday 26 December/)
    await id('input-daily-share').pressSequentially('Begun before mid')
    await page.clock.runFor(2 * 60_000)
    await id('button-daily-today').waitFor()
    await id('input-daily-share').pressSequentially('night')
    await page.clock.runFor(1000)
    assert.match(await heading(), /Reflection for\s+Saturday 26 December/)
    assert.equal(await id('input-daily-share').inputValue(), 'Begun before midnight')
    await until(async () => (await stored()).dailyNotes['2026-12-26']?.share === 'Begun before midnight', 'the words stay with the day they were begun')
    assert.equal((await stored()).dailyNotes['2026-12-27'], undefined)
    console.log('PASS the member’s own time zone names the day; midnight turns a blank page and leaves words where they are')

    // On to the new day, and back to the last one.
    await id('button-daily-today').click()
    await id('daily-heading').filter({ hasText: 'Sunday 27 December' }).waitFor()
    assert.equal(await id('input-daily-share').inputValue(), '')
    assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1')
    await id('input-daily-title').fill('An invented title')
    await page.getByRole('link', { name: 'Journal', exact: true }).click() // straight away, before the half second is up
    await id('link-today-reflection').click()
    assert.equal(await id('input-daily-title').inputValue(), 'An invented title')
    await until(async () => (await stored()).dailyNotes['2026-12-27']?.readingTitle === 'An invented title', 'the last keystrokes are kept')
    assert.deepEqual(await page.locator('[data-testid^=daily-day-]').evaluateAll((rows) => rows.map((row) => row.dataset.testid)), ['daily-day-2026-12-26'], 'only days with words are listed')
    await id('daily-day-2026-12-26').click()
    assert.equal(await id('input-daily-share').inputValue(), 'Begun before midnight')
    await id('input-daily-reflection').fill('Added later')
    await id('button-daily-today').click()
    await until(async () => (await stored()).dailyNotes['2026-12-26']?.reflection === 'Added later', 'an earlier page can be added to')
    await id('daily-day-2026-12-26').click()
    await id('button-delete-daily').click()
    await id('button-keep-daily').click()
    await id('button-confirm-delete-daily').waitFor({ state: 'hidden' })
    assert.equal(await focused(page), 'button-delete-daily')
    await id('button-delete-daily').click()
    await id('button-confirm-delete-daily').click()
    await id('daily-heading').filter({ hasText: 'Sunday 27 December' }).waitFor()
    await until(async () => (await stored()).dailyNotes['2026-12-26'] === undefined, 'an earlier page can be deleted')
    assert.equal(await id('daily-earlier').count(), 0)
    // Deleting straight after typing must not bring the words back.
    await id('button-confirm-delete-daily').waitFor({ state: 'hidden' })
    await id('input-daily-share').fill('Gone again')
    await id('button-delete-daily').click()
    await id('button-confirm-delete-daily').click()
    await id('button-confirm-delete-daily').waitFor({ state: 'hidden' })
    assert.equal(await id('input-daily-title').inputValue(), '')
    assert.equal(await id('input-daily-share').inputValue(), '')
    await page.clock.runFor(2000)
    await until(async () => Object.keys((await stored()).dailyNotes).length === 0, 'today can be deleted')

    const link = id('link-daily-reading')
    assert.deepEqual(await link.evaluate((a) => [a.href, a.target, a.rel]), ['https://na.org/daily-meditations/jft/', '_blank', 'noopener noreferrer'])
    assert.match(await link.innerText(), /na\.org\s+Opens in your browser/)
    assert.equal(await id('daily-reading').count(), 0)
    assert.equal(await page.locator('iframe, img, link[rel=prefetch], link[rel=preconnect]').count(), 0)
    assert.equal((await page.locator('body').innerText()).match(/not affiliated/g).length, 1)

    await id('input-daily-share').fill('RC-private-kept')
    await page.clock.runFor(1000)
    await savedWords(night)
    await denyWrites(page)
    await id('input-daily-share').fill('RC-private-kept-on-screen')
    await page.clock.runFor(1000)
    await id('write-failed').waitFor()
    assert.equal(await id('input-daily-share').inputValue(), 'RC-private-kept-on-screen')
    await page.evaluate(() => window.allowWrites())
    await id('write-failed').getByRole('button').click()
    await until(async () => Object.values((await stored()).dailyNotes)[0]?.share === 'RC-private-kept-on-screen', 'the retry saves the daily page')
    await visit('more', 'more-today-reflection')
    await id('more-today-reflection').click()
    await id('daily-heading').waitFor()
    await id('link-back-journal').click()
    await id('button-new-entry').waitFor()
    console.log('PASS earlier pages reopen, change and go; fast exits and full storage lose nothing; the reading is one plain link out')
    await night.ctx.close()
  }

  // How it sits on the phone.
  const SIZES = [[320, 680], [360, 740], [390, 844], [740, 360]]
  for (const colorScheme of ['dark', 'light']) {
    const look = await open({ colorScheme, at: '2026-12-25T19:00:00+11:00' })
    const { page, id, seed, visit, shot } = look
    const check = async (name, scope) => {
      // Changing the text size restarts every size transition, and a page measured mid-way reads wider than it is.
      await page.waitForTimeout(250)
      const found = await page.evaluate(async (selector) => {
        const audit = window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
        const root = document.querySelector(selector)
        const small = [...root.querySelectorAll('a,button,input,select,textarea')]
          .map((el) => [el.dataset.testid || el.innerText, Math.round(el.getBoundingClientRect().height * 10) / 10])
          .filter(([, height]) => height < 44)
        const wide = [...root.querySelectorAll('*')].filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX === 'auto').map((el) => `${el.dataset.testid || el.className} ${el.scrollWidth}/${el.clientWidth}`)
        const past = [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > innerWidth + 1 && !el.closest('.overflow-x-auto')).map((el) => `${el.dataset.testid || ''} ${el.className} ${el.getBoundingClientRect().right}`).slice(0, 8)
        return { small, wide, past, overflow: document.documentElement.scrollWidth - innerWidth, violations: (await audit).violations.map((v) => [v.id, v.nodes.map((n) => `${n.target} ${n.failureSummary}`)]) }
      }, scope)
      assert.ok(found.overflow <= 0, `${name}: fits across ${found.overflow} ${found.past.join('; ')}`)
      assert.deepEqual(found.wide, [], `${name}: nothing scrolls sideways`)
      assert.deepEqual(found.small, [], `${name}: full targets`)
      assert.deepEqual(found.violations, [], `${name}: axe`)
    }
    // The clock is installed, so timers inside axe need it to move.
    await page.clock.resume()
    const sweep = async (name, scope, only = SIZES) => {
      for (const [width, height] of only) {
        await page.setViewportSize({ width, height })
        await check(`${name} ${colorScheme} ${width}`, scope)
        await shot(`${name}-${colorScheme}-${width}`)
        await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
        await check(`${name} ${colorScheme} ${width} at 200%`, scope)
        if (width === 320) await shot(`${name}-${colorScheme}-${width}-200`)
        await page.evaluate(() => { document.documentElement.style.fontSize = '' })
      }
    }
    const SHEET = '[data-testid=reflection-sheet]'
    const DAILY = '.max-w-2xl:has([data-testid=daily-heading])'
    await visit('journal', 'button-new-reflection')
    await sweep('journal-blank', 'ul[aria-label="Other pages"]', [[360, 740]])
    await id('button-new-reflection').click()
    await id('input-reflection-spoke').waitFor()
    await sweep('sheet-empty', SHEET, [[320, 680], [360, 740]])
    await visit('today-reflection', 'daily-heading')
    await sweep('daily-empty', DAILY, [[360, 740], [390, 844]])

    await seed(`const now = '2026-12-24T09:00:00.000Z'
      const words = (id, date, spoke, rest) => ({ id, date, spoke, createdAtISO: now, updatedAtISO: now, ...rest })
      record.state.meetings = [{ id: 'm1', name: 'Tuesday Night Synthetic Group at the Long Hall', date: '2026-12-22', createdAtISO: now }]
      record.state.journalEntries = { a: { id: 'a', date: now, content: 'Walked home the long way.', mood: 6, tags: ['gratitude'], updatedAtISO: now } }
      record.state.reflections = {
        r1: words('r1', '2026-12-22', 'He said he still sets out two cups in the morning, and one of them is for whoever turns up.', { share: 'That I nearly did not come tonight, and what made me turn the car around.', label: 'turning up', meetingId: 'm1', meetingName: 'Tuesday Night Synthetic Group at the Long Hall' }),
        r2: words('r2', '2026-12-18', 'Quiet is allowed.', { meetingName: 'Synthetic Friday' }),
      }
      record.state.dailyNotes = {
        '2026-12-25': { date: '2026-12-25', readingTitle: 'An invented title', share: 'I want to say thank you to the person who drove me home last week.\\n\\nI never told them it was the hard night.', reflection: 'Ask for the lift. People like being asked.', updatedAtISO: now },
        '2026-12-23': { date: '2026-12-23', share: 'Slept badly. Went anyway, and stayed to stack chairs.', updatedAtISO: now },
        '2026-12-19': { date: '2026-12-19', reflection: 'Less talking, more tea.', updatedAtISO: now },
      }`)
    await visit('journal', 'reflection')
    await sweep('journal', '[data-testid=reflections]')
    if (SHOTS) {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.screenshot({ path: `${SHOTS}/journal-full-${colorScheme}-390.png`, fullPage: true })
    }
    await id('button-edit-reflection').first().click()
    await id('input-reflection-spoke').waitFor()
    await sweep('sheet-filled', SHEET)
    await id('button-save-reflection').click({ trial: true }) // still landscape: Save can be reached and is not covered
    await shot(`sheet-end-${colorScheme}-740`)
    // The ways out: discarding, a delete with its undo, and what a full phone says.
    const NARROW = [[320, 680], [390, 844]]
    const asking = (button) => `[role=dialog]:has([data-testid=${button}])`
    await id('input-reflection-share').fill('Synthetic change')
    for (const size of NARROW) {
      await page.setViewportSize({ width: size[0], height: size[1] })
      await id('button-discard-reflection').scrollIntoViewIfNeeded()
      await sweep('sheet-discard', SHEET, [size])
    }
    await id('button-discard-reflection').click()
    await id('button-confirm-discard').waitFor()
    await sweep('discard-asks', asking('button-confirm-discard'), NARROW)
    await id('button-confirm-discard').click()
    await id('reflection-sheet').waitFor({ state: 'hidden' })
    await denyWrites(page)
    await id('button-delete-reflection').first().click()
    await id('journal-undo').waitFor()
    await page.mouse.move(2, 2)
    // Hold the countdown from the keyboard while the slow layout sweep runs: focus Undo under keyboard modality
    // (Shift), so it matches :focus-visible whatever took the focus before.
    await page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : undefined))
    await page.keyboard.press('Shift')
    await id('button-undo-delete').focus()
    assert.equal(await focused(page), 'button-undo-delete', 'Undo has the keyboard focus')
    await sweep('journal-undo', '[data-testid=journal-undo]', NARROW)
    // Let go: a fresh countdown starts, and runs out against the refused save.
    await page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement.blur() : undefined))
    await page.waitForTimeout(250)
    await page.clock.fastForward(9000)
    await page.getByText('Not deleted', { exact: true }).waitFor({ timeout: 20_000 })
    for (const [width, height] of NARROW) {
      await page.setViewportSize({ width, height })
      await shot(`journal-not-deleted-${colorScheme}-${width}`)
    }
    await visit('today-reflection', 'button-delete-daily')
    await denyWrites(page)
    await id('button-delete-daily').click()
    await id('button-confirm-delete-daily').click()
    await id('delete-daily-failed').waitFor()
    await sweep('daily-not-deleted', asking('button-confirm-delete-daily'), NARROW)
    await id('button-keep-daily').click()
    await id('button-confirm-delete-daily').waitFor({ state: 'hidden' })
    for (const field of ['share', 'reflection', 'title']) await id(`input-daily-${field}`).fill('')
    // Flush the last edit before measuring: its write replaces the previous field’s warning.
    await id('input-daily-title').blur()
    await id('write-failed').waitFor()
    for (const size of NARROW) {
      await page.setViewportSize({ width: size[0], height: size[1] })
      await id('write-failed').scrollIntoViewIfNeeded()
      await sweep('daily-emptied-not-saved', '[data-testid=write-failed]', [size])
    }
    await visit('more', 'more-avatar')
    for (const [width, height] of NARROW) {
      await page.setViewportSize({ width, height })
      await shot(`more-${colorScheme}-${width}`)
    }
    await visit('today-reflection', 'daily-earlier')
    await sweep('daily', DAILY)
    if (SHOTS) {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.screenshot({ path: `${SHOTS}/daily-full-${colorScheme}-390.png`, fullPage: true })
    }
    await page.setViewportSize({ width: 360, height: 740 })
    await visit('meetings', 'meetings-log')
    await id('meetings-log').scrollIntoViewIfNeeded()
    await check(`meeting log ${colorScheme}`, '[data-testid=meetings-log]')
    await shot(`log-${colorScheme}-360`)
    console.log(`PASS ${colorScheme}: sheet, Journal, daily page and log at 320, 360, 390 and landscape, and at double text size; axe clean, full targets`)
    await look.ctx.close()
  }

  assert.deepEqual(outside, [])
  assert.deepEqual(problems, [])
  console.log('PASS no outside or API requests, no page errors, no member words in the console')
} finally {
  await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
