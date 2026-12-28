// The app takes the colour of the member's newest keytag, or whatever they choose instead.
// Invented data only. The meeting list is answered here and every other origin is blocked.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { preview } from 'vite'
import { palette } from '../src/lib/palette.ts'
import { NA_MEETINGS, serveNaList } from './na-list.mjs'
import { dismissUnlocks } from './dismiss-unlocks.mjs'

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
// Wednesday 23 December 2026, 6:45 PM in Melbourne.
const EVENING = '2026-12-23T18:45:00+11:00'
// Clean since here: every keytag colour earned, black included.
const LONG = '2024-01-01'
const NINE = ['welcome', '30d', '60d', '90d', '6m', '9m', '1y', '18m', '2y']

const primary = (colour, scheme = 'dark', depth = 'soft', high = false) => palette(colour, depth, scheme, high).vars['--primary']

// RC_MOTION=no-preference runs every case with movement on.
const MOTION = process.env.RC_MOTION || 'reduce'

async function open({ width = 390, height = 844, at = EVENING, clean = LONG, theme = 'dark', motion = MOTION, transitions = true, touch = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: theme === 'light' ? 'light' : 'dark', reducedMotion: motion, timezoneId: 'Australia/Melbourne', locale: 'en-AU', serviceWorkers: 'block', hasTouch: touch, isMobile: touch })
  ctx.setDefaultTimeout(8000)
  // Parallel page loads can outlast the action timeout on CI.
  ctx.setDefaultNavigationTimeout(15_000)
  await ctx.addInitScript({ path: axePath })
  if (!transitions) await ctx.addInitScript(() => { document.startViewTransition = undefined })
  await ctx.addInitScript((first) => {
    if (!localStorage.getItem('theme')) localStorage.setItem('theme', first)
    // What the page wore as React first drew. Watched from the start: the app's script runs before DOMContentLoaded.
    const watch = new MutationObserver(() => {
      if (!document.querySelector('#root [data-testid]')) return
      window.paintAtMount = document.documentElement.style.getPropertyValue('--primary')
      watch.disconnect()
    })
    watch.observe(document, { childList: true, subtree: true })
    const begin = document.startViewTransition?.bind(document)
    window.waves = 0
    if (begin) document.startViewTransition = (change) => (window.waves++, begin(change))
  }, theme)
  await ctx.route('**/*', (route) => {
    const target = route.request().url()
    if (target.startsWith(url) && !target.startsWith(`${url}api/`)) return route.continue()
    outside.push(target)
    return route.abort()
  })
  await serveNaList(ctx, NA_MEETINGS, { is: 'ok' })
  const page = await ctx.newPage()
  await dismissUnlocks(page)
  page.on('pageerror', (error) => problems.push(error.message))
  await page.clock.install({ time: new Date(at) })
  const id = (key) => page.getByTestId(key)
  const worn = () => page.evaluate(() => ({
    source: document.documentElement.dataset.ink,
    primary: document.documentElement.style.getPropertyValue('--primary'),
    background: document.documentElement.style.getPropertyValue('--background'),
    bar: document.querySelector('meta[name=theme-color]').content,
    kept: localStorage.getItem('paint'),
  }))
  const until = async (check, what) => {
    for (let tries = 0; tries < 100; tries++) {
      if (await check()) return
      await new Promise((done) => setTimeout(done, 60))
    }
    assert.fail(`${what}: ${JSON.stringify(await worn()).slice(0, 300)}`)
  }
  const wears = (expected, what) => until(async () => (await worn()).primary === expected, what)
  const settled = () => page.evaluate(async () => {
    const moving = () => document.getAnimations().filter((move) => move.playState === 'running' && Number.isFinite(move.effect?.getComputedTiming().endTime))
    for (let rounds = 0; rounds < 20 && moving().length > 0; rounds++) await Promise.allSettled(moving().map((move) => move.finished))
  })
  const shot = async (name) => {
    if (out) await page.screenshot({ path: join(out, `${name}.png`) })
  }
  const look = async (name) => {
    await settled()
    const report = await page.evaluate(async () => {
      const audit = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
      const small = [...document.querySelectorAll('[data-testid=colour-chooser] :is(button,input)')]
        .filter((el) => el.getClientRects().length)
        .map((el) => [el.dataset.testid, Math.round(el.getBoundingClientRect().height)]).filter(([, tall]) => tall < 44)
      return { overflow: document.documentElement.scrollWidth - innerWidth, small, axe: audit.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html.slice(0, 160))]) }
    })
    assert.deepEqual(report, { overflow: 0, small: [], axe: [] }, `${name} ${width} ${theme}`)
    await shot(`${name}-${width}-${theme}`)
  }
  await page.goto(url)
  await id('input-name').fill('Demo')
  await id('input-clean-date').fill(clean)
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
  await id('nav-home').waitFor()
  const openColours = async () => {
    await page.goto(`${url}settings`)
    await id('button-colour').click()
    await id('colour-chooser').waitFor()
  }
  return { ctx, page, id, worn, wears, until, look, shot, settled, openColours, motion }
}

