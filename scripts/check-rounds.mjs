// A second time through a question: the new answer is the one on its page, the earlier answer stays a tap away,
// the question's own wording is kept with each answer, and a step is finished by going through it with a sponsor.
// A link carries rounds and wording to the sponsor, and an older link without them still opens.
// Invented data only. The sponsor transport is answered here and every other origin is blocked.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { serveNaList } from './na-list.mjs'
import { openStep } from './open-step.mjs'
import { open as unseal, seal } from '../src/lib/sponsor-link/crypto.ts'
import { base64UrlToBytes, buildLinkUrl, bytesToBase64Url } from '../src/lib/sponsor-link/format.ts'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const axePath = require.resolve('axe-core/axe.min.js')
const out = process.env.RC_SCREENSHOTS
if (out) mkdirSync(out, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const origin = new URL(url).origin
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome' })
const problems = []
const outside = []
const records = new Map()
const sent = []

const stepOne = JSON.parse(await readFile(new URL('../public/content/steps/1.json', import.meta.url), 'utf8'))
const q1Prompt = stepOne.questions.find((question) => question.id === 'q1').prompt
const q2Prompt = stepOne.questions.find((question) => question.id === 'q2').prompt
const OLD_WORDING = 'Old wording the member answered'
const AT = '2026-12-02T08:00:00.000Z'

async function open({ width = 390, height = 844, touch = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    timezoneId: 'Australia/Melbourne',
    locale: 'en-AU',
    serviceWorkers: 'block',
  })
  ctx.setDefaultTimeout(8000)
  await ctx.addInitScript({ path: axePath })
  await ctx.addInitScript(() => localStorage.setItem('theme', 'dark'))
  await ctx.route('**/*', (route) => {
    const request = route.request()
    const target = request.url()
    if (target.startsWith(`${url}api/sponsor-link`) && request.method() === 'PUT') {
      sent.push({ id: new URL(target).searchParams.get('id'), bytes: request.postDataBuffer() })
      return route.fulfill({ status: 204 })
    }
    if (target.startsWith(url) && !target.startsWith(`${url}api/`)) return route.continue()
    outside.push(target)
    return route.abort()
  })
  await serveNaList(ctx)
  const page = await ctx.newPage()
  page.on('pageerror', (error) => problems.push(error.message))
  const id = (key) => page.getByTestId(key)
  const state = () =>
    page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const request = indexedDB.open('keyval-store')
          request.onerror = () => reject(request.error)
          request.onsuccess = () => {
            const get = request.result.transaction('keyval').objectStore('keyval').get('recovery-companion-storage')
            get.onsuccess = () => {
              request.result.close()
              resolve(typeof get.result === 'string' ? JSON.parse(get.result).state : get.result?.state)
            }
          }
        }),
    )
  const seed = async (changes) => {
    await page.goto(`${url}privacy.html`)
    await page.evaluate(
      (next) =>
        new Promise((resolve, reject) => {
          const request = indexedDB.open('keyval-store')
          request.onerror = reject
          request.onsuccess = () => {
            const store = request.result.transaction('keyval', 'readwrite').objectStore('keyval')
            const get = store.get('recovery-companion-storage')
            get.onsuccess = () => {
              const record = JSON.parse(get.result)
              Object.assign(record.state, next)
              const put = store.put(JSON.stringify(record), 'recovery-companion-storage')
              put.onsuccess = () => {
                request.result.close()
                resolve()
              }
              put.onerror = reject
            }
          }
        }),
      changes,
    )
  }
  const until = async (check, what) => {
    for (let tries = 0; tries < 80; tries++) {
      if (await check()) return
      await new Promise((done) => setTimeout(done, 60))
    }
    assert.fail(what)
  }
  const field = () => page.locator('textarea[data-testid^=answer-]')
  const look = async () => {
    const report = await page.evaluate(async () => {
      const audit = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
      return audit.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`)
    })
    assert.deepEqual(report, [], 'axe violations')
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    assert.equal(over, 0, 'sideways scroll')
  }
  await page.goto(url)
  await id('input-name').fill('Demo')
  await id('input-clean-date').fill('2024-02-10')
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
  await id('nav-home').waitFor()
  await until(async () => (await state())?.onboardingComplete, 'setup saved')
  return { ctx, page, id, state, seed, until, field, look }
}

async function sponsorOpen(link) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    timezoneId: 'Australia/Melbourne',
    locale: 'en-AU',
    serviceWorkers: 'block',
  })
  ctx.setDefaultTimeout(8000)
  await ctx.route('**/*', (route) => {
    const request = route.request()
    const target = request.url()
    if (target.startsWith(`${url}api/sponsor-link`) && request.method() === 'GET') {
      const id = new URL(target).searchParams.get('id')
      if (records.has(id)) return route.fulfill({ status: 200, contentType: 'application/octet-stream', body: records.get(id) })
      return route.fulfill({ status: 404, json: { error: 'not_found' } })
    }
    if (target.startsWith(url) && !target.startsWith(`${url}api/`)) return route.continue()
    outside.push(target)
    return route.abort()
  })
  await serveNaList(ctx)
  const page = await ctx.newPage()
  page.on('pageerror', (error) => problems.push(error.message))
  const id = (key) => page.getByTestId(key)
  await page.goto(buildLinkUrl(origin, link.id, link.key))
  await id('text-sponsor-title').waitFor()
  return { ctx, page, id }
}

let stage = 'startup'
try {
  stage = 'signoff at 200% text'
  {
    const { ctx, page, id, state, until } = await open({ width: 320, height: 568, touch: true })
    await page.goto(`${url}steps`)
    await openStep(page)
    await id('button-previous').tap()
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    await id('button-mark-through').tap()
    await id('step-signoff-sheet').waitFor()
    const save = id('button-save-signoff')
    // Check touch reach before fill or tap can auto-scroll a clipped field into view.
    const cdp = await ctx.newCDPSession(page)
    const reachable = () => save.evaluate(el => {
      const r = el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))
    })
    const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 160, y }] : [] })
    for (let n = 0; n < 4 && !(await reachable()); n++) {
      await touch('touchStart', 500)
      for (let y = 460; y >= 140; y -= 40) await touch('touchMove', y)
      await touch('touchEnd')
    }
    assert.ok(await reachable(), 'swiping the sheet reaches Save at 200% text')
    await id('signoff-name').fill('Sam')
    const date = id('signoff-date')
    await date.fill('2026-12-14')
    assert.ok(await date.evaluate(el => el.scrollWidth <= el.clientWidth), 'the date fits at 200% text')
    if (out) await page.screenshot({ path: `${out}/signoff-200.png` })
    await save.tap()
    await id('step-signoff-sheet').waitFor({ state: 'hidden' })
    assert.match(await id('text-step-signoff').innerText(), /Through with Sam, 14 Dec 2026/)
    await until(async () => (await state()).stepBooks['book-1']?.signoffs?.['1']?.name === 'Sam', 'signoff saved at 200% text')
    await ctx.close()
    console.log('PASS signoff saved by touch at 320x568 with 200% text')
  }

  // A: a second answer keeps the first; old answers get their wording once the questions load; signoff finishes a step.
  stage = 'rounds and signoff'
  {
    const m = await open()
    const { ctx, page, id, state, seed, until, field, look } = m
    await seed({
      stepAnswers: { '1:q1': { questionId: 'q1', stepNumber: 1, answer: 'Earlier words', updatedAtISO: '2025-03-03T09:00:00.000Z' } },
    })
    await page.goto(`${url}steps`)
    await openStep(page)
    // The answer above is already written: the book opens at the next question, so step back to question 1.
    await id('button-previous').click()
    await id('question-q1').waitFor()
    await until(async () => (await state()).stepAnswers['1:q1']?.questionText === q1Prompt, 'old answer gets its wording once questions load')
    assert.equal((await state()).stepAnswers['1:q1'].updatedAtISO, '2025-03-03T09:00:00.000Z', 'wording fill does not rewrite the answer time')
    assert.equal(await field().inputValue(), 'Earlier words')
    const writeAgain = await id('button-write-again-q1').boundingBox()
    assert.ok(writeAgain.height >= 44 && writeAgain.x >= 0 && writeAgain.x + writeAgain.width <= 390, 'Write it again is a comfortable touch target')
    await id('button-write-again-q1').click()
    assert.equal(await field().inputValue(), '', 'a fresh round starts blank')
    assert.match(await page.locator('body').innerText(), /Round 2\. Your earlier answer stays\./)
    // Emptied again, a new round is not begun: the way back stays, here and after a reload.
    await field().fill('S')
    await until(async () => (await state()).stepAnswers['1:q1:r2']?.answer === 'S', 'first letter saved')
    await field().fill('')
    await until(async () => (await state()).stepAnswers['1:q1:r2']?.answer === '', 'emptied round saved')
    assert.equal(await field().inputValue(), '')
    await id('button-cancel-new-round-q1').click()
    assert.equal(await field().inputValue(), 'Earlier words', 'the last answer comes back')
    await page.reload()
    await id('question-q1').waitFor()
    assert.equal(await field().inputValue(), 'Earlier words', 'an emptied round does not hide the last answer')
    assert.match(await page.locator('body').innerText(), /1 answered/)
    await id('button-write-again-q1').click()
    await field().fill('Second time words')
    await until(async () => (await state()).stepAnswers['1:q1:r2']?.answer === 'Second time words', 'round two saved')
    const after = await state()
    assert.equal(after.stepAnswers['1:q1'].answer, 'Earlier words', 'the earlier answer is untouched')
    assert.equal(after.stepAnswers['1:q1:r2'].round, 2)
    assert.equal(after.stepAnswers['1:q1:r2'].questionText, q1Prompt)
    await look()
    await id('button-earlier-answers-q1').click()
    await id('earlier-answers').waitFor()
    assert.match((await id('earlier-answers').innerText()).replace(/\s+/g, ' '), /Round 1.*Earlier words/)
    await look()
    await page.keyboard.press('Escape')
    await id('earlier-answers').waitFor({ state: 'hidden' })
    await page.reload()
    await id('question-q1').waitFor()
    assert.equal(await field().inputValue(), 'Second time words', 'the latest round is the one shown')
    assert.match((await page.getByTestId('book-leaves').innerText()).replace(/\s+/g, ' '), /Round 2/)
    await id('button-previous').click()
    await id('step-title-page').waitFor()
    await id('button-mark-through').click()
    await id('step-signoff-sheet').waitFor()
    assert.equal(await id('button-save-signoff').isDisabled(), true, 'a signoff needs a first name')
    await id('signoff-name').fill('Marcus')
    await id('signoff-date').fill('2026-12-14')
    await id('button-save-signoff').click()
    await id('step-signoff-sheet').waitFor({ state: 'hidden' })
    assert.match(await id('text-step-signoff').innerText(), /Through with Marcus, 14 Dec 2026/)
    await until(async () => (await state()).stepBooks['book-1']?.signoffs?.['1']?.name === 'Marcus', 'signoff saved with the book')
    await look()
    await id('button-back').click()
    await id('step-selector').waitFor()
    const selector = (await id('step-selector').innerText()).replace(/\s+/g, ' ')
    assert.match(selector, /Through with Marcus, 14 Dec 2026/)
    assert.match(selector, /1 through with a sponsor/)
    assert.doesNotMatch(selector, /of 12 written/, 'answering questions is not what finishes a step')
    await id('step-card-1').click()
    await page.locator('[data-testid="step-title-page"], [data-testid="question-q1"]:visible').first().waitFor()
    if (!(await id('step-title-page').isVisible())) await id('button-previous').click()
    await id('step-title-page').waitFor()
    await id('button-edit-signoff').click()
    await id('button-remove-signoff').click()
    await id('step-signoff-sheet').waitFor({ state: 'hidden' })
    await id('button-mark-through').waitFor()
    await until(async () => !(await state()).stepBooks['book-1']?.signoffs, 'signoff removed')
    await seed({
      stepAnswers: { '1:q1': { questionId: 'q1', stepNumber: 1, answer: 'First pass', updatedAtISO: AT, questionText: OLD_WORDING } },
    })
    await page.goto(`${url}steps`)
    await openStep(page)
    if (!(await id('question-q1').isVisible())) await id('button-previous').click()
    await id('question-q1').waitFor()
    assert.ok((await id('question-q1').innerText()).includes(OLD_WORDING))
    await field().fill('Corrected first pass')
    await until(async () => (await state()).stepAnswers['1:q1'].answer === 'Corrected first pass', 'edit saved')
    assert.equal((await state()).stepAnswers['1:q1'].questionText, OLD_WORDING)
    await id('button-write-again-q1').click()
    assert.ok((await id('question-q1').innerText()).includes(q1Prompt))
    await field().fill('New pass')
    await id('button-earlier-answers-q1').click()
    assert.ok((await id('earlier-answers').innerText()).includes(OLD_WORDING))
    assert.deepEqual(problems, [])
    await ctx.close()
    console.log('PASS a second answer keeps the first, wording fills in after load, and through-with-sponsor is the finish mark')
  }

  // B: a link carries rounds and wording; the sponsor page shows both rounds, uses the stored wording, and keeps a
  // note per round; a link made before this change still opens.
  stage = 'sponsor link rounds'
  {
    const m = await open()
    const { ctx, page, id, state, seed, until } = m
    await seed({
      stepAnswers: {
        '1:q1': { questionId: 'q1', stepNumber: 1, answer: 'Round one answer', updatedAtISO: '2026-12-01T00:00:00.000Z', questionText: OLD_WORDING },
        '1:q1:r2': { questionId: 'q1', stepNumber: 1, answer: 'Round two answer', updatedAtISO: '2026-12-02T00:00:00.000Z', round: 2, questionText: OLD_WORDING + ' again' },
        '1:q3': { questionId: 'q3', stepNumber: 1, answer: 'Private earlier answer', updatedAtISO: AT },
        '1:q3:r2': { questionId: 'q3', stepNumber: 1, answer: 'Only this round', updatedAtISO: AT, round: 2, questionText: 'Separate choice' },
        '1:q2': { questionId: 'q2', stepNumber: 1, answer: 'Second question answer', updatedAtISO: '2026-12-02T00:00:00.000Z' },
      },
    })
    await page.goto(`${url}sponsor-connection`)
    await id('checkbox-share-1:q1:r2').waitFor()
    await until(async () => (await id('sponsor-choose').innerText()).includes(q2Prompt), 'answer without stored wording shows the content prompt')
    const choices = (await id('sponsor-choose').innerText()).replace(/\s+/g, ' ')
    assert.match(choices, /Step 1 · Old wording the member answered/, 'a first-round answer keeps the plain label')
    assert.match(choices, /Step 1 · Round 2 · Old wording the member answered/)
    assert.ok(choices.includes(q2Prompt), 'an answer with no stored wording uses this phone’s copy')
    await id('checkbox-share-1:q1').click()
    await id('checkbox-share-1:q1:r2').click()
    await id('checkbox-share-1:q2').click()
    await id('checkbox-share-1:q3:r2').click()
    await id('button-create-sponsor-link').click()
    await id('sheet-send-answers').waitFor()
    const preview = (await id('sheet-send-answers').innerText()).replace(/\s+/g, ' ')
    assert.match(preview, /Round 1 · Old wording the member answered/)
    assert.match(preview, /Round 2 · Old wording the member answered/)
    await id('button-confirm-send-answers').click()
    await until(async () => sent.length === 1, 'one upload sent')
    await until(async () => Boolean((await state()).sponsorLink?.id), 'link saved')
    const link = (await state()).sponsorLink
    assert.deepEqual([...link.sharedAnswerKeys].sort(), ['1:q1', '1:q1:r2', '1:q2', '1:q3:r2'])
    const opened = await unseal(base64UrlToBytes(link.key), link.id, new Uint8Array(sent[0].bytes))
    assert.ok(opened.ok)
    const snap = opened.snapshot
    const roundTwo = snap.answers.find((answer) => answer.stepNumber === 1 && answer.questionId === 'q1' && answer.round === 2)
    assert.ok(roundTwo, 'the second round travels')
    assert.equal(roundTwo.answer, 'Round two answer')
    assert.equal(roundTwo.questionText, OLD_WORDING + ' again')
    const second = snap.answers.find((answer) => answer.questionId === 'q2')
    assert.equal('round' in second, false, 'a first-round answer keeps the old shape')
    assert.equal('questionText' in second, false, 'no wording is invented where none was stored')
    const firstRound = snap.answers.find((answer) => answer.stepNumber === 1 && answer.questionId === 'q1' && !answer.round)
    assert.equal(firstRound.answer, 'Round one answer', 'the earlier round travels when chosen')
    assert.equal(snap.answers.length, 4, 'each chosen answer travels once')
    assert.deepEqual(snap.answers.filter((a) => a.questionId === 'q3').map((a) => a.round), [2])
    await ctx.close()


    records.set(link.id, Buffer.from(sent[0].bytes))
    const sv = await sponsorOpen({ id: link.id, key: link.key })
    await sv.id('button-sponsor-step-1').click()
    await sv.page.getByText('Round two answer', { exact: true }).waitFor()
    const work = (await sv.page.locator('body').innerText()).replace(/\s+/g, ' ')
    assert.match(work, new RegExp(`Round 2|Earlier · Round 1`))
    assert.ok(work.includes('Round two answer') && work.includes('Round one answer'), 'both rounds are shown')
    assert.ok(work.includes(OLD_WORDING), 'the wording the member answered is shown')
    assert.ok(!work.includes(q1Prompt), 'the page does not swap in its own newer wording')
    assert.match(work, /Old wording the member answered (?:Earlier · Round 1 )?Round one answer/)
    assert.match(work, /Separate choice Round 2 Only this round/)
    await sv.id('button-sponsor-add-note-1:q1:r2').click()
    await sv.id('input-sponsor-note-1:q1:r2').fill('Sponsor note on the second pass')
    await new Promise((done) => setTimeout(done, 400))
    await sv.page.reload()
    await sv.id('text-sponsor-title').waitFor()
    await sv.id('button-sponsor-step-1').click()
    await sv.id('input-sponsor-note-1:q1:r2').waitFor()
    assert.equal(await sv.id('input-sponsor-note-1:q1:r2').inputValue(), 'Sponsor note on the second pass', 'the note on the second round is kept')
    await sv.id('tab-sponsor-notes').click()
    assert.ok((await sv.id('sponsor-notes').innerText()).includes(OLD_WORDING + ' again'))
    await sv.page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: (text) => { window.copied = text } } })
    })
    await sv.id('button-sponsor-copy-notes').click()
    assert.match(await sv.page.evaluate(() => window.copied), /Old wording the member answered again \(Round 2\)/)
    const remaining = { ...snap, answers: [firstRound], publishedAtISO: new Date().toISOString() }
    records.set(link.id, Buffer.from(await seal(base64UrlToBytes(link.key), link.id, remaining)))
    await sv.page.reload()
    await sv.id('text-sponsor-title').waitFor()
    await sv.id('button-sponsor-step-1').click()
    await sv.page.getByText('Round one answer', { exact: true }).waitFor()
    await sv.page.getByText('Round two answer', { exact: true }).waitFor({ state: 'detached' })
    await sv.id('tab-sponsor-notes').click()
    const retained = await sv.id('sponsor-notes').innerText()
    assert.ok(retained.includes(OLD_WORDING + ' again'), 'private notes keep their question when the round is no longer shared')
    assert.ok(!retained.includes('Round two answer'))
    await sv.ctx.close()

    // An older link: answers with no round and no wording still open, using the sponsor page's own question copy.
    const oldId = 'oldlinkoldlinkoldlinkx'
    const oldKey = crypto.getRandomValues(new Uint8Array(32))
    const oldSnapshot = {
      v: 1,
      publishedAtISO: AT,
      lastActivityISO: AT,
      memberName: null,
      answers: [{ questionId: 'q1', stepNumber: 1, answer: 'Answer from an old link', updatedAtISO: AT }],
    }
    records.set(oldId, Buffer.from(await seal(oldKey, oldId, oldSnapshot)))
    const ov = await sponsorOpen({ id: oldId, key: bytesToBase64Url(oldKey) })
    await ov.id('button-sponsor-step-1').click()
    await ov.page.getByText('Answer from an old link', { exact: true }).waitFor()
    const oldWork = (await ov.page.locator('body').innerText()).replace(/\s+/g, ' ')
    assert.ok(oldWork.includes(q1Prompt), 'an old link falls back to the page’s own copy')
    await ov.ctx.close()
    assert.deepEqual(problems, [])
    console.log('PASS a link carries rounds and wording; the sponsor page shows both rounds, keeps a note per round, and an old link still opens')
  }

  assert.deepEqual(outside, [], 'no outside requests')
  console.log('rounds PASS')
} catch (error) {
  console.error(`FAIL at ${stage}: ${error.message}`)
  for (const item of problems) console.error(`  page error: ${item}`)
  process.exitCode = 1
} finally {
  await browser.close()
  await server.close()
}
