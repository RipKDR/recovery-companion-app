// Motion: it explains where something came from, confirms a touch or shortens a wait, and it never gets in the way.
// Invented data only. The meeting list is answered here and every other origin is blocked.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { preview } from 'vite'
import { NA_LIST, NA_MEETINGS, serveNaList } from './na-list.mjs'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const axePath = require.resolve('axe-core/axe.min.js')
const out = process.env.RC_SCREENSHOTS
if (out) mkdirSync(out, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome' })
const problems = []
const outside = []
const wide = []
// Wednesday 23 December 2026, 8:45 AM in Melbourne.
const MORNING = '2026-12-23T08:45:00+11:00'
const PAGES = ['', 'journal', 'meetings', 'garden', 'more', 'steps', 'worksheets', 'room', 'resources', 'achievements', 'today-reflection', 'contacts', 'settings']

/** Layout shift that no tap asked for, added up from the first paint. */
const SHIFTS = () => {
  window.__cls = 0
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.__cls += entry.value
  }).observe({ type: 'layout-shift', buffered: true })
}

async function open({ width = 390, height = 844, colorScheme = 'dark', reducedMotion = 'no-preference', slowList = 0 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, reducedMotion, timezoneId: 'Australia/Melbourne', locale: 'en-AU', serviceWorkers: 'block' })
  ctx.setDefaultTimeout(8000)
  await ctx.addInitScript({ path: axePath })
  await ctx.addInitScript(SHIFTS)
  await ctx.route('**/*', (route) => {
    const target = route.request().url()
    if (target.startsWith(url) && !target.startsWith(`${url}api/`)) return route.continue()
    outside.push(target)
    return route.abort()
  })
  await serveNaList(ctx, NA_MEETINGS, { is: 'ok' })
  if (slowList) await ctx.route((target) => target.href.startsWith(NA_LIST), async (route) => {
    await new Promise((done) => setTimeout(done, slowList))
    await route.fallback()
  })
  const page = await ctx.newPage()
  page.on('pageerror', (error) => problems.push(error.message))
  // The date is fixed but the clock runs, so animations play as they would.
  await page.clock.setSystemTime(new Date(MORNING))
  const id = (key) => page.getByTestId(key)
  await page.goto(url)
  await id('input-name').fill('Demo')
  await id('input-clean-date').fill('2026-02-10')
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
  await id('nav-home').waitFor()
  const shot = async (name) => {
    if (out) await page.screenshot({ path: join(out, `${name}-${width}-${colorScheme}.png`) })
  }
  /** Once every one-shot animation has finished. */
  const settle = () => page.evaluate(async () => {
    const moving = () => document.getAnimations().filter((move) => move.playState === 'running' && Number.isFinite(move.effect?.getComputedTiming().endTime))
    for (let rounds = 0; rounds < 20 && moving().length > 0; rounds++) await Promise.allSettled(moving().map((move) => move.finished))
  })
  return { ctx, page, id, shot, settle }
}

/** What is moving or fading right now, named by what it is and where. Skeleton pulses and hover colours are not. */
const running = (page) => page.evaluate(() => document.getAnimations()
  .filter((move) => move.playState === 'running' && Number(move.effect?.getComputedTiming().duration) > 1)
  .map((move) => {
    const target = move.effect?.target
    return `${move.animationName ?? move.transitionProperty ?? 'script'} ${target?.dataset?.testid ?? target?.dataset?.flip ?? target?.className?.toString().slice(0, 40)}`
  })
  .filter((name) => !/^(pulse|shimmer|color|background-color|border[a-z-]*-color) /.test(name)))

/** Sampled on the next few frames, so a short animation is not missed between two calls. */
const moved = (page, pattern) => page.waitForFunction((source) => document.getAnimations().some((move) => {
  const target = move.effect?.target
  const name = `${move.animationName ?? move.transitionProperty ?? 'script'} ${target?.dataset?.testid ?? target?.dataset?.flip ?? target?.getAttribute?.('class')}`
  return new RegExp(source).test(name)
}), pattern.source, { timeout: 2000, polling: 'raf' })