/** Text at twice the size still fits, the open sheet included. */
async function large(page, name) {
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'))
  await new Promise((done) => setTimeout(done, 300))
  if (out) await page.screenshot({ path: join(out, `big-${name.replaceAll(' ', '-')}.png`) })
  const over = await page.evaluate(() => {
    const boxes = [document.documentElement, ...document.querySelectorAll('[role=dialog], [role=dialog] > div')]
    const wide = boxes.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => `${el.tagName} ${el.dataset.testid ?? ''} ${el.scrollWidth - el.clientWidth}`)
    // Done stays on the screen, and what is above it has room to be scrolled through.
    const done = document.querySelector('[data-testid=button-colour-done]')?.getBoundingClientRect()
    if (done) {
      if (done.bottom > innerHeight + 1) wide.push(`Done is ${Math.round(done.bottom - innerHeight)}px off the bottom`)
      if (done.top < innerHeight * 0.6) wide.push(`the footer leaves too little room: Done starts at ${Math.round(done.top)}`)
    }
    const choices = document.querySelector('[data-testid=colour-choices]')
    if (choices && choices.clientHeight < 150) wide.push(`only ${choices.clientHeight}px left to choose in`)
    document.documentElement.style.fontSize = ''
    return wide
  })
  assert.deepEqual(over, [], `${name} at 200% text`)
}

