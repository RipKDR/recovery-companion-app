// What a member meets on opening the app: meetings that load by themselves, today's JFT, the garden, and the room.
// Invented data only. The meeting list is answered here and every other origin is blocked.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { preview } from 'vite'
import { NA_MEETINGS, naRow, serveNaList } from './na-list.mjs'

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
// Wednesday 23 December 2026, 6:45 PM in Melbourne.
const EVENING = '2026-12-23T18:45:00+11:00'

async function open({ width = 390, height = 844, at = EVENING, clean = '2026-02-10', colorScheme = 'dark', mode = { is: 'ok' }, zone = 'Australia/Melbourne', setup = true, rows = NA_MEETINGS } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, reducedMotion: 'reduce', timezoneId: zone, locale: 'en-AU', serviceWorkers: 'block' })
  ctx.setDefaultTimeout(8000)
  await ctx.addInitScript({ path: axePath })
  await ctx.route('**/*', (route) => {
    const target = route.request().url()
    if (target.startsWith(url) && !target.startsWith(`${url}api/`)) return route.continue()
    outside.push(target)
    return route.abort()
  })
  await ctx.addInitScript(() => document.addEventListener('click', (event) => {
    if (event.target.closest?.('a[href^="tel:"],a[href^="sms:"]')) event.preventDefault()
  }, true))
  const asked = await serveNaList(ctx, rows, mode)
  const page = await ctx.newPage()
  page.on('pageerror', (error) => problems.push(error.message))
  await page.clock.install({ time: new Date(at) })
  const id = (key) => page.getByTestId(key)
  const state = () => page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('keyval-store')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const get = request.result.transaction('keyval').objectStore('keyval').get('recovery-companion-storage')
      get.onsuccess = () => { request.result.close(); resolve(typeof get.result === 'string' ? JSON.parse(get.result).state : get.result?.state) }
    }
  }))
  const until = async (check, what) => {
    for (let tries = 0; tries < 80; tries++) {
      if (await check()) return
      await new Promise((done) => setTimeout(done, 60))
    }
    assert.fail(what)
  }
  const look = async (name) => {
    await page.evaluate((light) => document.documentElement.classList.toggle('light', light), colorScheme === 'light')
    // Colours fade between themes. Measure once the fades are over, however slow the machine.
    await page.evaluate(async () => {
      const moving = () => document.getAnimations().filter((move) => move.playState === 'running' && Number.isFinite(move.effect?.getComputedTiming().endTime))
      for (let rounds = 0; rounds < 20 && moving().length > 0; rounds++) await Promise.allSettled(moving().map((move) => move.finished))
    })
    const report = await page.evaluate(async () => {
      const audit = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
      const small = [...document.querySelectorAll('main :is(a,button,input,select,textarea), [data-testid=garden-seeds] button, [data-testid=home-jft] a')]
        .filter((el) => el.getClientRects().length && !el.closest('.sr-only') && !el.classList.contains('sr-only'))
        .map((el) => [el.dataset.testid, Math.round(el.getBoundingClientRect().height)]).filter(([, tall]) => tall < 44)
      return { overflow: document.documentElement.scrollWidth - innerWidth, small, axe: audit.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html.slice(0, 160))]) }
    })
    assert.deepEqual(report, { overflow: 0, small: [], axe: [] }, `${name} ${width} ${colorScheme}`)
    if (out) await page.screenshot({ path: join(out, `${name}-${width}-${colorScheme}.png`), animations: 'disabled' })
  }
  if (setup) {
    await page.goto(url)
    await id('input-name').fill('Demo')
    await id('input-clean-date').fill(clean)
    for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
    await id('nav-home').waitFor()
  }
  return { ctx, page, id, state, until, look, asked }
}

const names = (page, prefix) => page.locator(`[data-testid^="${prefix}"]`).evaluateAll((rows) => rows.map((row) => row.innerText.replace(/\s+/g, ' ')))