/** Invented journal entries, written straight into the phone's store, then the app reopened on them. */
async function seed(page, count = 8) {
  await page.waitForTimeout(300)
  // Written from a page with no app on it, so a late save cannot put the old store back over the invented one.
  await page.goto(`${url}privacy.html`)
  await page.evaluate((many) => new Promise((done, fail) => {
    const request = indexedDB.open('keyval-store')
    request.onerror = () => fail(request.error)
    request.onsuccess = () => {
      const store = request.result.transaction('keyval', 'readwrite').objectStore('keyval')
      const get = store.get('recovery-companion-storage')
      get.onsuccess = () => {
        const text = typeof get.result === 'string'
        const saved = text ? JSON.parse(get.result) : get.result
        saved.state.journalEntries = Object.fromEntries(Array.from({ length: many }, (_, i) => {
          const date = new Date(Date.UTC(2026, 11, 22 - i, 1)).toISOString()
          return [`e${i}`, { id: `e${i}`, date, updatedAtISO: date, content: `Invented entry ${i}. A few plain words about a quiet day.`, mood: 3 + (i % 6), tags: ['sample'] }]
        }))
        const put = store.put(text ? JSON.stringify(saved) : saved, 'recovery-companion-storage')
        put.onsuccess = () => { request.result.close(); done() }
      }
    }
  }), count)
  await page.goto(url)
}

const state = (page) => page.evaluate(() => new Promise((done, fail) => {
  const request = indexedDB.open('keyval-store')
  request.onerror = () => fail(request.error)
  request.onsuccess = () => {
    const get = request.result.transaction('keyval').objectStore('keyval').get('recovery-companion-storage')
    get.onsuccess = () => { request.result.close(); done(typeof get.result === 'string' ? JSON.parse(get.result).state : get.result?.state) }
  }
}))

async function until(check, what) {
  for (let tries = 0; tries < 80; tries++) {
    if (await check()) return
    await new Promise((done) => setTimeout(done, 60))
  }
  assert.fail(what)
}

/** Every control on screen can be seen and would take a tap where it is drawn, right now. */
const blocked = (page) => page.evaluate(() => [...document.querySelectorAll('main :is(a,button), nav :is(a,button), [data-testid=garden-scene] ~ div button, [data-flip] :is(a,button)')].flatMap((el) => {
  if (el.closest('.sr-only, [inert]') || el.classList.contains('sr-only')) return []
  const box = el.getBoundingClientRect()
  const x = box.left + box.width / 2, y = box.top + box.height / 2
  if (!box.width || x < 0 || x > innerWidth || y < 0 || y > innerHeight - 100) return []
  let seen = 1
  for (let node = el; node; node = node.parentElement) seen *= Number(getComputedStyle(node).opacity)
  const hit = document.elementFromPoint(x, y)
  return seen < 0.3 || !(el.contains(hit) || hit?.contains(el)) ? [`${el.dataset.testid ?? el.textContent.slice(0, 30)} opacity ${seen.toFixed(2)}`] : []
}))

async function swipe(page, locator, distance, { release = true } = {}) {
  await locator.scrollIntoViewIfNeeded()
  const box = await locator.boundingBox()
  const x = box.x + box.width - 30, y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  // Slowly, so it is a drag and not a flick.
  for (let step = 1; step <= 12; step++) {
    await page.mouse.move(x + (distance * step) / 12, y)
    await page.waitForTimeout(30)
  }
  if (release) {
    await page.waitForTimeout(150)
    await page.mouse.up()
  }
}

/** How far the row has been carried sideways. */
const carried = (locator) => locator.evaluate((el) => {
  for (let node = el; node; node = node.parentElement) {
    const { transform } = getComputedStyle(node)
    if (transform !== 'none') return new DOMMatrix(transform).m41
  }
  return 0
})