const CASES = {
  async 'follows the newest keytag, holds one, takes a look or any colour, and is one tap from following again'() {
    const { ctx, page, id, worn, wears, look, shot, openColours } = await open()
    // The newest tag falls on the ring first; then the app is black, its colour.
    await wears(primary('2y'), 'the newest keytag')
    assert.equal((await worn()).source, 'keytag')
    await shot('home-following')
    await openColours()
    await id('colour-tag-30d').click()
    await wears(primary('30d'), 'held orange')
    assert.equal((await worn()).source, 'tag')
    await id('ink-jade').click()
    await wears(primary('jade'), 'the jade look')
    const marked = () => page.locator('[data-testid=colour-chooser] [data-chosen]').count()
    assert.equal(await marked(), 1, 'one look marked, nothing else')
    await id('colour-own').click()
    await id('colour-back').click()
    assert.equal(await marked(), 1, 'your own marked, nothing else')
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.testid), 'colour-own', 'focus comes back to the row')
    await id('colour-own').click()
    // The preview wears what the slider shows before the finger lifts; the app and the store wait.
    const previewed = () => id('colour-preview').evaluate((el) => el.style.getPropertyValue('--primary'))
    const [saved, seen] = [(await worn()).primary, await previewed()]
    await id('range-hue').evaluate((el) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String((Number(el.value) + 120) % 360))
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })
    assert.notEqual(await previewed(), seen, 'the preview follows')
    assert.equal((await worn()).primary, saved, 'nothing saved yet')
    await id('range-hue').dispatchEvent('pointercancel')
    await id('input-hex').fill('fdfde8')
    await id('input-hex').press('Enter')
    await wears(primary('#fdfde8'), 'a pale pick')
    await id('colour-note').getByText('very pale').waitFor()
    await id('input-hex').fill('zzz')
    await id('input-hex').press('Enter')
    await id('colour-note').getByText('six letters or numbers').waitFor()
    await id('input-hex').fill('#c2185b')
    await id('input-hex').press('Enter')
    await wears(primary('#c2185b'), 'a typed colour')
    // By keyboard: the hue moves and the app follows as the key lifts.
    const before = (await worn()).primary
    await id('range-hue').focus()
    for (let step = 0; step < 25; step++) await page.keyboard.press('ArrowRight')
    await page.waitForFunction((was) => document.documentElement.style.getPropertyValue('--primary') !== was, before)
    assert.match(await id('range-hue').getAttribute('aria-valuetext'), /^(red|orange|pink)$/)
    const flat = (await worn()).background
    await id('colour-back').click()
    await id('ink-depth-deep').click()
    await page.waitForFunction((was) => document.documentElement.style.getPropertyValue('--background') !== was, flat)
    await look('chooser-deep')
    await large(page, 'colour sheet')
    await id('ink-depth-none').click()
    await id('colour-follow').click()
    await wears(primary('2y', 'dark', 'none'), 'back to following')
    await ctx.close()
  },

  async 'yellow presses in true yellow and reads in ochre'() {
    const { ctx, page, id, wears, openColours } = await open({ theme: 'light' })
    await openColours()
    await id('colour-tag-9m').click()
    await wears(primary('9m', 'light'), 'yellow')
    await id('button-colour-done').click()
    await id('colour-sheet').waitFor({ state: 'hidden' })
    await id('nav-home').click()
    await id('clean-days').waitFor()
    // A background is behind Home, so the words are inked for it; the fill stays the same yellow.
    await page.getByTestId('backdrop').waitFor({ state: 'attached' })
    const { vars } = palette('9m', 'soft', 'light', false, true)
    const paint = (triple) => page.evaluate((value) => {
      const probe = document.body.appendChild(document.createElement('i'))
      probe.style.color = `hsl(${value})`
      const found = getComputedStyle(probe).color
      probe.remove()
      return found
    }, triple)
    const expectedYellow = await paint(vars['--primary'])
    // With a sliding mark behind the active tab, it may still be on its way there.
    let fill
    for (let tries = 0; tries < 50 && !fill?.filled; tries++) {
      fill = await id('nav-home').evaluate((el, expected) => {
        const own = getComputedStyle(el).backgroundColor
        const tab = el.getBoundingClientRect()
        const x = tab.left + tab.width / 2
        const y = tab.top + tab.height / 2
        const mark = document.querySelector('[data-testid="nav-mark"]')
        const style = mark && getComputedStyle(mark)
        const rect = mark?.getBoundingClientRect()
        const markFills = Boolean(style)
          && style.backgroundColor === expected
          && Number(style.opacity) > 0.9
          && style.display !== 'none'
          && style.visibility === 'visible'
          && rect.width > 0 && rect.height > 0
          && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
        return {
          filled: own === expected || markFills,
          own,
          mark: style && {
            background: style.backgroundColor,
            opacity: style.opacity,
            display: style.display,
            visibility: style.visibility,
            rect: [rect.left, rect.top, rect.right, rect.bottom].map(Math.round),
            centre: [x, y].map(Math.round),
          },
        }
      }, expectedYellow)
      if (!fill.filled) await new Promise((done) => setTimeout(done, 100))
    }
    assert.ok(fill.filled, `the tab is filled yellow: ${JSON.stringify(fill)}`)
    assert.equal(await id('clean-days').evaluate((el) => getComputedStyle(el).color), await paint(vars['--primary-text']), 'the number is ochre')
    assert.notEqual(vars['--primary'], vars['--primary-text'])
    await ctx.close()
  },

  async 'is still there after a reload, before React draws, with colours only kept'() {
    const { ctx, page, id, worn, wears, openColours } = await open()
    await openColours()
    await id('ink-ocean').click()
    await wears(primary('ocean'), 'ocean')
    await id('button-colour-done').click()
    await id('colour-sheet').waitFor({ state: 'hidden' })
    const { kept } = await worn()
    assert.ok(kept, 'the colours are kept')
    assert.doesNotMatch(`paint ${kept}`, /keytag|clean|sober|recovery|milestone|sponsor|meeting|ocean/i)
    await page.reload()
    await id('nav-home').waitFor()
    assert.equal(await page.evaluate(() => window.paintAtMount), primary('ocean'), 'worn before React drew')
    assert.equal((await worn()).source, 'ocean')
    assert.equal((await worn()).bar, palette('ocean', 'soft', 'dark', false).background)

    // The theme toggle, high contrast and the phone's own setting.
    await id('theme-light').click()
    await wears(primary('ocean', 'light'), 'light')
    await id('switch-high-contrast').click()
    await wears(primary('ocean', 'light', 'soft', true), 'high contrast')
    await id('switch-high-contrast').click()
    await id('theme-system').click()
    await page.emulateMedia({ colorScheme: 'dark' })
    await wears(primary('ocean'), 'the phone turned dark')
    await page.emulateMedia({ colorScheme: 'light' })
    await wears(primary('ocean', 'light'), 'and light again')

    // Nothing of it on a sponsor’s screen.
    await page.goto(`${url}sponsor`)
    await page.locator('#first-contact').waitFor({ state: 'detached' })
    assert.equal((await worn()).primary, '')
    assert.equal((await worn()).source, undefined)
    await ctx.close()
  },

  async 'a keytag earned while the app is open changes it, and a reset date is white without a word about it'() {
    const { ctx, page, id, wears, openColours } = await open({ at: '2026-12-23T23:58:00+11:00', clean: '2026-11-24', motion: 'reduce' })
    await wears(primary('welcome'), 'white to begin with')
    await page.clock.fastForward('03:00')
    await wears(primary('30d'), 'orange the moment it is earned')
    assert.equal(await page.evaluate(() => window.waves), 0, 'reduced motion is a plain cut')
    await page.goto(`${url}settings`)
    await id('button-edit-profile').click()
    await page.locator('input[type=date]').fill('2026-12-24')
    await page.getByRole('radio', { name: 'New start' }).click()
    await page.getByRole('button', { name: /save/i }).click()
    await wears(primary('welcome'), 'white again')
    await openColours()
    assert.doesNotMatch(await id('colour-chooser').innerText(), /reset|lost|start(ed)? again|back to/i)
    await ctx.close()
  },

  async 'without view transitions the colours ease across, and nothing is left switched on'() {
    const { ctx, page, id, wears, openColours } = await open({ motion: 'no-preference', transitions: false })
    await openColours()
    // Watched, not polled: it is only on for half a second.
    await page.evaluate(() => new MutationObserver(() => (window.faded ||= 'fade' in document.documentElement.dataset)).observe(document.documentElement, { attributes: true }))
    await id('ink-jade').click()
    await wears(primary('jade'), 'jade')
    await page.waitForFunction(() => window.faded)
    await page.clock.fastForward(600)
    await page.waitForFunction(() => !('fade' in document.documentElement.dataset))
    await ctx.close()
  },

  async 'the colour spreads as a wave, and a tap during it still lands'() {
    // The smallest phone is driven by touch, as a phone is.
    for (const [width, height, theme, touch] of [[390, 844, 'dark'], [390, 844, 'light'], [320, 640, 'dark', true]]) await waves({ width, height, theme, touch })
  },
  async 'during a colour change, a Talk tap lands once and a cancelled gesture never dials'() {
    for (const gesture of ['call', 'text', 'right-click', 'cancel', 'drag-back', 'scroll']) {
      const number = gesture === 'text' ? 'sms:' : 'tel:'
      const { ctx, page, id, wears, shot } = await open({ at: '2026-12-23T23:58:00+11:00', clean: '2026-11-24', motion: 'no-preference', touch: true })
      await wears(primary('welcome'), 'white to begin with')
      await id('keytag-pickup').getByText('white keytag').waitFor()
      // Noted, never dialled.
      await page.evaluate(() => {
        window.called = []
        document.addEventListener('click', (event) => {
          const href = event.target.closest('a')?.getAttribute('href') ?? ''
          if (!/^(tel|sms):/.test(href)) return
          event.preventDefault()
          window.called.push(href)
        }, true)
      })
      await id('nav-emergency').tap()
      await id('talk-add-name').fill('Sam')
      await id('talk-add-phone').fill('0400 000 000')
      await id('talk-add-save').tap()
      const link = page.locator(`#support-dialog a[href^="${number}0400"]`).first()
      await link.waitFor()
      // Midnight passes with the sheet open: a new keytag lands on the ring behind it, and its colour sets out.
      await pauseNextWave(page)
      await page.clock.fastForward('03:00')
      await seekWave(page, 300)
      const box = await link.boundingBox()
      const at = [box.x + box.width / 2, box.y + box.height / 2]
      // What a finger meets now is the picture of the page, not the link, so the app has to pass the tap on.
      assert.equal(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName, at), 'HTML')
      await shot(`wave-talk-${gesture}`)
      const tap = gesture === 'call' || gesture === 'text'
      if (tap) {
        await page.touchscreen.tap(...at)
        await page.waitForFunction(() => window.called.length > 0)
      } else if (gesture === 'right-click') {
        await page.mouse.click(...at, { button: 'right' })
      } else {
        await page.evaluate(([x, clientY, gesture]) => {
          const fire = (type, pointerId, clientX = x) => document.documentElement.dispatchEvent(new PointerEvent(type, {
            clientX, clientY, pointerId, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true,
          }))
          fire('pointerdown', 1)
          if (gesture === 'cancel') fire('pointercancel', 1)
          if (gesture === 'drag-back') fire('pointermove', 1, x + 60)
          fire('pointerup', gesture === 'cancel' ? 2 : 1)
          // The list moved before the frame that would pass the tap on.
          if (gesture === 'scroll') document.querySelector('#support-dialog').dispatchEvent(new Event('scroll'))
        }, [...at, gesture])
      }
      await page.waitForFunction(() => !document.documentElement.hasAttribute('data-wave'))
      await page.waitForTimeout(550)
      assert.deepEqual(await page.evaluate(() => window.called.map((href) => href.slice(0, 14))), tap ? [`${number}0400000000`] : [], gesture)
      assert.equal(await page.locator('#support-dialog').count(), 1, 'the sheet stays open')
      await ctx.close()
    }
  },
  async 'a tag earned on another page is not taken off again on coming Home'() {
    const { ctx, page, id, wears } = await open({ at: '2026-12-23T23:58:00+11:00', clean: '2026-11-24' })
    await wears(primary('welcome'), 'white to begin with')
    await id('nav-more').click()
    await page.clock.fastForward('03:00')
    await wears(primary('30d'), 'orange while away from Home')
    // Every colour it wears from here, the tag still waiting to drop.
    await page.evaluate(() => {
      window.seen = []
      new MutationObserver(() => window.seen.push(document.documentElement.style.getPropertyValue('--primary')))
        .observe(document.documentElement, { attributes: true, attributeFilter: ['style'] })
    })
    await id('nav-home').click()
    await id('keytag-pickup').getByText('orange keytag').waitFor()
    assert.deepEqual(await page.evaluate((orange) => window.seen.filter((worn) => worn !== orange), primary('30d')), [])
    await ctx.close()
  },

  async 'discreet mode is plain graphite with no trace, and deleting everything leaves no colour behind'() {
    const { ctx, page, id, worn, wears, until, openColours } = await open()
    await openColours()
    await id('ink-berry').click()
    await wears(primary('berry'), 'berry')
    await id('button-colour-done').click()
    await id('colour-sheet').waitFor({ state: 'hidden' })
    await id('switch-discreet-mode').click()
    await wears(primary('graphite'), 'plain graphite')
    assert.equal((await worn()).kept, null, 'nothing kept while discreet')
    assert.equal(await id('button-colour').count(), 0)
    await page.goto(url)
    await id('button-arrange-top').click()
    await id('arrange-home').waitFor()
    assert.equal(await id('colour-chooser').count(), 0)
    assert.doesNotMatch(await page.locator('body').innerText(), /keytag|colour/i)
    await page.keyboard.press('Escape')
    await page.goto(`${url}settings`)
    await id('switch-discreet-mode').click()
    await wears(primary('berry'), 'the choice was left alone')
    await id('button-reset-data').click()
    await id('button-reset-confirm').click()
    await until(async () => { const now = await worn(); return now.kept === null && now.primary === '' && now.source === undefined }, 'no colour left behind')
    await ctx.close()
  },

  async 'Home wears all nine keytag colours, light and dark, and reads at 320 and 390'() {
    const shots = []
    const chooser = []
    const sizes = [[390, 844, 'light'], [360, 640, 'light'], [320, 640, 'dark'], [360, 640, 'dark', true], [390, 844, 'dark']]
    const checkSize = async ([width, height, theme, touch]) => {
      const { ctx, page, id, wears, look, openColours } = await open({ width, height, theme, touch })
      const picture = (name) => chooser.push({ label: `${name} ${width} ${theme}`, file: join(out ?? '', `${name}-${width}-${theme}.png`) })
      await page.goto(`${url}settings`)
      await id('button-colour').scrollIntoViewIfNeeded()
      await look('settings')
      await id('button-colour').click()
      await id('colour-chooser').waitFor()
      await look('sheet')
      picture('sheet')
      await large(page, `choices ${width} ${theme}`)
      await id('colour-own').click()
      await id('input-hex').waitFor()
      await look('own')
      picture('own')
      for (const part of ['range-hue', 'range-strength']) {
        assert.ok((await id(part).boundingBox()).y > height / 2, `${part} is under the thumb at ${width}x${height}`)
      }
      await large(page, `own colour ${width} ${theme}`)
      await id('colour-back').click()
      await page.keyboard.press('Escape')
      await id('colour-sheet').waitFor({ state: 'hidden' })
      await openColours()
      await id('colour-follow').click()
      await id('button-colour-done').click()
      await id('colour-sheet').waitFor({ state: 'hidden' })
      // The new tag says its piece once; after that all nine are pictured on the same Home.
      await id('nav-home').click()
      await id('keyring').waitFor()
      await page.reload()
      await id('keyring').waitFor()
      for (const tag of NINE) {
        await openColours()
        await id(`colour-tag-${tag}`).click()
        await wears(primary(tag, theme), `${tag} ${theme}`)
        await id('button-colour-done').click()
        await id('colour-sheet').waitFor({ state: 'hidden' })
        await id('nav-home').click()
        await id('keyring').waitFor()
        await look(`home-${tag}`)
        if (width === 390) shots.push({ tag, theme, file: join(out ?? '', `home-${tag}-${width}-${theme}.png`) })
      }
      await large(page, `home ${width} ${theme}`)
      await id('button-arrange-top').click()
      await id('button-colour').scrollIntoViewIfNeeded()
      await look('arrange')
      await large(page, `arrange ${width} ${theme}`)
      await id('button-colour').click()
      await id('colour-chooser').waitFor()
      await look('arrange-colour')
      await id('button-colour-done').click()
      await id('colour-sheet').waitFor({ state: 'hidden' })
      assert.equal(await id('arrange-home').count(), 1, 'back in Arrange Home')
      await page.keyboard.press('Escape')
      for (const [path, ready] of [['garden', 'garden-count'], ['meetings', 'meetings-sentence'], ['more', 'nav-steps'], ['contacts', 'lure-people']]) {
        await page.goto(url + path)
        await id(ready).waitFor()
        await look(path)
      }
      await ctx.close()
    }
    const errors = []
    await Readable.from(sizes).forEach(async (size) => {
      try {
        await checkSize(size)
      } catch (error) {
        errors.push(error)
      }
    }, { concurrency: 3 })
    if (errors.length) throw errors[0]
    if (out) {
      const order = (item) => `${item.label.split(' ').slice(1).join(' ')} ${item.label}`
      await contactSheet('contact-sheet', 9, ['dark', 'light'].flatMap((theme) => NINE.map((tag) => shots.find((shot) => shot.tag === tag && shot.theme === theme))).map((shot) => ({ label: `${shot.tag} ${shot.theme}`, file: shot.file })))
      await contactSheet('contact-sheet-chooser', 5, chooser.sort((a, b) => a.label.split(' ')[0].localeCompare(b.label.split(' ')[0]) || order(a).localeCompare(order(b))))
    }
  },
}