const CASES = {
  async 'next two hours searches past midnight on a guest phone, locally and nearest first'() {
    const rows = [naRow(901, 'Before midnight', 4, '23:50:00'), naRow(902, 'After midnight', 5, '00:40:00', { latitude: '-37.92' }),
      naRow(903, 'Last start', 5, '01:30:00'), naRow(904, 'Too late', 5, '01:31:00')]
    const { ctx, page, id, asked } = await open({ at: '2026-12-23T23:30:00+11:00', setup: false, rows })
    await ctx.grantPermissions(['geolocation'])
    await ctx.setGeolocation({ latitude: -37.77, longitude: 144.96 })
    await page.goto(url + 'meetings')
    await id('meeting-result-bmlt_901').waitFor()
    await id('button-use-location').click()
    await page.locator('[data-testid=button-use-location][aria-pressed=true]').waitFor()
    await id('button-filters').click()
    await id('filter-starts-soon').click()
    await id('meeting-result-bmlt_903').waitFor()
    const shown = await names(page, 'meeting-result-')
    assert.equal(shown.length, 3)
    assert.match(shown[0], /Before midnight/)
    assert.match(shown[1], /Last start/)
    assert.match(shown[2], /After midnight/)
    assert.equal(await id('meeting-result-bmlt_904').count(), 0)
    await id('meeting-day-1').click()
    await id('meeting-result-bmlt_904').waitFor()
    assert.equal(await id('filter-starts-soon').getAttribute('aria-pressed'), 'false')
    assert.equal(asked.length, 1, 'one directory request; filtering never sends the location')
    await page.setViewportSize({ width: 320, height: 568 })
    await large(page, 'guest meetings with Talk')
    await ctx.close()
  },
  async 'a small phone opens on meetings, not on controls, and a filter that is on is never out of sight'() {
    for (const [height, width, least] of [[568, 320, 1], [640, 360, 2], [844, 390, 4]]) for (const setup of [true, false]) {
      const { ctx, page, id, look } = await open({ width, height, setup, colorScheme: setup ? 'light' : 'dark' })
      await page.goto(url + 'meetings')
      await page.locator('[data-testid^="meeting-result-"]').first().waitFor()
      const whole = () => page.evaluate(() => {
        const bar = document.querySelector('nav[aria-label="Main navigation"]')?.getBoundingClientRect().top ?? innerHeight
        return [...document.querySelectorAll('[data-testid=meetings-find] li:has([data-testid^="meeting-result-"])')].filter((row) => row.getBoundingClientRect().bottom <= bar).length
      })
      const lines = () => id('button-online').evaluate((el) => new Set([...el.parentElement.children].map((item) => Math.round(item.getBoundingClientRect().top))).size)
      assert.equal(await page.evaluate(() => scrollY), 0)
      assert.ok(await whole() >= least, `${await whole()} whole meetings at ${width}, ${setup ? 'member' : 'guest'}`)
      for (const place of ['NSW', 'WA', 'ACT', 'VIC']) {
        await id('select-state').selectOption(place)
        assert.equal(await lines(), 1, `${place} pushes the meetings down at ${width}`)
      }
      if (setup) {
        await id('button-filters').click()
        await id('kind-women').click()
        await look('meetings-filters')
        await id('button-filters').click()
        assert.equal(await page.getByRole('button', { name: 'Filters, 1 on', exact: true }).getAttribute('aria-expanded'), 'false')
        assert.equal(await id('filter-starts-soon').count(), 0)
        assert.equal(await id('meetings-sentence').innerText(), 'One match left today.')
        await id('select-state').selectOption('NSW')
        assert.equal(await id('meetings-sentence').innerText(), 'No matches left today.')
        await id('select-state').selectOption('VIC')
        assert.equal((await names(page, 'meeting-result-')).length, 1)
        // One tap takes it off, and focus is not lost with the button it was on.
        await id('kind-women').click()
        assert.equal(await id('kind-women').count(), 0)
        assert.equal(await id('button-filters').evaluate((el) => el === document.activeElement), true)
        assert.equal((await names(page, 'meeting-result-')).length, 4)
        // Several at once wrap, so none waits off the side of the narrowest phone.
        await page.setViewportSize({ width: 320, height: 640 })
        await id('button-filters').click()
        for (const key of ['filter-starts-soon', 'kind-women', 'kind-open-meeting', 'kind-steps']) await id(key).click()
        await id('button-filters').click()
        for (const key of ['filter-starts-soon', 'kind-women', 'kind-open-meeting', 'kind-steps']) {
          const box = await id(key).boundingBox()
          assert.ok(box.x >= 0 && box.x + box.width <= 320, `${key} is on and off screen`)
        }
        await look('meetings-filters-on')
        await id('select-state').selectOption('NSW')
        assert.equal(await id('meetings-sentence').innerText(), 'Nothing in the next two hours.')
        await id('select-state').selectOption('VIC')
        await id('filter-starts-soon').click()
        assert.equal(await id('meeting-day-0').getAttribute('aria-pressed'), 'true', 'back to today')
        // The place is still a real list from a keyboard, and shows where it is.
        await id('button-online').focus()
        await page.keyboard.press('Shift+Tab')
        assert.deepEqual(await id('select-state').evaluate((el) => [el === document.activeElement, getComputedStyle(el.nextElementSibling).outlineStyle]), [true, 'solid'])
      }
      await ctx.close()
    }
  },
  async 'after the last meeting of the day the next ones are already there, for members and visitors, offline too'() {
    const LATE = '2026-12-23T23:30:00+11:00' // Wednesday, and Victoria’s last meeting has finished
    for (const [height, width] of [[640, 360], [844, 390]]) for (const setup of [true, false]) {
      const mode = { is: 'ok' }
      const { ctx, page, id, look, asked } = await open({ width, height, setup, mode, at: LATE, colorScheme: setup ? 'dark' : 'light' })
      const headings = () => page.locator('[data-testid=meetings-find] h3').allInnerTexts()
      if (setup) await id('home-meetings').getByText('Side Door Preston').waitFor()
      const home = setup ? (await names(page, 'home-meeting-'))[0] : ''
      await page.goto(url + 'meetings')
      const first = page.locator('[data-testid^="meeting-result-"]').first()
      await first.waitFor()
      const check = async () => {
        assert.equal(await id('meetings-sentence').innerText(), 'Nothing left tonight.')
        assert.deepEqual(await headings(), ['Tomorrow, Thursday 24'])
        assert.equal((await names(page, 'meeting-result-')).length, 5, 'all of tomorrow, and only this state')
        assert.equal(await id('finder-empty').count(), 0)
        assert.equal(await id('finder-status').innerText(), 'Nothing left tonight. Tomorrow, Thursday 24: 5 meetings.')
      }
      await check()
      if (setup) assert.ok(home.includes('Side Door Preston') && (await first.innerText()).includes('Side Door Preston'), 'Home names the same one')
      const whole = await page.evaluate(() => {
        const bar = document.querySelector('nav[aria-label="Main navigation"]')?.getBoundingClientRect().top ?? innerHeight
        return [...document.querySelectorAll('[data-testid=meetings-find] li:has([data-testid^="meeting-result-"])')].filter((row) => row.getBoundingClientRect().bottom <= bar).length
      })
      assert.ok(whole >= 2, `${whole} whole meetings at ${width}, ${setup ? 'member' : 'guest'}`)
      await look(`nothing-left-${setup ? 'member' : 'guest'}`)
      const tapped = await id('button-online-now').boundingBox()
      assert.ok(tapped.height >= 44 && tapped.width >= width - 60, 'one wide button for someone who cannot wait')
      assert.equal(asked.elsewhere.length, 0, 'the online list is asked for only when the member asks')
      if (setup) {
        // Days away: the heading names the day, and a week from today never reads as today.
        await id('button-filters').click()
        await id('kind-basic-text').click()
        assert.equal(await id('meetings-sentence').innerText(), 'No matches left today.')
        assert.deepEqual(await headings(), ['Tomorrow, Thursday 24'])
        await id('kind-basic-text').click()
        await id('button-filters').click()
      }
      const ringed = () => page.locator('[data-testid^="meeting-day-"]').evaluateAll((all) => all.flatMap((el, index) => (getComputedStyle(el).boxShadow.includes('inset') && !/ 0px 0px 0px 0px inset$/.test(getComputedStyle(el).boxShadow) ? [index] : [])))
      assert.deepEqual(await ringed(), [1], 'the day being shown is marked')
      mode.is = 'down'
      await page.reload()
      await first.waitFor()
      await check()
      // With no connection there is no online meeting to offer, so it offers a person.
      await ctx.setOffline(true)
      await id('meetings-talk').waitFor()
      assert.equal(await id('button-online-now').count(), 0)
      await id('meetings-talk').click()
      await page.getByRole('dialog', { name: 'Talk to someone' }).waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'hidden' })
      await ctx.setOffline(false)

      // The online list is slow, then fails, then answers. Until it has, the screen never says there is nothing.
      let answer
      const slow = new Promise((done) => { answer = done })
      const online = (target) => target.href.startsWith('https://bmlt.virtual-na.org/')
      await ctx.route(online, async (route) => { await slow; await route.abort('connectionreset') })
      await id('button-online-now').click()
      await page.locator('[data-testid=button-online][aria-pressed=true]').waitFor()
      assert.equal(await id('meetings-sentence').evaluate((el) => el === document.activeElement), true, 'focus is not lost with the button')
      assert.equal(await id('meetings-sentence').innerText(), 'Getting what’s on online.')
      assert.equal(await id('finder-empty').count(), 0)
      assert.deepEqual(await ringed(), [], 'no day is marked before the list is here')
      answer()
      await id('button-retry-online').waitFor()
      assert.match(await id('finder-status').innerText(), /Some online meetings didn’t load\.$/)
      assert.match((await names(page, 'meeting-result-')).join(), /Anywhere Online/, 'NA Australia’s own online meetings stay')
      await ctx.unroute(online)
      mode.is = 'ok'
      await id('button-retry-online').click()
      await page.getByText('Round the Clock').first().waitFor()
      assert.equal(await id('button-retry-online').count(), 0)
      assert.equal(await id('meetings-sentence').evaluate((el) => el === document.activeElement), true, 'focus is not lost with Try again')
      // Nothing online tonight either: someone to ring, not a dead end.
      assert.equal(await id('meetings-sentence').innerText(), 'Nothing left tonight.')
      await id('meetings-talk').waitFor()
      await look(`nothing-online-${setup ? 'member' : 'guest'}`)
      await ctx.close()
    }
    // One meeting a week, and it finished four hours ago.
    const { ctx, page, id } = await open({ at: LATE, setup: false, rows: [naRow(905, 'Once a Week', 4, '18:00:00'), naRow(906, 'Sunday Only', 1, '18:00:00', { location_province: 'QLD' })] })
    await page.goto(url + 'meetings')
    await id('meeting-result-bmlt_905').waitFor()
    assert.deepEqual(await page.locator('[data-testid=meetings-find] h3').allInnerTexts(), ['Wednesday 30'])
    await id('meeting-day-2').click()
    assert.equal(await id('meetings-sentence').innerText(), 'Nothing on Friday.')
    assert.deepEqual(await page.locator('[data-testid=meetings-find] h3').allInnerTexts(), ['Wednesday 30'])
    // Past this week's one, the next is the week after.
    await id('select-state').selectOption('QLD')
    assert.deepEqual(await page.locator('[data-testid=meetings-find] h3').allInnerTexts(), ['Sunday 27'])
    await id('meeting-day-5').click()
    assert.deepEqual(await page.locator('[data-testid=meetings-find] h3').allInnerTexts(), ['Sunday 3'])
    await id('select-state').selectOption('NSW')
    await id('finder-empty').filter({ hasText: 'No meetings this week. Try another place or online.' }).waitFor()
    // A room but nothing online, and the online list down: that is a failure to say, not an empty week.
    await id('select-state').selectOption('VIC')
    await id('meeting-day-0').click()
    await ctx.route((target) => target.href.startsWith('https://bmlt.virtual-na.org/'), (route) => route.abort('connectionreset'))
    await id('button-online-now').click()
    await id('finder-failed').waitFor()
    assert.equal(await id('meetings-sentence').innerText(), 'The meeting list didn’t load.')
    assert.equal(await id('finder-empty').count(), 0)
    await id('button-retry-list').click()
    assert.equal(await id('meetings-sentence').evaluate((el) => el === document.activeElement), true, 'focus is not lost with Try again')
    // Ten past midnight, with last night's still going: it is on now, and on again next Sunday.
    await page.clock.setFixedTime(new Date('2026-12-28T00:10:00+11:00'))
    await serveNaList(ctx, [naRow(907, 'Past Midnight', 1, '23:30:00')])
    await page.evaluate(() => new Promise((done) => { const gone = indexedDB.deleteDatabase('keyval-store'); gone.onsuccess = gone.onerror = gone.onblocked = done }))
    await page.goto(url + 'meetings')
    await id('meeting-result-bmlt_907').waitFor()
    assert.equal(await id('meetings-sentence').innerText(), 'One on now.')
    await id('meeting-day-6').click()
    assert.equal(await id('meetings-sentence').innerText(), 'One on Sunday.')
    await ctx.close()
  },
  async 'meetings are there without being asked for, on Home and in the finder, and stay there offline'() {
    const mode = { is: 'ok' }
    const { ctx, page, id, look, asked, state, until } = await open({ mode })
    await id('home-meetings').getByText('Back Room Brunswick').waitFor()
    const home = await names(page, 'home-meeting-')
    assert.equal(home.length, 3)
    assert.match(home[0], /7:00 PM.*Back Room Brunswick.*In 15 min.*Brunswick/)
    assert.equal(asked.length, 1, 'the list is asked for once')
    await id('nav-meetings').click()
    assert.equal(await id('meetings-sentence').innerText(), 'Four still to come tonight.')
    const tonight = await names(page, 'meeting-result-')
    assert.ok(tonight.every((row) => /Brunswick|Footscray|Geelong|Preston|St Kilda/.test(row)), 'only this state')
    await look('meetings')
    await id('meeting-day-1').click()
    assert.equal(await id('meetings-sentence').innerText(), 'Five on tomorrow.')
    await id('select-state').selectOption('NSW')
    assert.match((await names(page, 'meeting-result-')).join(), /^[^,]*Newtown[^,]*$/)
    await id('input-meeting-search').fill('fremantle')
    await searched(page)
    await id('button-clear-search').click()
    await id('button-online').click()
    assert.match((await names(page, 'meeting-result-')).join(), /Anywhere Online/)
    assert.equal(asked.length, 1, 'nothing typed or chosen is sent anywhere')

    // Home follows the place chosen here.
    await id('nav-home').click()
    await id('home-meetings').getByText('New South Wales').waitFor()
    await id('nav-meetings').click()
    await id('select-state').selectOption('VIC')
    // A page left before storage finishes reopens on the last place that was saved.
    await until(async () => (await state()).settings.meetingPlace?.state === 'VIC', 'the place is saved')
    mode.is = 'down'
    await page.goto(url)
    await id('home-meetings').getByText('Back Room Brunswick').waitFor()
    // A starred meeting stays, and its sheet opens from Home.
    await page.locator('[data-testid^="home-meeting-"]').first().click()
    await id('meeting-sheet').getByText('Back Room Brunswick').waitFor()
    await id('button-favorite-meeting').click()
    await page.keyboard.press('Escape')
    await id('meeting-sheet').waitFor({ state: 'hidden' })
    assert.equal(new URL(page.url()).search, '')
    await id('meetings-mine').getByText('Back Room Brunswick').waitFor()
    await ctx.close()

    const down = await open({ mode: { is: 'down' } })
    await down.id('home-find-meeting').click()
    await down.id('finder-failed').waitFor()
    assert.equal(await down.id('button-finder-text').count(), 1, 'a way that needs no internet')
    await down.ctx.close()

    const west = await open({ zone: 'Australia/Perth', setup: false })
    await west.page.goto(`${url}meetings`)
    await west.id('guest-meetings').getByText('Early Kettle Fremantle').waitFor()
    await west.ctx.close()
  },

  async 'the day’s JFT is on Home and opens on NA’s own page'() {
    const { ctx, page, id, state, until } = await open()
    const card = id('home-jft')
    await card.waitFor()
    assert.match((await card.innerText()).replace(/\s+/g, ' '), /Wednesday December 23 Just for Today .+ Read today’s JFT/)
    assert.equal(await id('link-jft').getAttribute('href'), 'https://jft.na.org/')
    assert.equal(await id('link-spad').getAttribute('href'), 'https://spad.na.org/')
    assert.match(await id('link-jft').getAttribute('rel'), /noopener/)
    const line = await id('home-line').innerText()
    // Tapped for real, with the new tab stopped at the door.
    await page.evaluate(() => document.addEventListener('click', (event) => event.target.closest('[data-testid=link-jft]') && event.preventDefault()))
    await id('link-jft').click()
    await id('link-jft').filter({ hasText: 'again' }).waitFor()
    await until(async () => (await state()).readingDays?.includes('2026-12-23'), 'the day is remembered')
    await page.clock.setFixedTime(new Date('2026-12-24T08:00:00+11:00'))
    await page.reload()
    await card.getByText('Thursday').waitFor()
    assert.notEqual(await id('home-line').innerText(), line, 'a new line for a new day')
    assert.equal((await id('link-jft').innerText()).includes('again'), false)
    // Nothing that names the fellowship on a shared phone.
    await page.goto(`${url}settings`)
    await id('switch-discreet-mode').click()
    await until(async () => (await state()).settings.discreetMode, 'discreet mode saved')
    await page.goto(url)
    await id('home-find-meeting').waitFor()
    assert.equal(await card.count() + await id('home-garden').count(), 0)
    assert.doesNotMatch(await page.locator('main').innerText(), /meeting|NA\b|Just for Today|bingo/i)
    assert.doesNotMatch(await page.getByRole('navigation').innerText(), /meeting/i)
    await ctx.close()
  },

  async 'the garden has a leaf a day, keytag seeds that plant and move, and keeps what it was given'() {
    const { ctx, page, id, state, until, look } = await open()
    await id('nav-garden').click()
    assert.equal(await id('garden-count').innerText(), 'Day 317, 317 leaves.')
    assert.ok(await id('button-day-after').isDisabled(), 'cannot go past today')
    await id('button-day-before').click()
    assert.equal(await id('garden-count').innerText(), 'Day 316, 316 leaves.')
    assert.ok(await id('button-day-after').isEnabled())
    await id('garden-message').getByText('Tuesday 22 December 2026').waitFor()
    await id('garden-days').press('Home')
    assert.equal(await id('garden-count').innerText(), 'Day 1. The first leaf.')
    assert.ok(await id('button-day-before').isDisabled(), 'cannot go before day one')
    await id('garden-days').press('End')
    assert.deepEqual(Object.keys((await state()).garden.seeds).sort(), ['30d', '60d', '6m', '90d', '9m', 'welcome'])
    await id('garden-seed-shortcut').click()
    const firstSeed = id('garden-seeds').getByRole('button').first()
    assert.ok(await firstSeed.evaluate((seed) => document.activeElement === seed), 'shortcut focuses the first seed')
    assert.equal(await firstSeed.getAttribute('aria-pressed'), 'false', 'looking does not plant or select a seed')
    for (const [seed, plot] of [['30d', 0], ['90d', 3], ['9m', 5]]) {
      await id(`seed-${seed}`).click()
      await id(`plot-${plot}`).click()
    }
    assert.equal(await id('seed-30d').count(), 0, 'out of the packet once planted')
    await until(async () => (await state()).garden.visitors.bee, 'three plants bring the bee')
    await id('plot-0').click()
    await id('plot-9').click()
    await until(async () => { const { plots } = (await state()).garden; return plots[9] === '30d' && !plots[0] }, 'a plant can move')
    // A visitor never sits over a planting spot: tapping a flower must always pick up the flower.
    const overlaps = await page.evaluate(() => {
      const boxes = (of) => [...document.querySelectorAll(of)].map((el) => ({ at: el.dataset.testid, box: el.getBoundingClientRect() }))
      const plots = boxes('[data-testid^=plot-]')
      return [...plots, ...boxes('[data-testid=garden-scene] [data-testid^=visitor-]')].flatMap(({ at, box }) =>
        plots.filter((plot) => at !== plot.at && box.left < plot.box.right - 1 && plot.box.left < box.right - 1 && box.top < plot.box.bottom - 1 && plot.box.top < box.bottom - 1).map((plot) => `${at} over ${plot.at}`))
    })
    assert.deepEqual(overlaps, [])
    await look('garden')
    // A later clean date: the days still happened, so that tree stays, and so does all it earned.
    await page.goto(`${url}settings`)
    await id('button-edit-profile').click()
    await page.locator('input[type=date]').fill('2026-12-22')
    await page.getByRole('radio', { name: 'New start' }).click()
    await page.getByRole('button', { name: /save/i }).click()
    await until(async () => (await state()).garden.standing.length === 1, 'the old tree is kept')
    await page.goto(`${url}garden`)
    await id('garden-standing').getByText('315 days').waitFor()
    assert.equal(await id('garden-count').innerText(), 'Day 2, 2 leaves.')
    assert.equal(Object.keys((await state()).garden.seeds).length, 6, 'nothing is taken away')
    await ctx.close()
  },

  async 'the room keeps lines as they come, deals a card, and leaving logs the meeting'() {
    const { ctx, page, id, state, until, look } = await open()
    await id('home-meetings').getByText('Back Room Brunswick').click()
    await id('link-room').click()
    await id('room').getByRole('heading', { name: 'Back Room Brunswick' }).waitFor()
    assert.equal(await id('nav-home').count(), 0, 'nothing to tap by accident')
    await id('input-room-line').fill('Invented line one')
    await id('button-keep-line').click()
    await id('input-room-line').fill('Invented line two, not kept yet')
    await until(async () => (await state()).room.draft, 'the line being typed is saved')
    await page.reload()
    assert.equal(await id('input-room-line').inputValue(), 'Invented line two, not kept yet', 'a dropped page keeps the line being typed')
    await id('button-room-close').click()
    await id('home-room').getByText('Back to the room').click()
    await id('room-lines').getByText('Invented line two').waitFor()
    assert.equal(await id('input-room-line').inputValue(), '', 'kept once, not twice')
    await look('room')
    await id('room-share').click()
    const first = await id('room-starter').innerText()
    await id('button-shuffle').click()
    assert.notEqual(await id('room-starter').innerText(), first)
    await id('button-use-starter').click()
    assert.equal(await id('input-room-share').inputValue(), await id('room-starter').innerText())
    await id('room-bingo').click()
    const card = await id('room-bingo').last().innerText()
    for (const at of [0, 5, 10]) await id(`square-${at}`).click()
    assert.doesNotMatch(await id('bingo-note').innerText(), /Bingo\./)
    await id('square-15').click()
    await id('bingo-note').getByText('Bingo.').waitFor()
    await until(async () => (await state()).garden.visitors.kookaburra, 'the kookaburra turns up')
    await look('bingo')
    await page.reload()
    await id('room-bingo').click()
    assert.equal(await id('room-bingo').last().innerText(), card, 'the same card after a reload')
    await id('button-room-end').click()
    await look('leaving')
    await id('button-room-log').click()
    await id('home-room').waitFor()
    await until(async () => { const now = await state(); return !now.room && now.meetings.some((meeting) => meeting.date === '2026-12-23' && meeting.name === 'Back Room Brunswick') }, 'the meeting is logged')
    const [kept] = Object.values((await state()).reflections)
    assert.equal((await state()).meetings.find((meeting) => meeting.id === kept.meetingId)?.program, 'NA', 'Room keeps the chosen listing’s fellowship across reload')
    assert.equal(kept.spoke, 'Invented line one\nInvented line two, not kept yet')
    assert.equal(kept.meetingName, 'Back Room Brunswick')
    await until(async () => (await state()).garden.visitors.magpie, 'the first meeting brings the magpie')
    await ctx.close()
  },

  async 'every new screen reads and fits at 320 and 360, light and dark'() {
    await Promise.all([[320, 640, 'light'], [360, 740, 'dark'], [390, 844, 'light']].map(async ([width, height, colorScheme]) => {
      const { ctx, page, id, look } = await open({ width, height, colorScheme })
      await id('home-meetings').getByText('Back Room Brunswick').waitFor()
      await look('home')
      if (width === 320) await large(page, 'home')
      await id('home-jft').scrollIntoViewIfNeeded()
      await look('home-jft')
      for (const [path, ready] of [['garden', 'garden-count'], ['meetings', 'meetings-sentence'], ['more', 'nav-steps'], ['room', 'button-room-start'], ['contacts', 'lure-people']]) {
        await page.goto(url + path)
        await id(ready).waitFor()
        await look(path)
        if (width === 320) await large(page, path)
      }
      await ctx.close()
    }))
  },
}