const CASES = {
  async 'the bar’s mark glides, the icon answers at once, and arriving differs from going deeper and back'() {
    const { ctx, page, id, shot, settle } = await open()
    const marks = async (tab) => {
      await settle()
      const [mark, link] = await Promise.all([id('nav-mark').boundingBox(), id(tab).boundingBox()])
      assert.ok(Math.abs(mark.x - link.x) < 1.5 && Math.abs(mark.width - link.width) < 1.5, `the mark sits on ${tab}: ${JSON.stringify([mark, link])}`)
    }
    await marks('nav-home')
    await id('nav-meetings').click()
    await moved(page, /^transform nav-mark/)
    await shot('nav-mid-glide')
    assert.equal(await page.locator('[data-arrival]').getAttribute('data-arrival'), 'cut', 'a tab is a plain cut')
    assert.equal((await running(page)).filter((name) => name.startsWith('page-')).length, 0)
    await marks('nav-meetings')
    await id('nav-more').click()
    await marks('nav-more')

    const icon = id('nav-home').locator('.nav-icon')
    const box = await id('nav-home').boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.waitForTimeout(90)
    assert.ok(await icon.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a < 0.95), 'pressed in before anything loads')
    await page.mouse.move(2, 2)
    await page.mouse.up()

    await page.mouse.wheel(0, 500)
    await page.waitForTimeout(300)
    const was = await page.evaluate(() => scrollY)
    assert.ok(was > 100)
    await id('more-worksheets').click()
    await moved(page, /^page-deeper/)
    await shot('page-deeper-mid')
    assert.deepEqual(await blocked(page), [], 'tappable on the way in')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, 'no sideways scroll while it slides')
    await settle()
    assert.equal(await page.evaluate(() => scrollY), 0, 'a deeper page starts at the top')
    assert.equal(await id('nav-mark').evaluate((el) => getComputedStyle(el).opacity), '0', 'no tab, no mark')
    await page.goBack()
    await moved(page, /^page-back/)
    await until(() => page.evaluate((top) => Math.abs(scrollY - top) < 2, was), 'back puts the page where it was left')
    await ctx.close()
  },

  async 'a check-in settles into its done state where it was, once'() {
    const { ctx, page, id, shot, settle } = await open()
    await id('rhythm-morning').click()
    await page.locator('[data-testid^=intention-]').first().click()
    await id('complete-morning-intention').click()
    await moved(page, /^motion-stamp/)
    await page.waitForTimeout(420)
    await shot('checkin-settling')
    await settle()
    assert.equal(await id('rhythm-done-mark').count(), 1)
    await shot('checkin-done')
    await id('nav-more').click()
    await id('nav-home').click()
    await id('rhythm-done-mark').waitFor()
    assert.equal(await id('rhythm-done-mark').evaluate((el) => el.classList.contains('motion-stamp')), false, 'not again on the way back')
    await until(async () => (await state(page)).dailyCards['2026-12-23']?.morningIntention, 'kept')
    await page.reload()
    await id('rhythm-done-mark').waitFor()
    assert.equal(await id('rhythm-done-mark').evaluate((el) => el.classList.contains('motion-stamp')), false, 'nor after a reload')
    await ctx.close()
  },

  async 'the journal lands a new entry, follows a swipe with weight, and closes the gap'() {
    const { ctx, page, id, shot, settle } = await open()
    await seed(page)
    await id('nav-more').click()
    await id('nav-journal').click()
    await id('journal-week').waitFor()
    await settle()
    const card = page.locator('[data-entry-id=e1]')

    await swipe(page, card, -90, { release: false })
    const under = await carried(card)
    assert.ok(Math.abs(under + 90) < 8, `under the finger: ${under}`)
    await shot('swipe-following')
    await page.mouse.move(2, 2, { steps: 1 })
    await page.mouse.move((await card.boundingBox()).x - 200, (await card.boundingBox()).y + 20)
    const past = await carried(card)
    assert.ok(past < -150 && past > -230, `heavy past the line: ${past}`)
    await shot('swipe-armed')
    await page.mouse.move(360, (await card.boundingBox()).y + 20, { steps: 8 })
    await page.waitForTimeout(150)
    await page.mouse.up()

    await swipe(page, card, -40)
    await until(async () => Math.abs(await carried(card)) < 1, 'a short swipe springs home')
    assert.equal(await id('button-undo-delete').count(), 0)

    await swipe(page, card, -220)
    await moved(page, /^script e[2-9]/)
    await shot('journal-gap-closing')
    await id('button-undo-delete').waitFor()
    assert.equal(await card.count(), 0)
    await page.mouse.move(2, 2)
    await id('button-undo-delete').click()
    await moved(page, /^script e1$/)
    await until(async () => (await id('journal-undo').count()) === 0, 'the undo bar leaves once it has been used')
    await settle()
    assert.equal(Math.round(await carried(card)), 0, 'it comes back square')

    await id('button-new-entry').click()
    await id('input-content').fill('Invented line written just now.')
    await id('button-save').click()
    await until(async () => Object.keys((await state(page)).journalEntries).length === 9, 'saved')
    const written = page.locator('li[data-flip]', { hasText: 'written just now' })
    // It may be below the fold, so it lands when it is first looked at.
    await written.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await moved(page, /^script (?!e\d$)[a-z]+_/)
    await shot('journal-entry-landing')
    await settle()
    assert.deepEqual(await blocked(page), [])
    await shot('journal')

    await id('nav-home').click()
    await id('nav-more').click()
    await id('nav-journal').click()
    await id('journal-week').waitFor()
    await page.waitForTimeout(60)
    assert.deepEqual((await running(page)).filter((name) => !name.startsWith('page-') && !/^(opacity|transform) /.test(name)), [], 'coming back, nothing lands again')

    await id('input-search').fill('entry 3')
    assert.equal((await running(page)).filter((name) => name.startsWith('script ')).length, 0, 'typing only cuts')
    await ctx.close()
  },

  async 'meetings filter smoothly, a kept one answers the tap, and a logged one lands'() {
    const { ctx, page, id, shot, settle } = await open({ slowList: 900 })
    await id('nav-meetings').click()
    await page.getByLabel('Getting the meeting list').first().waitFor()
    await shot('meetings-waiting')
    await page.locator('[data-testid^=meeting-result-]').first().waitFor()
    await settle()
    await id('meeting-day-1').click()
    await moved(page, /^script bmlt/)
    await shot('meetings-rearranging')
    assert.deepEqual(await blocked(page), [], 'tappable while rows arrive')
    await settle()

    const star = page.locator('[data-testid^=button-star-]').first()
    await star.click()
    await moved(page, /^motion-pop/)
    await moved(page, /^script saved/)
    await shot('meetings-saving')
    await id('meetings-mine').waitFor()
    await settle()
    await page.locator('[data-testid^=button-reminder-]').first().click()
    await moved(page, /^motion-ring/)

    await id('button-add-meeting').click()
    await id('input-meeting-name').fill('Invented Hall')
    await id('button-save-meeting').click()
    await until(async () => (await state(page)).meetings.some((meeting) => meeting.name === 'Invented Hall'), 'logged')
    await settle()
    await id('meetings-log').scrollIntoViewIfNeeded()
    await shot('meetings-log')
    await id('input-meeting-search').fill('brunswick')
    assert.equal((await running(page)).filter((name) => name.startsWith('script ')).length, 0, 'typing only cuts')
    await page.reload()
    await id('meetings-mine').waitFor()
    await ctx.close()
  },

  async 'the garden stirs to a touch, grows what is new once, and the room answers'() {
    const { ctx, page, id, shot, settle } = await open()
    await id('nav-garden').click()
    await id('new-leaf').waitFor({ state: 'attached' })
    await moved(page, /^garden-bud/)
    await page.waitForTimeout(550)
    await shot('garden-new-leaf')
    await settle()
    await id('garden-scene').click({ position: { x: 80, y: 120 } })
    await moved(page, /^garden-mote/)
    await page.waitForTimeout(140)
    await shot('garden-touched')
    await until(async () => (await id('garden-motes').count()) === 0, 'the specks clear up after themselves')
    for (const [name, plot] of [['30d', 0], ['90d', 3], ['9m', 5]]) {
      await id(`seed-${name}`).click()
      await id(`plot-${plot}`).click()
      await moved(page, /^garden-grow/)
    }
    await page.waitForTimeout(200)
    await shot('garden-planting')
    const visitor = page.locator('[data-testid^=visitor-]:not([data-testid^=visitor-card])').first()
    await visitor.click()
    await moved(page, /^garden-hop/)
    await id('nav-home').click()
    await id('nav-garden').click()
    await id('garden-count').waitFor()
    assert.equal(await id('new-leaf').count(), 0, 'today’s leaf only comes out once')
    assert.equal((await running(page)).filter((name) => name.startsWith('garden-')).length, 0)

    await page.goto(`${url}room`)
    await id('button-room-start').click()
    await id('input-room-line').fill('Invented line one')
    await id('button-keep-line').click()
    await moved(page, /^script Invented line one/)
    await id('room-share').click()
    await id('button-shuffle').click()
    await moved(page, /^motion-rise/)
    await id('room-bingo').click()
    for (const at of [0, 5, 10]) await id(`square-${at}`).click()
    await id('square-15').click()
    await moved(page, /^motion-pop/)
    await shot('room-bingo')

    await page.goto(`${url}worksheets`)
    await id('button-start-demo-halt').click()
    for (const name of ['hungry', 'angry', 'lonely', 'tired']) await page.locator(`#${name} [data-testid^=option-], #${name} button`).first().click()
    await id('button-save-worksheet').click()
    await id('worksheets-saved').waitFor()
    await moved(page, /^script saved/)
    await settle()
    await shot('worksheets')
    await ctx.close()
  },

  async 'the Talk sheet and its numbers are there at once and stay put'() {
    const { ctx, page, id, shot } = await open()
    // With someone saved, their number is the first thing on the sheet.
    await id('nav-emergency').click()
    await id('talk-add-name').fill('Sam')
    await id('talk-add-phone').fill('0400 000 000')
    await id('talk-add-save').click()
    await id('talk-call').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('#support-dialog').waitFor({ state: 'detached' })
    await id('nav-emergency').click()
    const read = () => page.evaluate(() => ({
      moving: document.getAnimations().filter((move) => move.playState === 'running' && move.effect?.target?.closest?.('[role=dialog]')).length,
      numbers: [...document.querySelectorAll('#support-dialog a[href^="tel:"], #support-dialog a[href^="sms:"]')].map((el) => {
        const box = el.getBoundingClientRect()
        const x = box.left + box.width / 2, y = box.top + box.height / 2
        return { href: el.getAttribute('href'), x: Math.round(x), y: Math.round(y), tappable: y > innerHeight || el.contains(document.elementFromPoint(x, y)) }
      }),
    }))
    await page.locator('#support-dialog a[href^="tel:"]').first().waitFor()
    const first = await read()
    await shot('talk-at-once')
    assert.ok(first.numbers.length > 0 && first.numbers.every((number) => number.tappable), JSON.stringify(first))
    assert.equal(first.moving, 0, 'no entrance')
    await page.waitForTimeout(600)
    assert.deepEqual((await read()).numbers, first.numbers, 'no number moves after it appears')
    await ctx.close()
  },

  async 'with less motion asked for, by the phone or in Settings, nothing moves anywhere'() {
    for (const by of ['the phone', 'Settings']) {
      const { ctx, page, id, settle } = await open({ reducedMotion: by === 'the phone' ? 'reduce' : 'no-preference' })
      await seed(page)
      if (by === 'Settings') {
        await page.goto(`${url}settings`)
        await id('switch-reduced-motion').click()
        await until(async () => (await state(page)).settings.reducedMotion, 'saved')
        await page.goto(url)
      }
      await id('nav-home').waitFor()
      const still = async (where) => {
        // Two frames: enough for anything that was going to start to have started.
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
        assert.deepEqual(await running(page), [], `${where}, asked by ${by}`)
      }
      for (const path of PAGES) {
        await page.goto(url + path)
        await page.locator('main, h1').first().waitFor()
        await still(`/${path}`)
      }
      await page.goto(url)
      await id('rhythm-morning').click()
      await page.locator('[data-testid^=intention-]').first().click()
      await still('the check-in sheet')
      await id('complete-morning-intention').click()
      await still('a finished check-in')
      await id('nav-meetings').click()
      await still('arriving by tab')
      await id('meeting-day-1').click()
      await still('a new day of meetings')
      await page.locator('[data-testid^=button-star-]').first().click()
      await still('a kept meeting')
      await id('nav-more').click()
      await id('nav-journal').click()
      await still('going deeper')
      await page.locator('[data-entry-id=e1]').focus().catch(async (error) => {
        console.log(by, page.url(), Object.keys((await state(page)).journalEntries).join(), (await page.locator('main, body').first().innerText()).slice(0, 400))
        throw error
      })
      await page.keyboard.press('Delete')
      await still('a deleted entry')
      await swipe(page, page.locator('[data-entry-id=e2]'), -220)
      await still('a swiped entry')
      await id('nav-garden').click()
      assert.equal(await id('new-leaf').count(), 0)
      await id('garden-scene').click({ position: { x: 80, y: 120 } })
      assert.equal(await id('garden-motes').count(), 0)
      await still('a touched garden')
      await settle()
      await ctx.close()
    }
  },

  async 'arriving on Home, the journal and meetings shifts almost nothing'() {
    const { ctx, page, id, settle } = await open({ slowList: 700 })
    await seed(page)
    for (const [path, ready] of [['', '[data-testid^=home-meeting-]'], ['journal', '[data-testid=journal-week]'], ['meetings', '[data-testid^=meeting-result-]']]) {
      // A phone that has not got the list yet, which is when a screen is most likely to jump.
      await page.evaluate(() => new Promise((done) => {
        const request = indexedDB.open('keyval-store')
        request.onsuccess = () => {
          const store = request.result.transaction('keyval', 'readwrite').objectStore('keyval')
          store.getAllKeys().onsuccess = (event) => {
            for (const key of event.target.result) if (key !== 'recovery-companion-storage') store.delete(key)
            store.transaction.oncomplete = () => { request.result.close(); done() }
          }
        }
      }))
      await page.goto(url + path)
      await page.locator(ready).first().waitFor()
      await settle()
      await page.waitForTimeout(500)
      const shift = await page.evaluate(() => window.__cls)
      console.log(`  layout shift on /${path}: ${shift.toFixed(4)}`)
      assert.ok(shift < 0.05, `/${path} shifted ${shift}`)
      await id('nav-home').waitFor()
    }
    await ctx.close()
  },

  async 'what moved still reads and fits, at 320 dark, 390 light and twice the text'() {
    for (const [width, height, colorScheme] of [[320, 640, 'dark'], [390, 844, 'light']]) {
      const { ctx, page, id, shot, settle } = await open({ width, height, colorScheme })
      await seed(page)
      const look = async (name) => {
        await page.evaluate((light) => document.documentElement.classList.toggle('light', light), colorScheme === 'light')
        await settle()
        await page.waitForTimeout(250)
        await settle()
        const report = await page.evaluate(async () => {
          const audit = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
          return { overflow: document.documentElement.scrollWidth - innerWidth, axe: audit.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html.slice(0, 160))]) }
        })
        assert.deepEqual(report, { overflow: 0, axe: [] }, `${name} ${width} ${colorScheme}`)
        await shot(name)
        if (width !== 320) return
        const over = await page.evaluate(async () => {
          document.documentElement.style.fontSize = '200%'
          await new Promise((done) => setTimeout(done, 400))
          const by = document.documentElement.scrollWidth - innerWidth
          const mark = document.querySelector('[data-testid=nav-mark]')?.getBoundingClientRect()
          const active = document.querySelector('nav [aria-current=page]')?.getBoundingClientRect()
          const off = mark && active ? Math.round(Math.abs(mark.x - active.x) + Math.abs(mark.width - active.width)) : 0
          return { by, off }
        })
        await shot(`${name}-200`)
        await page.evaluate(() => { document.documentElement.style.fontSize = '' })
        if (over.by > 0 || over.off > 2) wide.push(`${name} at 200%: ${JSON.stringify(over)}`)
      }
      await id('rhythm-morning').click()
      await page.locator('[data-testid^=intention-]').first().click()
      await id('complete-morning-intention').click()
      await id('rhythm-done-mark').waitFor()
      await look('home-after')
      await id('nav-meetings').click()
      await page.locator('[data-testid^=button-star-]').first().click()
      await id('meetings-mine').waitFor()
      await look('meetings-after')
      await id('nav-more').click()
      await look('more')
      await id('nav-journal').click()
      await id('journal-week').waitFor().catch(async (error) => { await shot('debug'); console.log(page.url()); throw error })
      await look('journal-after')
      await page.locator('[data-entry-id=e0]').focus()
      await page.keyboard.press('Delete')
      await id('button-undo-delete').waitFor()
      assert.equal(await page.evaluate(() => document.activeElement?.dataset.testid), 'button-undo-delete', 'focus is not lost with the row')
      await id('nav-garden').click()
      await id('garden-count').waitFor()
      await look('garden-after')
      await ctx.close()
    }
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
    console.log(`FAIL ${name}: ${String(error.stack).slice(0, 900)}`)
  }
}
assert.deepEqual(problems, [])
assert.deepEqual(wide, [], 'every screen fits across at twice the text size')
assert.deepEqual(outside, [], 'nothing but the meeting list left the phone')
assert.equal(failures, 0, `${failures} failed`)
await browser.close()
process.exit(0)
