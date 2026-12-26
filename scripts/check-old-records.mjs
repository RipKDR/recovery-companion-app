// Records earlier releases really wrote, opened once by this build. scripts/fixtures/old-records.json holds them, says which
// commit each came from, and is rebuilt by make-old-records.mjs. Refusing damaged and future records is in check-resilience.
// Synthetic data in a throwaway browser profile. Nothing is requested outside the local preview.
import { serveNaList } from './na-list.mjs'
import { openStep } from './open-step.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const RECORDS = JSON.parse(readFileSync(new URL('fixtures/old-records.json', import.meta.url), 'utf8'))
assert.deepEqual(RECORDS.map(({ id }) => id), ['unversioned', 'v10', 'v11', 'v12', 'v13', 'v14', 'v15-before-books'])
const KEY = 'recovery-companion-storage'
// Two days after the records were last used, so nothing in them is old enough for the app to clear away.
const NOW = '2026-12-05T10:00:00+11:00'
// The app works these out again whenever it opens.
const WORKED_OUT = new Set(['version', 'riskSignals', 'meetingCache'])
// The first release's in-app sponsor connection never reached anyone. Version 11 takes it out.
const TAKEN_OUT = ['sponsorRelationships', 'sharedItems', 'sponsorMessages', 'sponsorSummaries']

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = server.resolvedUrls.local[0]
assert.equal(new URL(base).hostname, '127.0.0.1')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const outside = []
const problems = []

/** Every value the old record held that is not in the new one just as it was. New fields beside them are fine. */
function lost(before, after, path = '') {
  if (before === null || typeof before !== 'object') return Object.is(before, after) ? [] : [`${path}: ${JSON.stringify(before)} is now ${JSON.stringify(after)}`]
  if (after === null || typeof after !== 'object') return [`${path} is gone`]
  if (Array.isArray(before) && before.length !== after.length) return [`${path}: ${before.length} are now ${after.length}`]
  return Object.entries(before).flatMap(([key, value]) => lost(value, after[key], `${path}/${key}`))
}

/** What a release's own record should hold once this build has opened it. */
function expected(id, state) {
  const want = Object.fromEntries(Object.entries(state).filter(([key]) => !WORKED_OUT.has(key) && !TAKEN_OUT.includes(key)))
  // A break resets just the running count and its start. Previous days and the longest count must survive.
  want.streaks = structuredClone(state.streaks)
  for (const streak of Object.values(want.streaks)) {
    delete streak.current
    delete streak.startDate
  }
  // Version 11 puts the step in each answer's key. Two steps' q1 were already one answer by then.
  if (id === 'unversioned' || id === 'v10') want.stepAnswers = { '2:q1': state.stepAnswers.q1, '1:q2': state.stepAnswers.q2 }
  // Version 12 turns a clean date in the future into the day it is opened. Checked on its own below.
  if (id === 'v11') want.profile = { ...state.profile, cleanDate: undefined }
  return want
}