/** Text at twice the size still fits across the smallest phone. */
async function large(page, name) {
  const over = await page.evaluate(async () => {
    document.documentElement.style.fontSize = '200%'
    await new Promise((done) => setTimeout(done, 200))
    const wide = [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > innerWidth + 1 && !el.closest('svg, [aria-label="Meeting filters"], .sr-only')).map((el) => `${el.tagName} ${el.dataset.testid ?? ''} ${el.textContent.slice(0, 30)}`)
    const by = document.documentElement.scrollWidth - document.documentElement.clientWidth
    document.documentElement.style.fontSize = ''
    return by > 0 ? { by, wide } : null
  })
  if (over) wide.push(`${name} at 200%: ${JSON.stringify(over)}`)
}

/** Searching looks across the country, whatever state is chosen. */
async function searched(page) {
  await page.getByTestId('meetings-sentence').filter({ hasText: 'Seven meetings for “fremantle”.' }).waitFor()
}

let failures = 0
// Leave time for Home's meeting list to load while the other suite is running.
await Readable.from(Object.entries(CASES)).forEach(async ([name, run]) => {
  try {
    await run()
    console.log(`PASS ${name}`)
  } catch (error) {
    failures++
    console.log(`FAIL ${name}: ${String(error.stack).slice(0, 1200)}`)
  }
}, { concurrency: 2 })
assert.deepEqual(problems, [])
assert.deepEqual(wide, [], 'every screen fits across at twice the text size')
assert.deepEqual(outside, [], 'nothing but the meeting list left the phone')
assert.equal(failures, 0, `${failures} failed`)
await browser.close()
process.exit(0)
