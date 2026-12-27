// Meetings outside Australia: the member's region by itself, a state to pick where the clock can't tell, online meetings
// where no list can be read. Invented data only. The lists are answered here and every other origin is blocked.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { preview } from 'vite'
import { serveNaList } from './na-list.mjs'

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

/** Before setup unless asked: the finder is the same, and it opens faster. */
async function open({ zone, at, locale = 'en-US', width = 390, height = 844, colorScheme = 'dark', mode = { is: 'ok' }, path = 'meetings', setup = true, geolocation }) {
  const ctx = await browser.newContext({
    viewport: { width, height }, colorScheme, reducedMotion: 'reduce', timezoneId: zone, locale, serviceWorkers: 'block',
    ...(geolocation && { geolocation, permissions: ['geolocation'] }),
  })
  ctx.setDefaultTimeout(8000)
  await ctx.addInitScript({ path: axePath })
  await ctx.route('**/*', (route) => {
    const target = route.request().url()
    if (target.startsWith(url) && !target.startsWith(`${url}api/`)) return route.continue()
    outside.push(target)
    return route.abort()
  })
  const asked = await serveNaList(ctx, undefined, mode)
  const page = await ctx.newPage()
  page.on('pageerror', (error) => problems.push(error.message))
  await page.clock.install({ time: new Date(at) })
  const id = (key) => page.getByTestId(key)
  if (setup) {
    await page.goto(url)
    await id('input-name').fill('Demo')
    await id('input-clean-date').fill('2026-02-10')
    for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
    await id('nav-home').waitFor()
  }
  if (path || !setup) await page.goto(url + path)
  const rows = async () => (await page.locator('[data-testid^="meeting-result-"]').evaluateAll((all) => all.map((row) => row.innerText.replace(/\s+/g, ' ')))).join('\n')
  const look = async (name) => {
    await page.evaluate((light) => document.documentElement.classList.toggle('light', light), colorScheme === 'light')
    await page.evaluate(async () => {
      const moving = () => document.getAnimations().filter((move) => move.playState === 'running' && Number.isFinite(move.effect?.getComputedTiming().endTime))
      for (let rounds = 0; rounds < 20 && moving().length > 0; rounds++) await Promise.allSettled(moving().map((move) => move.finished))
    })
    const report = await page.evaluate(async () => {
      const audit = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
      return { overflow: document.documentElement.scrollWidth - innerWidth, axe: audit.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html.slice(0, 160))]) }
    })
    assert.deepEqual(report, { overflow: 0, axe: [] }, `${name} ${width} ${colorScheme}`)
    if (out) await page.screenshot({ path: join(out, `${name}-${width}-${colorScheme}.png`), animations: 'disabled' })
  }
  return { ctx, page, id, asked, rows, look }
}
const regionsIn = (asked) => asked.elsewhere.flatMap((address) => /root-(\d+)/.exec(address)?.[1] ?? []).sort()

