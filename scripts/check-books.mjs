// Step work as books: the shelf, opening, turning pages, the cover, starting again, removing, and what never shrinks.
// Invented data only. The preview is local; the sponsor transport is answered here and every other origin is blocked.
// RC_MOTION=no-preference runs every case with animations on.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { preview } from 'vite'
import { serveNaList } from './na-list.mjs'
import { openStep } from './open-step.mjs'
import { open as unseal } from '../src/lib/sponsor-link/crypto.ts'
import { answersFingerprint, base64UrlToBytes, bytesToBase64Url, deriveLinkId } from '../src/lib/sponsor-link/format.ts'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const axePath = require.resolve('axe-core/axe.min.js')
const out = process.env.RC_SCREENSHOTS
if (out) mkdirSync(out, { recursive: true })
const MOTION = process.env.RC_MOTION || 'reduce'
// The production security headers, so a picture or request they would block is blocked here too.
const headers = Object.fromEntries(
  JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).headers.flatMap((entry) => entry.headers.map((header) => [header.key.toLowerCase(), header.value])),
)
const server = await preview({ preview: { host: '127.0.0.1', port: 0, headers } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome' })
const problems = []
const outside = []

async function open({ width = 390, height = 844, colorScheme = 'dark', motion = MOTION, touch = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    colorScheme,
    reducedMotion: motion,
    hasTouch: touch,
    timezoneId: 'Australia/Melbourne',
    locale: 'en-AU',
    serviceWorkers: 'block',
  })
  ctx.setDefaultTimeout(8000)
  await ctx.addInitScript({ path: axePath })
  await ctx.addInitScript((theme) => localStorage.setItem('theme', theme), colorScheme)
  const sent = []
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
  page.on('console', (entry) => {
    if (entry.text().includes('RC-private-')) problems.push('member words in the console')
    if (entry.text().includes('Content Security Policy')) problems.push(entry.text().slice(0, 200))
    if (entry.type() === 'error' && /Warning|React|Maximum update/.test(entry.text())) problems.push(entry.text().slice(0, 200))
  })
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
  /** Changes the saved record from a static page, so the app is not running while it happens. */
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
  const media = () =>
    page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const request = indexedDB.open('recovery-companion-media')
          request.onupgradeneeded = () => request.result.createObjectStore('media')
          request.onerror = reject
          request.onsuccess = () => {
            const store = request.result.transaction('media').objectStore('media')
            const keys = store.getAllKeys()
            const values = store.getAll()
            values.onsuccess = async () => {
              const items = []
              for (const [at, value] of values.result.entries()) {
                const bytes = new Uint8Array(value.bytes)
                let width = 0
                let height = 0
                const bitmap = await createImageBitmap(new Blob([bytes], { type: value.type }))
                width = bitmap.width
                height = bitmap.height
                items.push({ id: keys.result[at], type: value.type, width, height, text: new TextDecoder('latin1').decode(bytes) })
              }
              request.result.close()
              resolve(items)
            }
          }
        }),
    )
  const until = async (check, what) => {
    for (let tries = 0; tries < 80; tries++) {
      if (await check()) return
      await new Promise((done) => setTimeout(done, 60))
    }
    assert.fail(what)
  }
  const still = () =>
    page.evaluate(async () => {
      const moving = () => document.getAnimations().filter((move) => move.playState === 'running' && Number.isFinite(move.effect?.getComputedTiming().endTime))
      for (let rounds = 0; rounds < 20 && moving().length > 0; rounds++) await Promise.allSettled(moving().map((move) => move.finished))
    })
  const shot = async (name) => {
    if (!out) return
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: join(out, `${name}-${width}-${colorScheme}.png`) })
  }
  /** Axe, touch targets and sideways scroll, on what is showing now. */
  const look = async (name) => {
    await page.evaluate((light) => document.documentElement.classList.toggle('light', light), colorScheme === 'light')
    await still()
    const report = await page.evaluate(async () => {
      const audit = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
      const small = [...document.querySelectorAll(':is([data-testid=shelf], [data-testid=book-reader], [role=dialog]) :is(button, a, input, textarea, [role=slider])')]
        .filter((el) => el.getClientRects().length && !el.closest('.sr-only, [inert], [hidden]') && !el.classList.contains('sr-only'))
        .map((el) => [el.dataset.testid ?? el.ariaLabel ?? el.tagName, Math.round(el.getBoundingClientRect().height)])
        .filter(([, tall]) => tall < 44)
      return { overflow: document.documentElement.scrollWidth - innerWidth, small, axe: audit.violations.map(({ id, nodes }) => [id, nodes.map((node) => [node.html.slice(0, 160), node.any[0]?.message])]) }
    })
    assert.deepEqual(report, { overflow: 0, small: [], axe: [] }, `${name} ${width} ${colorScheme}`)
    await shot(name)
  }
  /** Text at twice the size still fits across. */
  const large = async (name) => {
    const over = await page.evaluate(async () => {
      document.documentElement.style.fontSize = '200%'
      await new Promise((done) => setTimeout(done, 250))
      const over = document.documentElement.scrollWidth - innerWidth
      // Named, so a failure says what stuck out.
      return over && [over, ...[...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > innerWidth + 1 && !el.closest('.rc-stage, [aria-hidden=true]')).slice(0, 5).map((el) => `${el.tagName}.${String(el.className).slice(0, 60)} ${Math.round(el.getBoundingClientRect().right)}`)]
    })
    await shot(`${name}-200pc`)
    await page.evaluate(() => (document.documentElement.style.fontSize = ''))
    assert.equal(over, 0, `${name} at 200% on ${width}`)
  }

  await page.goto(url)
  await id('input-name').fill('Demo')
  await id('input-clean-date').fill('2024-02-10')
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
  await id('nav-home').waitFor()
  await until(async () => (await state())?.onboardingComplete, 'setup saved')
  return { ctx, page, id, state, seed, media, until, still, shot, look, large, sent }
}