// Pause only the next real wave at creation. A busy runner can miss its entire 900 ms.
function pauseNextWave(page) {
  return page.evaluate(() => {
    const root = document.documentElement
    const animate = root.animate
    root.animate = function (...args) {
      const move = animate.apply(this, args)
      if (move.effect?.pseudoElement === '::view-transition-new(root)') {
        delete root.animate
        move.pause()
      }
      return move
    }
  })
}

function seekWave(page, time) {
  return page.waitForFunction((time) => {
    const wave = document.getAnimations().find((move) => move.effect?.pseudoElement === '::view-transition-new(root)')
    if (wave?.playState !== 'paused') return false
    wave.currentTime = time
    return wave.currentTime === time
  }, time, { polling: 20 })
}

/** The wave from the ring as a tag catches, then from the finger, with taps made while it is held part way. */
async function waves(size) {
  const { width, theme, touch } = size
  const { ctx, page, id, worn, wears, shot, openColours } = await open({ ...size, at: '2026-12-23T23:58:00+11:00', clean: '2026-11-24', motion: 'no-preference' })
    await wears(primary('welcome', theme), 'white to begin with')
    const tap = (x, y) => (touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
    // From the ring, as the new tag catches.
    await id('keytag-pickup').getByText('white keytag').waitFor()
    await pauseNextWave(page)
    await page.clock.fastForward('03:00')
    for (const time of [180, 420, 660]) {
      await seekWave(page, time)
      await shot(`wave-ring-${time}-${width}-${theme}`)
    }
    await page.evaluate(() => document.getAnimations().find((move) => move.effect?.pseudoElement === '::view-transition-new(root)')?.finish())
    await wears(primary('30d', theme), 'orange')
    await page.waitForFunction(() => !('wave' in document.documentElement.dataset))

    // From the finger. With the wave held part way, the next tap must reach what is under it and leave the sheet open.
    await openColours()
    await id('ink-berry').scrollIntoViewIfNeeded()
    await new Promise((done) => setTimeout(done, 600))
    const jade = await id('ink-jade').boundingBox()
    await pauseNextWave(page)
    await tap(jade.x + jade.width / 2, jade.y + jade.height / 2)
    await seekWave(page, 300)
    await shot(`wave-finger-${width}-${theme}`)
    const berry = await id('ink-berry').boundingBox()
    await tap(berry.x + berry.width / 2, berry.y + berry.height / 2)
    await wears(primary('berry', theme), 'the second tap landed')
    assert.equal((await worn()).source, 'berry')
    assert.equal(await id('colour-sheet').count(), 1)

    // And Talk is never behind it.
    await id('button-colour-done').click()
    await id('colour-sheet').waitFor({ state: 'hidden' })
    await openColours()
    await new Promise((done) => setTimeout(done, 600))
    await pauseNextWave(page)
    await id('ink-ocean').click()
    await seekWave(page, 200)
    await page.keyboard.press('Escape')
    await id('colour-sheet').waitFor({ state: 'hidden' })
    // A real tap at Talk, with the wave still held: a locator click would wait for the wave to end.
    const talk = await id('nav-emergency').boundingBox()
    await tap(talk.x + talk.width / 2, talk.y + talk.height / 2)
    await page.locator('[data-talk-heading]').waitFor()
    await ctx.close()
}

/** Screens side by side on one page, to be looked at together. */
async function contactSheet(name, across, shots) {
  const page = await browser.newPage({ viewport: { width: 1800, height: 900 } })
  const cells = shots.map(({ label, file }) => `<figure><img src="data:image/png;base64,${readFileSync(file).toString('base64')}"><figcaption>${label}</figcaption></figure>`)
  await page.setContent(`<style>body{margin:0;padding:12px;background:#777;display:grid;grid-template-columns:repeat(${across},1fr);gap:8px;align-items:start;font:13px system-ui}figure{margin:0}img{width:100%;display:block}</style>${cells.join('')}`)
  await page.screenshot({ path: join(out, `${name}.png`), fullPage: true })
  await page.close()
}

let failures = 0
// The runner already runs two suites. Starting every phone at once starves taps on CI.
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
assert.deepEqual(outside, [], 'nothing but the meeting list left the phone')
assert.equal(failures, 0, `${failures} failed`)
await browser.close()
process.exit(0)