async function open({ id, commit, record }) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: 'reduce', timezoneId: 'Australia/Melbourne', serviceWorkers: 'block' })
  ctx.setDefaultTimeout(12_000)
  await ctx.addInitScript(() => {
    addEventListener('click', (event) => {
      if (event.target.closest?.('a[href^="tel:"], a[href^="sms:"], a[href^="mailto:"]')) event.preventDefault()
    }, true)
  })
  await ctx.route('**/*', (route) => {
    const target = route.request().url()
    if (target.startsWith(base) && !target.startsWith(`${base}api/`)) return route.continue()
    outside.push(target)
    return route.abort()
  })
  await serveNaList(ctx)
  const page = await ctx.newPage()
  page.on('pageerror', (error) => problems.push(`${id}: ${error.message}`))
  await page.clock.install({ time: new Date(NOW) })
  const key = (name) => page.getByTestId(name)
  const saved = () => page.evaluate((name) => new Promise((resolve, reject) => {
    const request = indexedDB.open('keyval-store')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const get = request.result.transaction('keyval').objectStore('keyval').get(name)
      get.onsuccess = () => { request.result.close(); resolve(JSON.parse(get.result)) }
    }
  }), KEY)

  // A page of this origin that does not start the app, so the first thing the app ever finds is the old record.
  await page.goto(`${base}privacy.html`)
  await page.evaluate(([name, text]) => new Promise((resolve, reject) => {
    const request = indexedDB.open('keyval-store')
    request.onupgradeneeded = () => request.result.createObjectStore('keyval')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const tx = request.result.transaction('keyval', 'readwrite')
      tx.objectStore('keyval').put(text, name)
      tx.oncomplete = () => { request.result.close(); resolve() }
      tx.onerror = () => reject(tx.error)
    }
  }), [KEY, JSON.stringify(record)])

  const loads = []
  page.on('request', (request) => request.isNavigationRequest() && request.frame() === page.mainFrame() && loads.push(request.url()))
  await page.goto(base)
  await key('nav-home').waitFor()
  await key('keyring').waitFor()
  assert.equal(await key('retry-read').count() + await key('input-name').count() + await key('error-boundary').count(), 0, `${id}: Home, not an error or setup`)

  const check = async (when) => {
    const { state, version } = await saved()
    assert.deepEqual([version, state.version], [15, 15], `${id} ${when}`)
    assert.deepEqual(lost(JSON.parse(JSON.stringify(expected(id, record.state))), state), [], `${id} (${commit}) ${when}: nothing is lost`)
    assert.deepEqual(Object.keys(state.stepAnswers).sort(), Object.keys(expected(id, record.state).stepAnswers).sort(), `${id} ${when}: no answer twice`)
    assert.deepEqual(TAKEN_OUT.filter((name) => name in state), [], `${id} ${when}: the old sponsor connection is gone`)
    // Fields the release did not have, down to today's step books and voices.
    for (const name of ['reflections', 'reflectionDrafts', 'dailyNotes', 'keepsakes', 'garden', 'journalDrafts', 'keytagNotes', 'stepBooks', 'voiceNotes', 'voiceLinks']) {
      assert.ok(state[name] && typeof state[name] === 'object' && !Array.isArray(state[name]), `${id} ${when}: ${name}`)
    }
    assert.ok(Array.isArray(state.readingDays) && typeof state.openBookId === 'string', `${id} ${when}`)
    assert.equal(state.profile.cleanDate.slice(0, 10), id === 'v11' ? '2026-12-04' : '2026-06-01', `${id} ${when}: clean date`)
  }
  assert.equal(record.state.streaks.journaling.longest, 2, `${id}: fixture has a previous streak`)
  await check('opened')
  assert.deepEqual(loads, [base], `${id}: opened once, without a reload`)

  // Each screen draws the old data, and visiting them loses none of it.
  const shows = async (path, text) => {
    await page.goto(base + path)
    await page.getByText(text).first().waitFor()
    assert.equal(await key('error-boundary').count(), 0, `${id} /${path}`)
  }
  await shows('journal', 'Sample journal entry')
  await shows('contacts', 'Sam Sample')
  await shows('meetings', 'Sample Home Group')
  await shows('analytics', 'From 1 entry with a mood')
  // Counting came with version 8, and is off until it is asked for.
  await shows('usage-insights', id === 'unversioned' ? 'Counting is off' : /things? counted/)
  await shows('achievements', 'First journal entry')
  const achievement = key('achievement-journal-starter')
  // Unversioned records have no unlocks. Only those should earn this on the day they are opened.
  await achievement.getByText(id === 'unversioned' ? 'Done 5 December 2026' : 'Done 2 December 2026', { exact: true }).waitFor()
  assert.equal(await achievement.getAttribute('data-state'), 'done', `${id}: completed journal achievement`)
  await shows('settings', 'Robin Sample')
  await page.goto(`${base}steps`)
  await openStep(page, 2)
  await key('button-questions').click()
  await key('question-jump-q1').click()
  assert.equal(await key('answer-q1').inputValue(), 'Step two, sample', `${id}: the answer is on its own step`)
  await check('after a look round')
  await ctx.close()
  console.log(`PASS ${id} from ${commit}: opened once as version 15 with everything in it`)
}

try {
  for (const release of RECORDS) await open(release)
  assert.deepEqual(problems, [])
  assert.deepEqual(outside, [], 'no outside requests')
} finally {
  await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
