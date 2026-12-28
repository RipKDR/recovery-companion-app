// The avatar and its keepsakes: choosing, saving, what is found and when, and that it stays found and stays private.
// Synthetic data in a throwaway browser profile. Nothing is requested outside the local preview.
import { serveNaList } from './na-list.mjs'
import { openStep } from './open-step.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { createServer, preview } from 'vite'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const SHOTS = process.env.RC_SCREENSHOTS

// ---- rules that need no browser
const dev = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error' })
try {
  const { keepsakesReached, toggleWearing, KEEPSAKES } = await dev.ssrLoadModule('/src/components/avatar/keepsakes.ts')
  const { PARTS, DEFAULT_AVATAR, resolve, readLook } = await dev.ssrLoadModule('/src/components/avatar/catalogue.ts')
  const clean = '2026-01-01T00:00:00.000Z'
  const none = { profile: { cleanDate: clean }, meetings: [], fellowshipContacts: {}, stepAnswers: {}, stepBooks: {} }
  const at = (days, extra = {}) => keepsakesReached({ ...none, ...extra }, new Date(Date.parse(clean) + days * 86_400_000))
  assert.deepEqual(at(0), ['pin'])
  assert.deepEqual(at(29.5), ['pin'])
  assert.deepEqual(at(30), ['pin', 'scarf'])
  assert.deepEqual(at(89.5), ['pin', 'scarf'])
  assert.deepEqual(at(90), ['pin', 'scarf', 'beanie'])
  assert.deepEqual(at(364.5), ['pin', 'scarf', 'beanie'])
  assert.deepEqual(at(366), ['pin', 'scarf', 'beanie', 'jacket'])
  assert.deepEqual(at(9000).filter((id) => ['pin', 'scarf', 'beanie', 'jacket'].includes(id)).length, 4)
  assert.deepEqual(at(0, { profile: undefined }), [])
  assert.deepEqual(at(0, { profile: { cleanDate: '2999-01-01T00:00:00.000Z' } }), [], 'a future clean date finds nothing')
  assert.deepEqual(at(0, { meetings: [{ id: 'a', date: '' }] }), ['pin'], 'a starred listing is not a meeting attended')
  assert.deepEqual(at(0, { meetings: [{ id: 'a', date: '2026-01-01' }] }), ['pin', 'tote'])
  assert.deepEqual(at(0, { stepAnswers: { a: { answer: '  ' } } }), ['pin'])
  assert.deepEqual(at(0, { stepAnswers: { a: { answer: 'x' } }, fellowshipContacts: { a: {} } }), ['pin', 'notebook', 'sprig'])
  assert.deepEqual(at(0, { stepBooks: { old: { answers: { a: { answer: 'x' } } } } }), ['pin', 'notebook'], 'an answer in an earlier book still counts')
  assert.deepEqual(toggleWearing(['tote', 'scarf'], 'notebook'), ['scarf', 'notebook'], 'one thing in the hand')
  assert.deepEqual(toggleWearing(['tote', 'scarf'], 'tote'), ['scarf'])
  assert.deepEqual(toggleWearing(['from-a-later-version'], 'pin'), ['from-a-later-version', 'pin'])
  // Everything that could be chosen before is still a choice, under the same name.
  const BEFORE = {
    skin: 'umber walnut chestnut honey olive sand rose chalk', hair: 'crop curls none long chin headscarf round braids tied turban',
    hairColour: 'black brown copper straw grey white plum teal', face: 'calm smile level resting aside', glasses: 'none round square',
    facialHair: 'none stubble moustache beard', clothing: 'hoodie tee shirt knit', clothingColour: 'graphite oxblood forest navy tan plum oat',
  }
  for (const [part, ids] of Object.entries(BEFORE)) for (const id of ids.split(' ')) assert.equal(resolve({ [part]: id })[part], id, `${part} ${id} is still there`)
  for (const [part, options] of Object.entries(PARTS)) {
    assert.equal(new Set(options.map(({ id }) => id)).size, options.length, part)
    assert.ok(options.some(({ id }) => id === resolve({ [part]: 'from-a-later-version' })[part]), `${part}: an unknown one falls back`)
  }
  const { drawPerson, drawStill } = await dev.ssrLoadModule('/src/components/avatar/art.ts')
  for (const [part, options] of Object.entries(PARTS)) {
    // Dressed so that each part can be seen.
    const base = resolve({ hair: part === 'wrap' ? 'headscarf' : part === 'neck' ? 'crop' : 'chin', clothing: 'tee', glasses: part === 'frames' ? 'round' : 'none', hairColour: 'black' })
    const drawn = options.map(({ id }) => drawStill({ ...base, [part]: id }, { id: 'x' }))
    assert.equal(new Set(drawn).size, options.length, `every ${part} is drawn differently`)
  }
  // What a stranger's note says about how they look is only ever a name from the lists.
  assert.equal(readLook({ hair: '"><script>' })?.hair === '"><script>', false)
  assert.doesNotMatch(JSON.stringify(drawPerson({ ...DEFAULT_AVATAR, hair: '<b>', clothing: '<b>', skin: '<b>' }, { id: 'x', patches: [{ initials: '<b>' }] })), /<b>/)
  for (const junk of [undefined, null, 5, 'crop', [], {}]) assert.equal(readLook(junk), undefined)

  const { friendsFrom } = await dev.ssrLoadModule('/src/components/avatar/friends.ts')
  const voice = (id, day, extra) => ({ [id]: { id, from: 'Sam', contactId: 'c', receivedAtISO: `2026-01-0${day}T00:00:00.000Z`, ...extra } })
  const first = { ...resolve({ hair: 'curls' }) }
  const second = { ...resolve({ hair: 'long' }) }
  const both = { ...voice('b', 2, { look: second }), ...voice('a', 1, { look: first }), ...voice('n', 3), ...voice('k', 1, { contactId: undefined, from: 'Kim' }) }
  const [sam, kim] = friendsFrom(both)
  assert.deepEqual([sam.look, sam.looks.length, sam.notes.map(({ id }) => id).join(), kim.look, kim.name], [first, 2, 'n,b,a', undefined, 'Kim'], 'one patch each; a later look does not replace the first by itself')
  assert.equal(friendsFrom({ ...both, ...voice('b', 2, { look: second, lookKeptAtISO: '2026-02-01T00:00:00.000Z' }) })[0].look, second, 'the member chose the newer one')
  assert.equal(friendsFrom(voice('b', 2, { look: second }))[0].look, second, 'with the first voice gone, so is its look')
  const third = { ...both, ...voice('b', 2, { look: second, lookKeptAtISO: '2026-02-01' }), ...voice('a', 1, { look: first, lookKeptAtISO: '2026-02-02' }), ...voice('d', 4, { look: first, lookKeptAtISO: '2026-02-02' }) }
  delete third.a
  assert.deepEqual(friendsFrom(third).find(({ key }) => key === 'c').look, first, 'the chosen look stays while any voice still has it')
  assert.equal(friendsFrom({}).length, 0)

  const { beltTags } = await dev.ssrLoadModule('/src/components/avatar/belt.ts')
  const belt = (cleanDate, seeds = {}) => beltTags(cleanDate, seeds, new Date('2026-06-15T00:00:00.000Z')).map(({ id }) => id).join()
  assert.equal(belt('2026-06-14T00:00:00.000Z', { welcome: 'x', '30d': 'x', '1y': 'x', '18m': 'x', '2y': 'x' }), 'welcome,30d,1y,18m,2y', 'a new clean date takes none off')
  assert.equal(belt('2016-01-01T00:00:00.000Z', { junk: 'x' }), 'welcome,30d,60d,90d,6m,9m,1y,18m,8y,9y,10y')
  assert.equal(belt(undefined), '')
  assert.equal(DEFAULT_AVATAR.wearing.length, 0)
  const said = JSON.stringify(KEEPSAKES).toLowerCase()
  assert.doesNotMatch(said, /streak|points|level|unlock|crisis|craving|relapse|reward/)
  console.log('PASS what is found and when; one thing in each place; unknown parts fall back; friends and the belt')
} finally {
  await dev.close()
}