const CASES = {
  async 'one state, told by the phone’s clock: its meetings are there by themselves, in its own time'() {
    const mode = { is: 'ok' }
    const { ctx, page, id, asked, rows, look } = await open({ zone: 'America/Phoenix', at: '2026-12-23T18:45:00-07:00', mode, path: '' })
    await id('home-meetings').getByText('Desert Kettle').waitFor()
    assert.match(await id('home-meetings').innerText(), /Arizona/)
    await id('nav-meetings').click()
    assert.equal(await id('meetings-sentence').innerText(), 'Three still to come tonight.', 'not California’s, and not the shut hall')
    const tonight = await rows()
    assert.match(tonight, /7:00 PM Desert Kettle In 15 min · Phoenix · Open meeting · Steps/, 'kinds come from the shared format names')
    assert.match(tonight, /7:30 PM River Bend In 45 min · Bullhead City · Open meeting/, 'a border town keeps Arizona’s time')
    assert.match(tonight, /8:00 PM Wrong Clock In 1 h (14|15) min · Tucson · Women/, 'a time zone from the wrong side of the world is not believed')
    assert.match(await id('meeting-cache-age').innerText(), /BMLT aggregator’s daily copy of NA’s own lists, checked today/)
    assert.equal(await id('link-finder-na-map').getAttribute('href'), 'https://na.org/meetingsearch/')
    assert.equal(await id('meetings-sms').count() + await id('button-finder-text').count(), 0, 'NA Australia’s text line is no use here')
    await look('arizona')
    // Typing looks across the whole region.
    await id('input-meeting-search').fill('san diego')
    await id('meetings-sentence').filter({ hasText: 'Seven meetings for “san diego”.' }).waitFor()
    await id('button-clear-search').click()
    await page.getByText('Desert Kettle').first().click()
    await id('meeting-listed-by').getByText('Listed by Sample Area 38').waitFor()
    await id('button-favorite-meeting').click()
    await page.keyboard.press('Escape')
    await id('meetings-mine').getByText('Desert Kettle').waitFor()
    assert.deepEqual(regionsIn(asked), ['38'], 'one region, asked for once')
    assert.equal(asked.length, 0, 'and never NA Australia’s')
    mode.is = 'down'
    await page.goto(url)
    await id('home-meetings').getByText('River Bend').waitFor()
    await ctx.close()
  },

  async 'a clock shared by many states: online meetings straight away, and a state to pick'() {
    const { ctx, page, id, asked, rows, look } = await open({ zone: 'America/New_York', at: '2026-12-23T18:45:00-05:00', path: '' })
    await id('home-meetings').getByText('Round the Clock').first().waitFor()
    assert.match(await id('home-find-meeting').innerText(), /Pick your state/)
    await id('nav-meetings').click()
    await id('finder-online-only').getByText('Pick your state for rooms near you.').waitFor()
    await page.locator('[data-testid^="meeting-result-"]').first().waitFor()
    assert.match(await rows(), /7:15 PM Round the Clock In 30 min · Online/)
    assert.deepEqual(regionsIn(asked), [], 'no region until there is one to ask for')
    await look('pick-a-state')
    await id('select-state').selectOption('world:US-TX')
    await page.getByText('Lone Kettle').first().waitFor()
    assert.deepEqual(regionsIn(asked), ['1', '30', '38'], 'every region with meetings in Texas')
    const texas = await rows()
    assert.match(texas, /9:00 PM Lone Kettle Houston · 8:00 PM Chicago time/)
    assert.match(texas, /10:00 PM Far West El Paso · 8:00 PM Denver time/, 'El Paso is an hour behind Houston')
    // The place is kept, and Saudi Arabia is not South Australia.
    await page.goto(url)
    await id('home-meetings').getByText('Texas').waitFor()
    await id('nav-meetings').click()
    await id('select-state').selectOption({ label: 'Saudi Arabia' })
    await id('finder-empty').or(id('finder-failed')).first().waitFor()
    assert.equal(await id('select-state').inputValue(), 'world:SA')
    assert.equal(asked.length, 0)
    await id('select-state').selectOption('SA')
    await id('meeting-cache-age').getByText('na.org.au').waitFor()
    assert.equal(asked.length, 1)
    await ctx.close()
  },

  async 'a country with no list apps can read: says so, shows online meetings, and links to NA’s own finder'() {
    const { ctx, page, id, asked, rows, look } = await open({ zone: 'Europe/London', at: '2026-12-23T23:45:00Z', locale: 'en-GB' })
    await id('finder-online-only').getByText('NA in the United Kingdom doesn’t share a list apps can read yet.').waitFor()
    // Past midnight here, so it is on tomorrow's page.
    await id('meeting-day-1').click()
    await page.locator('[data-testid^="meeting-result-"]').first().waitFor()
    assert.match(await rows(), /12:15 AM Round the Clock In 30 min · Online · Wednesday 7:15 PM New York time/)
    assert.equal(await id('select-state').locator('option:checked').innerText(), 'United Kingdom')
    assert.equal(await id('link-finder-ukna').getAttribute('href'), 'https://meetings.ukna.org/')
    assert.deepEqual([regionsIn(asked), asked.length], [[], 0])
    await look('no-list')
    await ctx.close()
  },

  async 'near me works out the region on the phone, and no address carries where that is'() {
    const { ctx, page, id, asked, rows } = await open({ zone: 'America/Sao_Paulo', at: '2026-12-23T18:45:00-03:00', locale: 'pt-BR', setup: false, geolocation: { latitude: -23.56121, longitude: -46.65432 } })
    await id('button-use-location').click()
    await page.getByText('Grupo Amostra').first().waitFor()
    assert.match(await rows(), /7:00 PM Grupo Amostra In 15 min · São Paulo · 2 km/)
    assert.deepEqual(regionsIn(asked), ['48'])
    assert.doesNotMatch(asked.elsewhere.join(), /23\.5|46\.6/)
    await id('input-meeting-search').fill('goiania')
    await id('meetings-sentence').filter({ hasText: 'Seven meetings for “goiania”.' }).waitFor()
    await ctx.close()
  },

  async 'a region that doesn’t answer says so, and trying again brings it up'() {
    const mode = { is: 'down' }
    const { ctx, page, id } = await open({ zone: 'America/Phoenix', at: '2026-12-23T18:45:00-07:00', mode, setup: false })
    await id('finder-failed').getByText('The list isn’t answering.').waitFor()
    mode.is = 'ok'
    await id('button-retry-list').click()
    await page.getByText('Desert Kettle').first().waitFor()
    await ctx.close()
  },

  async 'in Australia, online also reaches the rest of the world, with a shared meeting shown once'() {
    const { ctx, page, id, asked, rows } = await open({ zone: 'Australia/Melbourne', at: '2026-12-23T18:45:00+11:00', locale: 'en-AU', setup: false })
    await id('meeting-cache-age').getByText('na.org.au').waitFor()
    assert.equal(asked.elsewhere.length, 0, 'nothing else is fetched until it is wanted')
    await id('button-online').click()
    await id('meeting-cache-age').getByText('Virtual NA').waitFor()
    await id('meeting-day-1').click()
    await page.getByText('Round the Clock').first().waitFor()
    assert.equal((await rows()).match(/Anywhere Online/g).length, 1)
    await ctx.close()
  },

  async 'every state of it reads and fits at 320 and 360, light and dark'() {
    await Promise.all([['America/Phoenix', 320, 640, 'light', 'meeting-cache-age'], ['America/Toronto', 320, 640, 'dark', 'finder-online-only'], ['Europe/London', 360, 740, 'light', 'finder-online-only']].map(async ([zone, width, height, colorScheme, ready]) => {
      const { ctx, id, look } = await open({ zone, width, height, colorScheme, at: '2026-12-23T18:45:00-07:00', setup: false })
      await id(ready).waitFor()
      await id('meeting-cache-age').waitFor()
      await look(`world-${zone.split('/')[1]}`)
      await ctx.close()
    }))
  },
}

let failures = 0
await Promise.all(Object.entries(CASES).map(async ([name, run]) => {
  try {
    await run()
    console.log(`PASS ${name}`)
  } catch (error) {
    failures++
    console.log(`FAIL ${name}: ${String(error.stack).slice(0, 1200)}`)
  }
}))
assert.deepEqual(problems, [])
assert.deepEqual(outside, [], 'nothing but the meeting lists left the phone')
assert.equal(failures, 0, `${failures} failed`)
await browser.close()
process.exit(0)