const goSteps = async ({ page, id }) => {
  await page.goto(`${url}steps`)
  await id('shelf').waitFor()
}
const lastPage = async ({ page, id }) => {
  await openStep(page, 12)
  await id('button-questions').click()
  await page.locator('[data-testid^=question-jump-]').last().click()
  await id('button-finish').waitFor()
}
const field = (page) => page.locator('textarea[data-testid^=answer-]')
const saved = (id) => id('write-status').filter({ hasText: 'Saved on this phone' }).waitFor()
const answer = (questionId, words, stepNumber = 1) => ({ questionId, stepNumber, answer: words, updatedAtISO: '2025-03-03T09:00:00.000Z' })
const book = (n, cover, answers = {}) => ({
  id: `book_${n}`,
  cover,
  startedAtISO: `2025-${String((n % 12) + 1).padStart(2, '0')}-03T09:00:00.000Z`,
  answers,
  lastStepQuestion: {},
  updatedAtISO: '2025-03-03T09:00:00.000Z',
})

async function swipe(cdp, from, to, { end = true, steps = 6 } = {}) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] })
  for (let at = 1; at <= steps; at++) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: from.x + ((to.x - from.x) * at) / steps, y: from.y + ((to.y - from.y) * at) / steps }],
    })
    await new Promise((done) => setTimeout(done, 30))
  }
  if (end) {
    await new Promise((done) => setTimeout(done, 120))
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
}