// ---- in the app
const axePath = require.resolve('axe-core/axe.min.js')
const headers = Object.fromEntries(
  JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).headers.flatMap((entry) => entry.headers.map((header) => [header.key.toLowerCase(), header.value])),
)
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const server = await preview({ preview: { host: '127.0.0.1', port: 0, headers } })
const url = server.resolvedUrls.local[0]
const outside = []
const problems = []

async function open({ width = 360, height = 740, cleanDate = '2024-01-01', theme = 'dark', reducedMotion = 'reduce', at } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion, colorScheme: theme, timezoneId: 'Australia/Melbourne', isMobile: true, hasTouch: true })
  context.setDefaultTimeout(9000)
  await context.addInitScript((theme) => {
    localStorage.setItem('theme', theme)
    window.csp = []
    window.writes = 0
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (...args) {
      window.writes++
      return put.apply(this, args)
    }
    document.addEventListener('securitypolicyviolation', (event) => window.csp.push(event.violatedDirective))
  }, theme)
  await context.addInitScript({ path: axePath })
  await context.route('**/*', (route) => {
    const target = route.request().url()
    if (target.startsWith(url) && !target.startsWith(`${url}api/`)) return route.continue()
    outside.push(target)
    return route.abort()
  })
  await serveNaList(context)
  const page = await context.newPage()
  if (at) await page.clock.install({ time: new Date(at) })
  page.on('pageerror', (error) => problems.push(error.message))
  const id = (key) => page.getByTestId(key)
  const state = () => page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('keyval-store')
    request.onerror = reject
    request.onsuccess = () => {
      const get = request.result.transaction('keyval').objectStore('keyval').get('recovery-companion-storage')
      get.onsuccess = () => { request.result.close(); resolve(JSON.parse(get.result).state) }
      get.onerror = reject
    }
  }))
  const until = async (check, what) => {
    for (let i = 0; i < 80; i++) {
      if (await check(await state())) return
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    assert.fail(what)
  }
  const audit = async (name) => {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(250)
    const seen = await page.evaluate(async () => {
      const result = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
      const small = [...document.querySelectorAll('main a, main button, [role=radio], [role=tab], button[aria-pressed]')].filter((el) => el.checkVisibility() && el.getClientRects().length && !el.closest('.sr-only') && !el.classList.contains('sr-only'))
        .map((el) => [el.dataset.testid || el.innerText, el.getBoundingClientRect()]).filter(([, box]) => box.height < 43.9 || box.width < 43.9).map(([label, box]) => `${label} ${Math.round(box.width)}x${Math.round(box.height)}`)
      return { axe: result.violations.map((v) => [v.id, v.nodes.map((n) => n.target.join(' ')).slice(0, 4)]), overflow: document.documentElement.scrollWidth - innerWidth, csp: window.csp, small }
    })
    assert.deepEqual(seen, { axe: [], overflow: 0, csp: [], small: [] }, name)
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false, animations: 'disabled' })
  }
  await page.goto(url)
  await id('input-name').fill('Test')
  await id('input-clean-date').fill(cleanDate)
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
  await id('nav-home').waitFor()
  return { context, page, id, state, until, audit }
}

try {
  {
    const { context, page, id, until, audit } = await open()
    await until((s) => ['pin', 'scarf', 'beanie', 'jacket'].every((key) => s.keepsakes[key]), 'keepsakes for time already clean')
    assert.equal(await page.getByRole('dialog').count(), 0, 'nothing announces itself')
    assert.equal(await id('home-avatar').count(), 0, 'not on Home until asked')
    await id('nav-more').click()
    await id('more-avatar').filter({ hasText: 'and a drawer of keepsakes' }).click()
    await id('avatar-skin').waitFor()
    assert.doesNotMatch(await id('avatar-drawer').innerText(), /New here/, 'on a first visit nothing is marked new')
    await until((s) => s.avatar === undefined, 'nothing is saved by looking')

    // Radio groups work from the keyboard, and each choice shows on the figure and saves.
    await id('avatar-tab-hair').click()
    await id('avatar-hair-crop').focus()
    // Held as long as a real key press: Radix chooses on focus while the arrow is still down.
    await page.keyboard.press('ArrowRight', { delay: 80 })
    await until((s) => s.avatar?.hair === 'fade', 'arrow key chooses the next hair')
    await id('avatar-hair-braids').click()
    // The colours sit under fourteen pictures, so a button jumps to them.
    await id('button-hair-colours').click()
    await page.waitForFunction(() => document.activeElement?.closest('[data-testid="avatar-hairColour"]'))
    await page.waitForFunction(() => document.activeElement.getBoundingClientRect().bottom < innerHeight)
    await id('avatar-hairColour-copper').click()
    await page.getByRole('tab', { name: 'Hair' }).focus()
    await page.keyboard.press('ArrowRight')
    await id('avatar-face-smile').click()
    await id('avatar-facialHair-stubble').click()
    await id('avatar-tab-extras').click()
    await id('avatar-glasses-round').click()
    await id('avatar-freckles').click()
    await id('avatar-lashes').click()
    await id('avatar-lashes').click()
    await id('avatar-tab-body').click()
    await id('avatar-skin-umber').click()
    await id('avatar-build-broad').click()
    await id('avatar-tab-clothes').click()
    await id('avatar-clothing-shirt').click()
    await id('avatar-clothingColour-oat').click()
    await id('keepsake-scarf').click()
    await id('keepsake-pin').click()
    assert.equal(await id('keepsake-pin').getAttribute('aria-pressed'), 'true')
    const chosen = { hair: 'braids', hairColour: 'copper', face: 'smile', glasses: 'round', facialHair: 'stubble', freckles: 'freckles', lashes: 'none', skin: 'umber', build: 'broad', clothing: 'shirt', clothingColour: 'oat', wearing: ['scarf', 'pin'] }
    await until((s) => Object.entries(chosen).every(([key, value]) => JSON.stringify(s.avatar[key]) === JSON.stringify(value)), 'every choice saved')
    assert.ok(await page.getByRole('img', { name: 'Your avatar: braids in copper, stubble, round glasses, shirt in oat, enamel pin, wool scarf. On your belt: Welcome, 30 days, 60 days, 90 days, 6 months, 9 months, 1 year, 18 months, 2 years' }).isVisible())

    // One thing at a time in the hand, and it says what went back.
    await page.goto(`${url}meetings`)
    await id('button-add-meeting').click()
    await id('input-meeting-name').fill('Synthetic Group')
    await id('button-save-meeting').click()
    await until((s) => s.keepsakes.tote, 'a first logged meeting finds the tote')
    await page.goto(`${url}steps`)
    await openStep(page)
    await page.locator('textarea[data-testid^=answer-]').first().fill('Synthetic answer')
    await until((s) => s.keepsakes.notebook, 'a first step answer finds the notebook')
    await id('button-back').click()
    await id('book-contents').waitFor()
    await id('button-close-book').click()
    await id('shelf').waitFor()
    await id('nav-more').click()
    await id('more-avatar').filter({ hasText: 'Something new in the drawer' }).click()
    assert.match(await id('keepsake-tote').innerText(), /New here/)
    assert.doesNotMatch(await id('keepsake-scarf').innerText(), /New here/)
    await id('keepsake-tote').click()
    await id('keepsake-notebook').click()
    await page.getByRole('status').filter({ hasText: 'Notebook on, canvas tote back in the drawer' }).waitFor({ state: 'attached' })
    await until((s) => s.avatar.wearing.join() === 'scarf,pin,notebook', 'the notebook takes the place of the tote')
    // A wrap leaves no room for the beanie, and says so.
    await id('keepsake-beanie').click()
    await id('avatar-tab-hair').click()
    await id('avatar-hair-headscarf').click()
    await id('keepsake-beanie').filter({ hasText: 'Waiting while you wear a wrap' }).waitFor()
    assert.ok(await page.getByRole('img', { name: /^Your avatar: headscarf in forest(?!.*beanie)/ }).isVisible())
    await id('avatar-hair-round').click()

    // Home, only when asked for.
    await id('switch-avatar-home').click()
    await until((s) => s.settings.avatarOnHome === true, 'Home choice saved')
    // The first meeting and step answer are announced once, on this return to Home.
    await id('nav-home').click()
    await id('unlock-not-now').click()
    for (const cover of ['keyring', 'pocket', 'today']) {
      await id('nav-home').click()
      await id('button-arrange-top').click()
      await id(`cover-${cover}`).click()
      await id('button-arrange-done').click()
      await id('arrange-home').waitFor({ state: 'hidden' })
      const clear = await page.evaluate(() => {
        const box = document.querySelector('[data-testid=home-avatar]').getBoundingClientRect()
        return [...document.querySelectorAll('[data-testid=clean-days],[data-testid=today-cover],[data-testid=button-arrange-top],[data-testid=pocket-tags],[data-testid=button-keytags]')].every((el) => {
          const other = el.getBoundingClientRect()
          return other.left >= box.right || other.right <= box.left || other.top >= box.bottom || other.bottom <= box.top
        })
      })
      assert.ok(clear, `${cover}: the avatar covers nothing`)
      await audit(`home-${cover}-360-dark`)
    }

    // A new clean date takes nothing away, and nothing is said about it.
    await page.goto(`${url}settings`)
    await id('button-edit-profile').click()
    await page.locator('input[type=date]').fill(new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Melbourne' }).format(new Date()))
    await page.getByRole('radio', { name: 'New start' }).click()
    await page.getByRole('button', { name: /save/i }).click()
    await until((s) => Date.now() - Date.parse(s.profile.cleanDate) < 90_000_000, 'new clean date saved')
    await page.goto(`${url}avatar`)
    await id('avatar-drawer').waitFor()
    for (const key of ['pin', 'tote', 'notebook', 'scarf', 'beanie', 'jacket']) assert.equal(await id(`keepsake-${key}`).count(), 1, `${key} is still in the drawer`)
    assert.equal(await id('keepsake-sprig').count(), 0)
    assert.doesNotMatch(await page.locator('body').innerText(), /streak|unlock|lost|reset|to go|%/i)
    await until((s) => s.avatar.wearing.includes('scarf'), 'still wearing the scarf')
    assert.ok(await page.getByRole('img', { name: /On your belt: Welcome, 30 days, .*2 years/ }).isVisible(), 'every keytag is still on the belt')

    // Offline it all still opens.
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 12000 })
    await context.setOffline(true)
    await page.reload()
    await id('avatar-tab-hair').click()
    await id('avatar-hair-tied').click()
    await until((s) => s.avatar.hair === 'tied', 'saves offline')
    await context.setOffline(false)

    // Discreet mode: gone from Home, quiet in More, and nothing on the belt.
    await page.goto(`${url}settings`)
    await id('switch-discreet-mode').click()
    await until((s) => s.settings.discreetMode, 'discreet saved')
    await page.goto(`${url}avatar`)
    await id('person').waitFor()
    assert.equal(await page.getByRole('img', { name: /belt/ }).count(), 0)
    assert.equal(await id('avatar-friends').count(), 0)
    await id('nav-home').click()
    await id('keyring').waitFor()
    assert.equal(await id('home-avatar').count(), 0)
    await id('nav-emergency').click()
    await page.locator('[data-talk-heading]').waitFor()
    assert.equal(await id('figure').count(), 0)
    console.log('PASS choose by touch and keyboard, saved, found once and kept after a new clean date, offline, hidden when discreet')
    await context.close()
  }

  {
    const { context, page, id, until } = await open({ cleanDate: '2026-11-25', at: '2026-12-24T10:00:00+11:00' })
    await until((s) => s.keepsakes.pin && !s.keepsakes.scarf, '29 days')
    await id('nav-more').click()
    await id('more-avatar').click()
    await until((s) => s.keepsakes.pin.seenAtISO, 'the first visit is remembered')
    await page.goto(`${url}settings`)
    await id('switch-discreet-mode').click()
    await until((s) => s.settings.discreetMode, 'discreet saved')
    await id('nav-more').click()
    await page.clock.runFor(15 * 3600_000)
    await until((s) => s.keepsakes.scarf, 'the scarf arrives on day 30 with the app left open')
    assert.equal(await page.getByRole('dialog').count(), 0)
    assert.equal(await page.locator('.toast-viewport > *').count(), 0)
    // With nothing found, nothing is written: an idle window must not put its old copy over what another one saved.
    await page.evaluate(() => { window.writes = 0 })
    await page.clock.runFor(10 * 60_000)
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await page.clock.runFor(60_000)
    assert.equal(await page.evaluate(() => window.writes), 0, 'no writes while idle')
    // Discreet mode says nothing of the scarf, and a visit then does not use up the news.
    assert.doesNotMatch(await id('more-avatar').innerText(), /new/i)
    await id('more-avatar').click()
    await id('keepsake-scarf').waitFor()
    assert.doesNotMatch(await id('avatar-drawer').innerText(), /New here/)
    await page.goto(`${url}settings`)
    await id('switch-discreet-mode').click()
    await until((s) => !s.settings.discreetMode, 'discreet off')
    await id('nav-more').click()
    await id('more-avatar').filter({ hasText: 'Something new in the drawer' }).click()
    await id('keepsake-scarf').filter({ hasText: 'New here' }).waitFor()
    await until((s) => s.keepsakes.scarf.seenAtISO, 'seen now')
    // Looking again writes nothing either.
    await id('nav-more').click()
    await page.evaluate(() => { window.writes = 0 })
    await id('more-avatar').click()
    await id('avatar-drawer').waitFor()
    await page.clock.runFor(2 * 60_000)
    assert.equal(await page.evaluate(() => window.writes), 0, 'no writes for looking')
    console.log('PASS a keepsake arrives quietly on its day, stays quiet when discreet, and idle time writes nothing')
    await context.close()
  }

  for (const [width, height, theme] of [[320, 680, 'dark'], [360, 740, 'light'], [390, 844, 'light'], [390, 844, 'dark'], [740, 360, 'dark']]) {
    const { context, page, id, until, audit } = await open({ width, height, theme })
    await until((s) => s.keepsakes.jacket, 'drawer filled')
    await page.goto(`${url}avatar`)
    await id('avatar-skin').waitFor()
    await audit(`avatar-body-${width}-${theme}`)
    for (const tab of ['hair', 'face', 'extras', 'clothes']) {
      await id(`avatar-tab-${tab}`).click()
      await audit(`avatar-${tab}-${width}-${theme}`)
    }
    for (const key of ['jacket', 'scarf', 'beanie', 'pin']) await id(`keepsake-${key}`).click()
    await id('keepsake-jacket').scrollIntoViewIfNeeded()
    await audit(`avatar-drawer-${width}-${theme}`)
    // Going back up by keyboard, nothing focused is left behind the figure that stays in view (WCAG 2.4.11).
    await id('switch-avatar-home').focus()
    let stops = 0
    for (; stops < 20; stops++) {
      await page.keyboard.press('Shift+Tab', { delay: 30 })
      await page.waitForTimeout(80)
      const stop = await page.evaluate(() => {
        const el = document.activeElement
        const figure = document.querySelector('[data-sticky-figure]')
        if (!figure.parentElement.contains(el)) return null
        const box = el.getBoundingClientRect()
        const edge = getComputedStyle(figure).position === 'sticky' ? figure.getBoundingClientRect().bottom : 0
        // A whole tab panel is taller than the space: some of it showing is enough.
        return { name: el.dataset.testid || el.getAttribute('role'), hidden: box.height > 200 ? box.bottom <= edge : box.top < edge - 1 }
      })
      if (!stop) break
      assert.equal(stop.hidden, false, `${width}x${height}: ${stop.name} is behind the figure`)
    }
    assert.ok(stops >= 6, `walked back through the page (${stops})`)
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    await page.evaluate(() => scrollTo(0, 0))
    await audit(`avatar-200pc-${width}-${theme}`)
    console.log(`PASS ${width}x${height} ${theme}: axe A/AA, targets, no overflow, 200% text`)
    await context.close()
  }
  assert.deepEqual(outside, [])
  assert.deepEqual(problems, [])
} finally {
  await browser.close()
  await server.close()
}