const CASES = {
  async 'one book on the shelf opens to contents, a title page and a question to a page, and saves as it is written'() {
    const member = await open()
    const { ctx, page, id, state, until, look } = member
    await goSteps(member)
    assert.equal(await id('book-up-to').innerText(), 'Your first book')
    await id('shelf').getByText('One question at a time.').waitFor()
    assert.equal(await id('shelf-continue').innerText(), 'Start step 1')
    assert.equal(await id('button-dress').innerText(), 'Change cover')
    assert.equal(await id('button-start-book').count(), 0)
    await look('shelf-one')
    await id('book-open').click()
    await id('book-contents').waitFor()
    assert.equal(await id('nav-home').isVisible(), false, 'the app bar stays out of the reader')
    await id('button-reader-talk').click()
    await page.locator('#support-dialog').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('#support-dialog').waitFor({ state: 'detached' })
    await id('book-contents').waitFor()
    await look('contents')
    await id('step-card-1').click()
    await id('step-title-page').waitFor()
    assert.equal(await field(page).count(), 0, 'nothing to type into on the title page')
    await look('title-page')
    await id('button-next').click()
    await id('question-q1').waitFor()
    assert.equal(await field(page).count(), 1, 'one question to a page')
    assert.equal(await id('nav-home').isVisible(), false)
    await id('button-reader-talk').waitFor({ state: 'visible' })
    await field(page).fill('Invented answer one')
    await saved(id)
    await look('question')
    await id('button-next').click()
    await id('question-q2').waitFor()
    assert.equal(await field(page).count(), 1)
    await field(page).fill('Invented answer two')
    await saved(id)
    await page.locator('body').click({ position: { x: 4, y: 300 } })
    await page.keyboard.press('ArrowLeft')
    await id('question-q1').waitFor()
    assert.equal(await field(page).inputValue(), 'Invented answer one')
    await page.keyboard.press('ArrowRight')
    await id('question-q2').waitFor()
    await field(page).press('ArrowLeft')
    assert.equal(await id('question-q2').count(), 1, 'arrows in the writing move the cursor, not the page')
    await id('button-previous').click()
    await id('button-previous').click()
    await id('step-title-page').waitFor()
    assert.equal(await id('button-previous').getAttribute('aria-disabled'), 'true')
    await id('button-questions').click()
    await id('question-jump-q5').click()
    await id('question-q5').waitFor()

    // A reload comes back to the open book at the last question written on; a fresh visit shows the shelf.
    await page.reload()
    await id('question-q2').waitFor()
    assert.equal(await field(page).inputValue(), 'Invented answer two')
    assert.equal(await id('nav-home').isVisible(), false, 'the app bar stays hidden after a reload')
    await id('button-reader-talk').waitFor({ state: 'visible' })
    await page.goBack()
    await id('shelf').waitFor()
    assert.equal(new URL(page.url()).pathname, '/steps', 'Back closes the book, and stays on Steps')
    assert.equal(await id('book-up-to').innerText(), 'Step 1, 2 answers')
    await until(async () => page.evaluate(() => document.activeElement?.getAttribute('data-testid') === 'book-open'), 'focus returns to the book')
    await id('shelf-continue').click()
    await id('button-back').click()
    await id('book-contents').waitFor()
    await until(async () => page.evaluate(() => document.activeElement?.getAttribute('data-testid') === 'step-card-1'), 'focus returns to the step row')
    await id('button-close-book').click()
    await id('shelf').waitFor()

    // Talk it through leaves, and Back returns to the same page.
    await id('shelf-continue').click()
    await id('button-talk-it-through').click()
    await page.waitForURL((now) => now.pathname === '/ai-sponsor')
    await page.goBack()
    await id('question-q2').waitFor()
    assert.equal(Object.keys((await state()).stepAnswers).length, 2)
    await ctx.close()
  },

  async 'a finger turns the page, can change its mind, and never fights the writing'() {
    for (const motion of ['no-preference', 'reduce']) {
      const member = await open({ touch: true, motion })
      const { ctx, page, id, shot, still } = member
      await goSteps(member)
      await openStep(page)
      await still()
      const cdp = await ctx.newCDPSession(page)
      const box = await id('book-leaves').boundingBox()
      const y = box.y + 60
      const right = { x: box.x + box.width - 30, y }
      const left = { x: box.x + 40, y }
      await swipe(cdp, right, left)
      await id('question-q2').waitFor()
      await still()
      await swipe(cdp, left, right)
      await id('question-q1').waitFor()
      await still()
      // Barely moved and let go: the page falls back.
      await swipe(cdp, right, { x: right.x - 45, y })
      await still()
      assert.equal(await id('question-q1').count(), 1, 'a small drag is cancelled')
      // Up and down is scrolling.
      await swipe(cdp, { x: box.x + 200, y: y + 200 }, { x: box.x + 190, y: y - 40 })
      await still()
      assert.equal(await id('question-q1').count(), 1)
      if (motion === 'no-preference') {
        await swipe(cdp, right, { x: box.x + box.width * 0.45, y }, { end: false })
        assert.match(await page.locator('.rc-page[data-side=current]').getAttribute('style'), /translateX\(-\d/, 'the page follows the finger')
        await shot('turning-forward')
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
        await still()
        await swipe(cdp, left, { x: box.x + box.width * 0.55, y }, { end: false })
        await shot('turning-back-from-title')
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
        await still()
        assert.equal(await id('question-q1').count(), 1)
        // Asked for twice before the first has landed: both happen.
        await id('button-next').dblclick()
        await id('question-q3').waitFor()
        await id('button-previous').click()
        await id('button-previous').click()
        await id('question-q1').waitFor()
      }
      // A swipe inside the answer being written stays with the writing.
      await field(page).click()
      await field(page).fill('Invented words to select')
      const writing = await field(page).boundingBox()
      await swipe(cdp, { x: writing.x + writing.width - 10, y: writing.y + 12 }, { x: writing.x + 10, y: writing.y + 12 })
      await still()
      assert.equal(await id('question-q1').count(), 1, 'typing is never turned away from')
      // Next keeps the keyboard up, on the new page.
      await id('button-next').click()
      await id('question-q2').waitFor()
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? document.activeElement?.tagName), 'answer-q2', motion)
      await page.keyboard.type('Typed straight on')
      assert.equal(await field(page).inputValue(), 'Typed straight on')
      await ctx.close()
    }
  },

  async 'five paper-turn frames in each theme, with the turn measured at four times CPU slowdown'() {
    for (const colorScheme of ['dark', 'light']) {
      const member = await open({ colorScheme, motion: 'no-preference' })
      const { ctx, page, id, seed, shot, state } = member
      await seed({ settings: { ...(await state()).settings, theme: colorScheme } })
      await goSteps(member)
      await openStep(page)
      await page.clock.install()
      await page.clock.pauseAt(new Date(Date.now() + 60_000))
      await id('button-next').click()
      for (const time of [30, 75, 130, 190, 250]) {
        await page.evaluate((ms) => {
          for (const move of document.getAnimations()) {
            if (move.effect?.getComputedTiming().duration !== 300) continue
            move.pause()
            move.currentTime = ms
          }
        }, time)
        await shot(`turn-frame-${time}`)
      }
      await page.evaluate(() => document.getAnimations().forEach((move) => move.play()))
      await page.clock.runFor(400)
      await page.clock.resume()
      await id('question-q2').waitFor()

      if (colorScheme === 'dark') {
        const cdp = await ctx.newCDPSession(page)
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
        const sampling = page.evaluate(() => new Promise((resolve) => {
          const frames = []
          const started = performance.now()
          const frame = (now) => {
            frames.push(now)
            if (now - started < 650) return requestAnimationFrame(frame)
            const span = frames.at(-1) - frames[0]
            resolve({ count: frames.length, fps: span > 0 ? ((frames.length - 1) * 1000) / span : 0 })
          }
          requestAnimationFrame(frame)
        }))
        await id('button-previous').click()
        const measured = await sampling
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
        assert.ok(measured.count > 10, 'the slowed browser produced frames to measure')
        console.log(`INFO paper turn at 4x CPU: ${measured.fps.toFixed(1)} fps (${measured.count} frames)`)
        await id('question-q1').waitFor()
      }
      await ctx.close()
    }
  },

  async 'the book lifts and its cover swings, can be turned back, and a tap or reduced motion skips it'() {
    const member = await open({ motion: 'no-preference' })
    const { ctx, page, id, shot, seed, until } = member
    await seed({
      stepAnswers: { '1:q1': answer('q1', 'Invented') },
      stepBooks: { 'book-1': { id: 'book-1', cover: { title: 'The long way home', line: 'One day, then the next', colour: 'oxblood', pattern: 'hills' }, startedAtISO: '', answers: {}, lastStepQuestion: {}, updatedAtISO: '2025-03-03T09:00:00.000Z' } },
    })
    await page.clock.install()
    await goSteps(member)
    await page.clock.pauseAt(new Date(Date.now() + 60_000))
    await id('book-open').click()
    await id('book-opener').waitFor()
    const at = (time) =>
      page.evaluate((ms) => {
        for (const move of document.getAnimations()) {
          if (move.effect?.getComputedTiming().duration !== 820) continue
          move.pause()
          move.currentTime = ms
        }
      }, time)
    for (const time of [60, 240]) {
      await at(time)
      await shot(`opening-${time}`)
    }
    await page.clock.runFor(400)
    await id('book-contents').waitFor({ state: 'attached' })
    for (const time of [380, 500, 620, 760]) {
      await at(time)
      await shot(`opening-${time}`)
    }
    // Back part way through runs it in reverse from where it is.
    await at(400)
    await page.goBack()
    await until(async () => (await id('book-opener').getAttribute('data-closing')) === 'true', 'closing from part way')
    await page.clock.runFor(900)
    await page.clock.resume()
    await id('book-opener').waitFor({ state: 'detached' })
    await id('book-open').waitFor()
    assert.equal(await id('book-reader').count(), 0)

    await id('book-open').click()
    // Frozen part way, so it can never finish by itself: only the tap can be what ends it.
    await page.evaluate(() => document.getAnimations().forEach((move) => move.pause()))
    await id('book-opener').click()
    await id('book-opener').waitFor({ state: 'detached' })
    await id('book-contents').waitFor()
    await id('step-card-1').click()
    await id('question-q2').waitFor()
    await id('button-back').click()
    await id('button-close-book').click()
    await id('book-opener').waitFor()
    await id('book-opener').waitFor({ state: 'detached' })
    await id('book-open').waitFor()
    await ctx.close()

    const calm = await open({ motion: 'reduce' })
    await goSteps(calm)
    await calm.id('book-open').click()
    await calm.id('book-contents').waitFor()
    assert.equal(await calm.id('book-opener').count(), 0, 'no flying book with less motion')
    await calm.ctx.close()

    const daylight = await open({ colorScheme: 'light', motion: 'no-preference' })
    await daylight.seed({
      settings: { ...(await daylight.state()).settings, theme: 'light' },
      stepBooks: { 'book-1': { id: 'book-1', cover: { title: 'The long way home', line: 'One day, then the next', colour: 'oxblood', pattern: 'hills' }, startedAtISO: '', answers: {}, lastStepQuestion: {}, updatedAtISO: '2025-03-03T09:00:00.000Z' } },
    })
    await daylight.page.clock.install()
    await goSteps(daylight)
    await daylight.page.clock.pauseAt(new Date(Date.now() + 60_000))
    await daylight.id('book-open').click()
    await daylight.id('book-opener').waitFor()
    for (const time of [60, 240, 380, 500, 620, 760]) {
      await daylight.page.evaluate((ms) => {
        for (const move of document.getAnimations()) {
          if (move.effect?.getComputedTiming().duration !== 820) continue
          move.pause()
          move.currentTime = ms
        }
      }, time)
      await daylight.shot(`opening-${time}`)
      if (time === 240) await daylight.page.clock.runFor(400)
    }
    await daylight.page.evaluate(() => document.getAnimations().forEach((move) => move.play()))
    await daylight.page.clock.runFor(900)
    await daylight.page.clock.resume()
    await daylight.id('book-opener').waitFor({ state: 'detached' })
    await daylight.ctx.close()
  },

  async 'backing out before the opening swap keeps the scrolled shelf in place'() {
    const member = await open({ motion: 'no-preference', height: 640 })
    const { ctx, page, id, seed, until } = member
    await seed({
      stepBooks: Object.fromEntries(Array.from({ length: 11 }, (_, at) => {
        const number = at + 2
        return [`book_${number}`, book(number, { title: `Earlier ${number}`, colour: 'graphite' })]
      })),
    })
    await goSteps(member)
    const last = page.locator('[data-testid=earlier-books] .rc-pick').last()
    await last.scrollIntoViewIfNeeded()
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await last.evaluate((element) => element.addEventListener('click', () => { window.__earlyScroll = window.scrollY }, { once: true }))
    await last.click()
    await id('book-opener').waitFor()
    await page.goBack()
    await id('book-opener').waitFor({ state: 'detached' })
    await id('shelf').waitFor()
    const expected = await page.evaluate(() => window.__earlyScroll)
    await until(async () => Math.abs((await page.evaluate(() => window.scrollY)) - expected) < 80, 'an interrupted opening returns the shelf scroll')
    await ctx.close()
  },

  async 'the cover takes words, cloth, a stamp, a photo and a drawing, and leaves no stray pictures'() {
    const member = await open()
    const { ctx, page, id, state, media, until, look, shot } = member
    await goSteps(member)
    const png = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 2400
      canvas.height = 1600
      const paint = canvas.getContext('2d')
      paint.fillStyle = '#4d7a8c'
      paint.fillRect(0, 0, 2400, 1600)
      paint.fillStyle = '#e8c36a'
      paint.beginPath()
      paint.arc(1500, 600, 300, 0, 7)
      paint.fill()
      return canvas.toDataURL('image/jpeg').split(',')[1]
    })
    const plain = Buffer.from(png, 'base64')
    // A camera note, spliced in where a phone would put where the picture was taken.
    const note = Buffer.from('Exif\0\0RC-GPS-MARKER', 'latin1')
    const photo = Buffer.concat([plain.subarray(0, 2), Buffer.from([0xff, 0xe1, 0, note.length + 2]), note, plain.subarray(2)])
    // A 26 MB fixture can take longer than the 8 s action timeout to cross a busy CI runner.
    const choose = (name, buffer) => id('input-cover-photo').setInputFiles({ name, mimeType: 'image/jpeg', buffer }, { timeout: 30_000 })

    await id('button-dress').click()
    await id('input-cover-title').fill('A title that runs on and on to sixty characters, give or take')
    await id('input-cover-line').fill('For the mornings')
    // The radios themselves are visually hidden; their labels are what a finger lands on.
    await id('tab-cover-colour').click()
    await id('cover-colour-sand').locator('xpath=..').click()
    assert.equal(await id('cover-colour-sand').isChecked(), true)
    await id('tab-cover-stamp').click()
    await id('cover-pattern-leaves').locator('xpath=..').click()
    await id('tab-cover-picture').click()

    await choose('broken.jpg', Buffer.from('not a picture'))
    await page.getByRole('alert').filter({ hasText: "didn't open" }).waitFor()
    await choose('huge.jpg', Buffer.alloc(26 * 1024 * 1024))
    await page.getByRole('alert').filter({ hasText: '25 MB' }).waitFor()
    await choose('holiday.jpg', photo)
    await id('cover-preview').locator('img.rc-photo').waitFor()
    await look('cover-editor')
    assert.equal((await media()).length, 0, 'nothing is kept until they keep the cover')
    await id('button-cancel-cover').click()
    await id('button-save-cover').waitFor({ state: 'detached' })
    assert.equal((await media()).length, 0, 'cancelling leaves nothing behind')

    await id('button-dress').click()
    await id('input-cover-title').fill('Sea wall')
    await id('tab-cover-colour').click()
    await id('cover-colour-sea').locator('xpath=..').click()
    await id('tab-cover-picture').click()
    await choose('holiday.jpg', photo)
    await id('cover-preview').locator('img.rc-photo').waitFor()
    await id('button-save-cover').click()
    await id('button-save-cover').waitFor({ state: 'detached' })
    const [first] = await media()
    assert.equal(first.type, 'image/jpeg')
    assert.equal(Math.max(first.width, first.height), 1000, 'no larger than 1000px')
    assert.equal(first.text.includes('RC-GPS-MARKER'), false, 'where it was taken is gone')
    assert.equal((await state()).stepBooks['book-1'].cover.pictureId, first.id)
    await page.reload()
    await id('book-open').locator('img.rc-photo').waitFor()
    await look('shelf-photo')

    // A drawing made with a finger replaces the photo, and the photo goes once the cover is saved.
    await id('button-dress').click()
    await id('tab-cover-picture').click()
    await id('button-draw').click()
    await id('drawing-canvas').scrollIntoViewIfNeeded()
    await shot('drawing-empty')
    const pad = await id('drawing-canvas').boundingBox()
    const line = async (fromY) => {
      await page.mouse.move(pad.x + 30, pad.y + fromY)
      await page.mouse.down()
      for (let step = 1; step <= 10; step++) await page.mouse.move(pad.x + 30 + step * 14, pad.y + fromY + Math.sin(step) * 18)
      await page.mouse.up()
    }
    await line(pad.height * 0.6)
    await line(pad.height * 0.75)
    await shot('drawing-two-lines')
    await id('button-undo').click()
    await look('drawing')
    await id('button-clear-drawing').click()
    await id('button-undo').click()
    await id('button-done-drawing').click()
    await id('cover-preview').locator('img.rc-drawing').waitFor()
    await id('button-save-cover').click()
    await id('button-save-cover').waitFor({ state: 'detached' })
    await until(async () => (await media()).length === 1, 'the replaced photo is deleted')
    const [drawn] = await media()
    assert.match(drawn.type, /^image\/(webp|png)$/)
    assert.notEqual(drawn.id, first.id)
    await look('shelf-drawing')

    // A picture that has gone missing leaves a plain cover, not a broken one.
    await page.evaluate(() => new Promise((resolve) => {
      const request = indexedDB.open('recovery-companion-media')
      request.onsuccess = () => {
        const clear = request.result.transaction('media', 'readwrite').objectStore('media').clear()
        clear.onsuccess = () => { request.result.close(); resolve() }
      }
    }))
    await page.reload()
    await id('book-open').waitFor()
    assert.equal(await id('book-open').locator('img').count(), 0)
    await ctx.close()
  },

  async 'a first book needs words or a sponsor mark before offering another book'() {
    const member = await open({ width: 320, height: 568, touch: true })
    const { ctx, page, id, seed } = member
    await seed({ stepAnswers: { '1:q1': answer('q1', '   ') } })
    await goSteps(member)
    assert.equal(await id('button-start-book').count(), 0)
    const cover = await id('button-dress').boundingBox()
    const bar = await page.locator('nav').first().boundingBox()
    assert.ok(cover && bar && cover.y + cover.height <= bar.y, 'Change cover clears the bar on a small phone')
    await lastPage(member)
    await id('button-export').waitFor()
    assert.equal(await id('button-start-again').count(), 0)
    await field(page).fill('My first words')
    await saved(id)
    await id('button-start-again').waitFor()
    await seed({
      stepAnswers: {},
      stepBooks: { 'book-1': { ...book(1, { title: 'My steps', colour: 'ink' }), id: 'book-1', signoffs: { 1: { name: 'Sam', dateISO: '2026-12-14' } } } },
    })
    await goSteps(member)
    assert.equal(await id('book-up-to').innerText(), '1 through with a sponsor')
    await id('button-start-book').waitFor()
    await ctx.close()
  },

  async 'a new book shelves the old one as it was; each keeps its own answers; only an older one can be removed'() {
    const member = await open()
    const { ctx, page, id, state, media, until, look } = member
    await goSteps(member)
    await openStep(page)
    await field(page).fill('Invented first time round')
    await saved(id)
    await page.goto(`${url}steps?fresh`)
    await goSteps(member)
    await id('button-start-book').click()
    await look('new-book-ask')
    assert.equal(await id('new-book-sponsor').count(), 0)
    await id('button-save-cover').click()
    await id('input-cover-title').fill('Second time')
    await look('new-book-dress')
    // Two taps, one book.
    await id('button-save-cover').dblclick()
    await id('book-contents').getByRole('heading', { name: 'Second time' }).waitFor()
    const now = await state()
    assert.equal(Object.keys(now.stepBooks).length, 2)
    assert.deepEqual(now.stepAnswers, {})
    assert.equal(now.stepBooks['book-1'].answers['1:q1'].answer, 'Invented first time round')
    await page.goBack()
    await id('shelf').waitFor()
    assert.equal(await id('book-up-to').innerText(), 'Nothing written yet')
    await id('earlier-books').getByText('Step 1, 1 answer').waitFor()
    await id('button-start-book').waitFor()
    await look('shelf-two')

    // Writing in the older book stays in the older book.
    await id('book-opener').waitFor({ state: 'detached' })
    await id('book-book-1').click()
    await openStep(page)
    assert.equal(await field(page).count(), 1)
    await field(page).fill('Added to the first book later')
    await saved(id)
    const after = await state()
    assert.deepEqual(after.stepAnswers, {}, 'the open book is untouched')
    assert.ok(Object.values(after.stepBooks['book-1'].answers).some((item) => item.answer === 'Added to the first book later'))
    await page.goBack()
    await id('shelf').waitFor()
    await id('book-book-1').click()
    await lastPage(member)
    assert.equal(await id('button-start-again').count(), 0, 'never from an older book')
    await page.goBack()
    await id('shelf').waitFor()

    assert.equal(await id('button-dress').count(), 1)
    await id('button-dress').click()
    assert.equal(await id('button-remove-book').count(), 0, 'the book being written stays')
    await id('button-cancel-cover').click()
    await id('button-save-cover').waitFor({ state: 'detached' })
    await id('book-book-1').click()
    await id('book-contents').waitFor()
    await id('button-dress-inside').click()
    await id('tab-cover-picture').click()
    await id('input-cover-photo').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') })
    await id('cover-preview').locator('img.rc-photo').waitFor()
    await id('button-save-cover').click()
    await id('button-save-cover').waitFor({ state: 'detached' })
    assert.equal((await media()).length, 1)
    await id('button-dress-inside').click()
    await id('button-remove-book').click()
    await id('sheet-remove-book').getByText(/all 2 answers|its 1 answer/).waitFor()
    await look('remove-book')
    await id('button-keep-book').click()
    await id('sheet-remove-book').waitFor({ state: 'detached' })
    assert.equal(Object.keys((await state()).stepBooks).length, 2)
    await id('button-dress-inside').click()
    await id('button-remove-book').click()
    await id('button-confirm-remove-book').click()
    await until(async () => Object.keys((await state()).stepBooks).length === 1, 'the book is removed')
    await until(async () => (await media()).length === 0, 'and its picture')
    await id('shelf').waitFor()
    assert.equal(await id('earlier-books').count(), 0)
    // Deleting from inside must not leave a stale reader blocking the next book.
    await id('book-open').click()
    await id('book-contents').waitFor()
    await id('button-close-book').click()
    await id('shelf').waitFor()

    // Offered again, gently, at the end of Step 12, and not in an older book.
    await lastPage(member)
    await look('last-page')
    await id('button-start-again').click()
    await id('button-plain-cover').click()
    await id('book-contents').waitFor()
    assert.equal(Object.keys((await state()).stepBooks).length, 2)
    await ctx.close()
  },

  async 'an older sponsor link is not emptied by a new book, and sends once there are words in it'() {
    const member = await open()
    const { ctx, page, id, state, seed, sent, until } = member
    await page.clock.install()
    const token = crypto.getRandomValues(new Uint8Array(32))
    const key = crypto.getRandomValues(new Uint8Array(32))
    const linkId = await deriveLinkId(token)
    const first = answer('q1', 'Invented words the sponsor can read')
    await seed({
      stepAnswers: { '1:q1': first },
      sponsorLink: {
        id: linkId,
        key: bytesToBase64Url(key),
        writeToken: bytesToBase64Url(token),
        createdAtISO: '2025-01-01T00:00:00.000Z',
        publishedAtISO: '2025-03-04T00:00:00.000Z',
        publishedFingerprint: answersFingerprint([first]),
      },
    })
    await goSteps(member)
    await id('shelf').getByText('Shared with your sponsor').waitFor()
    await id('button-start-book').click()
    await id('new-book-sponsor').getByText(/sponsor will see it instead/).waitFor()
    await id('button-plain-cover').click()
    await id('book-contents').waitFor()
    await page.clock.fastForward(600_000)
    await page.evaluate(() => {
      window.dispatchEvent(new Event('online'))
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await page.clock.fastForward(600_000)
    assert.equal(sent.length, 0, 'nothing is sent from an empty new book')
    await page.goto(`${url}sponsor-connection`)
    await id('text-sponsor-status').filter({ hasText: 'still sees what was last sent' }).waitFor()
    assert.equal(await id('button-send-now').count(), 0)
    assert.equal(sent.length, 0)

    await goSteps(member)
    await openStep(page)
    await field(page).fill('Invented first words in the new book')
    await saved(id)
    await page.clock.fastForward(600_000)
    await until(async () => sent.length > 0, 'the new book is sent once written in')
    const opened = await unseal(base64UrlToBytes(bytesToBase64Url(key)), linkId, new Uint8Array(sent.at(-1).bytes))
    assert.ok(opened.ok)
    assert.deepEqual(opened.snapshot.answers.map((item) => item.answer), ['Invented first words in the new book'])
    // Taking the words out again afterwards is an edit like any other, and is sent.
    await until(async () => (await state()).sponsorLink.publishedAtISO > '2025-03-05', 'sent time saved')
    const before = sent.length
    await field(page).fill('')
    await saved(id)
    await page.clock.fastForward(600_000)
    await until(async () => sent.length > before, 'an erased answer reaches the sponsor')
    await ctx.close()
  },

  async 'twelve books fit, read in both themes and at twice the text size'() {
    for (const [width, height, colorScheme] of [[320, 640, 'dark'], [360, 640, 'dark'], [390, 844, 'light']]) {
      const member = await open({ width, height, colorScheme, touch: width === 360 })
      const { ctx, page, id, seed, look, large, state, until, shot } = member
      const colours = ['graphite', 'ink', 'sea', 'forest', 'moss', 'ochre', 'rust', 'sand', 'linen', 'oxblood', 'plum', '#d9d4ff']
      const stamps = ['none', 'rules', 'dots', 'waves', 'hills', 'stars', 'leaves', 'scallops', 'weave', 'sunrise', 'path', 'stars']
      const shelved = Object.fromEntries(colours.slice(1).map((colour, at) => [
        `book_${at + 2}`,
        book(at + 2, { title: at === 3 ? 'Averyveryveryveryveryverylongunbrokentitleword' : `Book ${at + 2}`, colour, pattern: stamps[at + 1] }, { '1:q1': answer('q1', 'Invented') }),
      ]))
      await seed({
        stepAnswers: { '1:q1': answer('q1', 'Invented'), '4:q1': answer('q1', 'Invented', 4) },
        openBookId: 'book_13',
        stepBooks: { ...shelved, book_13: { ...book(13, { title: 'This time', line: 'Slowly', colour: 'chestnut', pattern: 'sunrise' }), startedAtISO: '2026-05-01T00:00:00.000Z' } },
        ...(colorScheme === 'light' ? { settings: { ...(await state()).settings, theme: 'light' } } : {}),
      })
      await goSteps(member)
      assert.equal(await page.locator('.rc-pick').count(), 12)
      await look('shelf-twelve')
      await large('shelf')
      await page.locator('[data-testid=earlier-books] li').last().scrollIntoViewIfNeeded()
      await look('shelf-bottom')
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      const lastBook = page.locator('[data-testid=earlier-books] .rc-pick').last()
      await lastBook.evaluate((element) => element.addEventListener('click', () => { window.__shelfScroll = window.scrollY }, { once: true }))
      await lastBook.click()
      const where = await page.evaluate(() => window.__shelfScroll)
      assert.equal(typeof where, 'number', 'the tap recorded its actual shelf position')
      await id('book-contents').waitFor()
      await look('contents-old')
      await large('contents')
      await id('step-card-1').click()
      await id('button-next').waitFor()
      await look('question-old')
      await large('question')
      // q1 is already written in this book, so the step opened on the one after it.
      await id('question-q1').or(id('question-q2')).waitFor()
      if (await id('question-q2').count()) {
        await id('button-previous').click()
        await id('question-q1').waitFor()
      }
      await id('button-previous').click()
      await id('step-title-page').waitFor()
      await look('title')
      await large('title')
      await page.reload()
      await id('question-q2').waitFor()
      await page.goBack()
      await id('shelf').waitFor()
      await until(async () => Math.abs((await page.evaluate(() => window.scrollY)) - where) < 80, `the shelf returns to ${where}`)
      await id('button-dress').click()
      await look('cover-sheet')
      await large('cover-sheet')
      if (width === 360) {
        await id('tab-cover-colour').click()
        await look('cover-colour')
        await id('tab-cover-stamp').click()
        await id('cover-pattern-dots').locator('xpath=..').click()
        await shot('cover-dots')
        await id('cover-pattern-leaves').locator('xpath=..').click()
        await shot('cover-leaves')
        await id('tab-cover-words').click()
        await id('input-cover-title').focus()
        await page.setViewportSize({ width: 360, height: 420 })
        await shot('cover-keyboard')
        const action = await id('button-save-cover').boundingBox()
        assert.ok(action && action.y >= 0 && action.y + action.height <= 420, 'the save action stays in a shortened touch viewport')
        await id('cover-preview').waitFor({ state: 'visible' })
      }
      await ctx.close()
    }
  },

  async 'the shelf leaves no trace on a discreet Home'() {
    const member = await open()
    const { ctx, page, id, seed, state } = member
    await seed({
      stepBooks: { 'book-1': { ...book(1, { title: 'RC-title-on-cover', colour: 'ink' }), id: 'book-1' } },
      settings: { ...(await state()).settings, discreetMode: true },
    })
    await page.goto(url)
    await id('nav-home').waitFor()
    assert.doesNotMatch(await page.locator('body').innerText(), /RC-title-on-cover|step book/i)
    await ctx.close()
  },
}

let failures = 0
for (const [name, run] of Object.entries(CASES)) {
  try {
    await run()
    console.log(`PASS ${name}`)
  } catch (error) {
    failures++
    console.log(`FAIL ${name}: ${String(error.stack).slice(0, 1200)}`)
  }
}
assert.deepEqual(problems, [])
assert.deepEqual(outside, [], 'nothing left the phone')
assert.equal(failures, 0, `${failures} failed`)
await browser.close()
process.exit(0)
