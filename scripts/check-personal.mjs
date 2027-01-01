// Reminders, check-ins after a hard day, and what the member makes their own: keytags, Home, first lines, their code.
// Synthetic data in a throwaway browser profile. Nothing is called, sent or requested outside the local preview.
import { serveNaList } from './na-list.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer, preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const SHOTS = process.env.RC_SCREENSHOTS

// ---- rules that need no browser
const dev = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error' })
try {
  const { buildNotifications, inQuietHours, toMinutes } = await dev.ssrLoadModule('/src/components/settings/notification-manager.ts')
  const { createDefaultSettings } = await dev.ssrLoadModule('/src/store/state.ts')
  const settings = {
    ...createDefaultSettings().notifications,
    enabled: true,
    morningCheckIn: { enabled: true, time: '' },
    eveningReflection: { enabled: true, time: '20:30' },
    quietHours: { enabled: false, start: '22:00', end: '07:00' },
  }
  const meeting = { id: 'm1', name: 'Test', dayOfWeek: 0, time: '00:30', reminderEnabled: true, reminderMinutesBefore: 60 }
  const planned = buildNotifications({ settings, meetings: [meeting, { ...meeting, id: 'm2', time: '' }], discreet: false })
  assert.equal(planned.length, 2)
  // An exact alarm sends Android 12+ to its settings screen and schedules nothing.
  assert.ok(planned.every((notification) => notification.isExactNotification === false))
  assert.deepEqual(planned[0].schedule.on, { hour: 20, minute: 30 })
  assert.deepEqual(planned[1].schedule.on, { weekday: 7, hour: 23, minute: 30 })
  assert.equal(planned[0].extra.route, '/?checkin=evening')
  assert.equal(toMinutes('24:00'), null)
  const midday = { ...settings, middayPulseCheck: { enabled: true, time: '13:15' } }
  const checkIns = buildNotifications({ settings: midday, meetings: [], discreet: true })
  assert.deepEqual(checkIns.map((item) => item.extra.route), ['/?checkin=midday', '/?checkin=evening'])
  assert.deepEqual(checkIns[0].schedule.on, { hour: 13, minute: 15 })
  assert.equal(checkIns[0].title, 'Reminder')
  const paused = { ...midday, quietHours: { enabled: true, start: '', end: '07:00' } }
  assert.equal(buildNotifications({ settings: paused, meetings: [], discreet: false }).length, 0)
  assert.equal(buildNotifications({ settings, meetings: [{ ...meeting, reminderMinutesBefore: Infinity }], discreet: false }).length, 1)
  assert.equal(inQuietHours('23:00', { enabled: true, start: '22:00', end: '07:00' }), true)
  const { middayReminderOn } = await dev.ssrLoadModule('/src/components/settings/notification-manager.ts')
  assert.equal(middayReminderOn(midday), true, 'a real midday reminder makes midday now')
  assert.equal(middayReminderOn({ ...midday, enabled: false }), false, 'master off means midday stays optional')
  assert.equal(middayReminderOn({ ...midday, quietHours: { enabled: true, start: '12:00', end: '14:00' } }), false, 'quiet hours silence it')
  assert.equal(middayReminderOn({ ...midday, middayPulseCheck: { enabled: true, time: '' } }), false, 'an empty time never fires')
  const hidden = JSON.stringify(buildNotifications({ settings, meetings: [meeting], discreet: true }).map(({ title, body }) => [title, body]))
  assert.doesNotMatch(hidden, /meeting|reflection|Test/i)
  console.log('PASS a cleared time skips only its own reminder; discreet reminders say nothing')

  const { homeLayout, moveSection, applyPreset } = await dev.ssrLoadModule('/src/components/home/home-layout.ts')
  assert.deepEqual(homeLayout([{ id: 'steps', shown: true }, { id: 'steps' }, { id: 'gone' }, null]).map(({ id }) => id), ['steps', 'words', 'meetings', 'people', 'jft', 'garden', 'today'])
  assert.equal(homeLayout('broken').length, 7)
  assert.equal(moveSection(homeLayout(), 'words', -1)[0].id, 'words')
  assert.equal(applyPreset(homeLayout(), ['people']).filter(({ shown }) => shown).length, 1)
  const { oneToCall } = await dev.ssrLoadModule('/src/components/home/one-to-call.ts')
  const people = ['a', 'b', 'c'].map((id) => ({ id, name: id, phone: '0400 000 000' }))
  assert.equal(oneToCall([], '2026-12-24'), null)
  assert.equal(oneToCall([{ id: 'x', name: 'x', phone: '' }], '2026-12-24'), null)
  assert.equal(new Set(['24', '25', '26'].map((day) => oneToCall(people, `2026-12-${day}`).id)).size, 3)
  const { inOrder, toCall, callName } = await dev.ssrLoadModule('/src/lib/people.ts')
  const known = Object.fromEntries([
    ['old', 'Ash One', '0400 000 001', 'friend'],
    ['new', 'Ash Two', '0400 000 002', 'friend'],
    ['flag', 'Bo', '0400 000 003', 'friend', true],
    ['sponsor', 'Cy', '0400 000 004', 'sponsor'],
    ['again', 'Cy work', '0400000004', 'other'],
    ['none', 'Di', '', 'sponsor'],
    ['broken', 'Ed', 412345678, 'friend'],
  ].map(([id, name, phone, relationshipType, isEmergencyContact], i) => [id, { id, name, phone, relationshipType, isEmergencyContact, createdAtISO: `2026-12-0${i + 1}T00:00:00Z` }]))
  const ids = (list) => list.map(({ id }) => id)
  assert.deepEqual(ids(toCall(known)), ['sponsor', 'flag', 'new', 'old'], 'sponsor, first to call, then newest; one call per number')
  assert.deepEqual(ids(toCall(known, 'old')), ['old', 'sponsor', 'flag', 'new'], 'the member’s own choice comes first')
  assert.deepEqual(ids(toCall(known, 'gone')), ['sponsor', 'flag', 'new', 'old'])
  assert.deepEqual(toCall(undefined), [])
  assert.equal(inOrder(Object.values(known)).length, 7)
  assert.deepEqual(toCall(known).map((person) => callName(person, toCall(known))), ['Cy', 'Bo', 'Ash T.', 'Ash O.'])
  const { countries, meetingLine } = await dev.ssrLoadModule('/src/components/emergency/support-lines.ts')
  for (const line of [...countries.flatMap(({ lines }) => lines), meetingLine]) {
    assert.match(line.number, /^[\d ]+$/)
    assert.equal(new URL(line.source).protocol, 'https:')
    assert.ok(/^\d{4}-\d\d-\d\d$/.test(line.checked) && !Number.isNaN(Date.parse(line.checked)), `${line.number}: a real check date`)
  }
  const { contactCard } = await dev.ssrLoadModule('/src/lib/phone.ts')
  assert.match(contactCard('A;b\nTEL:1', '+61 400 000 000'), /FN:A\\;b TEL:1\r\nTEL;TYPE=CELL:\+61400000000/)
  const { detectRiskSignals } = await dev.ssrLoadModule('/src/lib/risk-signals.ts')
  const none = { dailyCards: {}, journalEntries: {}, meetings: [{ id: 'listing' }], recoveryScenes: {}, sceneUsages: {}, jitaiRules: {} }
  assert.deepEqual(detectRiskSignals(none), [])
  const { isImportableBackup } = await dev.ssrLoadModule('/src/components/settings/backup-files.ts')
  assert.equal(isImportableBackup({ settings: {}, fellowshipContacts: { a: { id: 'a', name: 'Sam', phone: 412345678 } } }), false)
  assert.equal(isImportableBackup({ settings: {}, fellowshipContacts: { a: { id: 'a', name: 'Sam', phone: '0412345678' } } }), true)
  assert.equal(oneToCall([{ id: 'x', name: 'x', phone: 412345678 }], '2026-12-24'), null)
  console.log('PASS layout repair, one order of people, a page and a date on every public number, a different person each day, a contact card that cannot be broken out of, no notes for a new member')
} finally {
  await dev.close()
}

// ---- in the app
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const outside = []
const problems = []

async function open({ width = 360, height = 740, at, cleanDate = '2024-01-01', colorScheme = 'dark', reducedMotion = 'reduce' } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion, colorScheme, timezoneId: 'Australia/Melbourne', serviceWorkers: 'block' })
  ctx.setDefaultTimeout(12000)
  await ctx.route('**/*', (route) => {
    const target = route.request().url()
    if (target.startsWith(url) && !target.startsWith(`${url}api/`)) return route.continue()
    outside.push(target)
    return route.abort()
  })
  await serveNaList(ctx)
  const page = await ctx.newPage()
  page.on('pageerror', (error) => problems.push(error.message))
  if (at) await page.clock.install({ time: new Date(at) })
  const id = (key) => page.getByTestId(key)
  const state = () =>
    page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const request = indexedDB.open('keyval-store')
          request.onerror = reject
          request.onsuccess = () => {
            const get = request.result.transaction('keyval').objectStore('keyval').get('recovery-companion-storage')
            get.onsuccess = () => resolve(JSON.parse(get.result).state)
            get.onerror = reject
          }
        }),
    )
  const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png` })
  const reach = async (testId) => {
    const box = await id(testId).boundingBox()
    assert.ok(box && box.height >= 44 && box.x >= 0 && box.x + box.width <= width + 1, `${testId} is a full target on screen`)
  }
  await page.goto(url)
  await id('input-name').fill('Harry Demo')
  await id('input-clean-date').fill(cleanDate)
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
  await id('nav-home').waitFor()
  return { ctx, page, id, state, shot, reach }
}

const until = async (check, what) => {
  for (let i = 0; i < 60; i++) {
    if (await check()) return
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  assert.fail(what)
}

async function addPerson({ page, id }, name, phone) {
  await page.goto(`${url}contacts`)
  await id('button-add-contact').click()
  await id('input-contact-name').fill(name)
  await id('input-contact-phone').fill(phone)
  await id('button-save-contact').click()
  await page.getByText(`Added ${name}.`).waitFor()
}

try {
  // A hard day, late at night.
  const night = await open({ at: '2026-12-24T23:57:00+11:00' })
  {
    const { page, id, state, shot, reach } = night
    assert.equal(await id('noticed-note').count(), 0)
    await id('rhythm-morning').click()
    await id('intention-stay-clean').click()
    await page.getByText('Add a line for if today gets hard').click()
    await id('reminder-input').fill('Ring Sam before anything else')
    await id('complete-morning-intention').click()
    await id('morning-line').waitFor()
    assert.match(await id('rhythm-midday').innerText(), /Midday, optional/)
    assert.doesNotMatch(await id('rhythm-midday').innerText(), /Midday, now/)
    await id('rhythm-midday').click()
    await id('craving-slider').getByRole('slider').focus()
    await page.keyboard.press('ArrowRight') // Not set to an explicit zero.
    assert.equal(await id('craving-slider').getByRole('slider').getAttribute('aria-valuenow'), '0')
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight')
    assert.equal(await id('hard-moment').count(), 0)
    await page.keyboard.press('ArrowRight')
    await id('hard-moment').waitFor()
    await page.keyboard.press('Escape')
    await id('midday-pulse-check').waitFor({ state: 'hidden' })
    // Reading waits its turn behind a save under way. Leaving the page sooner can lose it.
    await state()
    await page.goto(`${url}?checkin=evening`)
    await id('evening-inventory-card').waitFor()
    assert.equal(new URL(page.url()).search, '')
    assert.equal(await page.getByText('Talk it through with the AI guide').count(), 0)
    await page.locator('#clean-no').click()
    await id('hard-moment').getByText('Ring Sam before anything else').waitFor()
    assert.equal(await page.getByText('Talk it through with the AI guide').count(), 0)
    await reach('hard-moment-talk')
    await shot('hard-moment-360')
    await id('hard-moment-talk').click()
    await page.locator('[data-talk-heading]').waitFor()
    // Someone saved here is the button on the check-in from then on, by name.
    await id('talk-add-name').fill('Sam Synthetic')
    await id('talk-add-phone').fill('0400 000 021')
    await id('talk-add-save').click()
    await id('talk-first').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('[data-talk-heading]').waitFor({ state: 'hidden' })
    assert.equal(await id('hard-moment-call').getAttribute('href'), 'tel:0400000021')
    assert.equal((await id('hard-moment-call').innerText()).trim(), 'Call Sam')
    assert.ok(await id('evening-inventory-card').isVisible())
    const cleanDate = (await state()).profile.cleanDate
    await page.clock.runFor(6 * 60_000)
    await id('evening-inventory-card').waitFor()
    await page.getByText('Evening, for Thursday 24 December').waitFor()
    await page.evaluate(() => {
      history.pushState({}, '', '/?checkin=evening')
      dispatchEvent(new PopStateEvent('popstate'))
    })
    await page.waitForFunction(() => !location.search)
    await id('complete-evening-inventory').click()
    await until(async () => (await state()).dailyCards['2026-12-24']?.eveningCompleted, 'evening saved to the day it was opened')
    const after = await state()
    assert.equal(after.dailyCards['2026-12-25'], undefined)
    assert.equal(after.profile.cleanDate, cleanDate)
    console.log('PASS reminder link opens its check-in; a hard answer offers their own line and people, never AI; midnight keeps the right day')
    await night.ctx.close()
  }

  // Making it theirs.
  for (const [width, colorScheme] of [[360, 'dark'], [390, 'light']]) {
    const app = await open({ width, height: width === 360 ? 740 : 844, colorScheme })
    const { page, id, state, shot, reach } = app
    if (colorScheme === 'light') {
      await page.evaluate(() => localStorage.setItem('theme', 'light'))
      await page.reload()
    }
    await id('button-keytags').click()
    await id('keytag-sheet').waitFor()
    await id('pick-tag-30d').click()
    await id('input-keytag-note').fill('Tuesday night. Sam handed it to me.')
    await until(async () => (await state()).keytagNotes['30d']?.text === 'Tuesday night. Sam handed it to me.', 'note saved')
    await shot(`keytag-back-${width}`)
    await id('pick-tag-1y').click()
    assert.equal(await id('input-keytag-note').inputValue(), '')
    await id('input-keytag-note').fill('Written then closed at once')
    await id('button-close-keytags').click()
    await until(async () => (await state()).keytagNotes['1y']?.text === 'Written then closed at once', 'closing saves')
    await id('button-keytags').click()
    await id('ring-metal-brass').click()
    await id('ring-strap-oxblood').click()
    await reach('ring-strap-oxblood')
    await id('button-close-keytags').click()
    await id('keytag-sheet').waitFor({ state: 'hidden' })

    await addPerson(app, 'Sam Example', '0400 000 001')
    await addPerson(app, 'Dani', '0400 000 002')
    await id('button-swap-numbers').click()
    assert.equal(await id('input-share-name').inputValue(), 'Harry')
    assert.equal(await id('share-code').count(), 0)
    await id('input-share-phone').fill('0400 000 003')
    await id('button-show-code').click()
    await id('share-code').waitFor()
    await shot(`swap-${width}`)
    await id('button-add-theirs').click()
    await id('input-contact-name').waitFor()
    await page.keyboard.press('Escape')

    await page.goto(url)
    await id('one-to-call').waitFor()
    const first = await id('one-to-call-phone').getAttribute('href')
    await id('one-to-call-next').click()
    assert.notEqual(await id('one-to-call-phone').getAttribute('href'), first)
    await id('one-to-call-text').click()
    await id('opener-sheet').waitFor()
    assert.match(decodeURIComponent(await id('opener-hello').getAttribute('href')), /^sms:040000000\d\?body=Hi (Sam|Dani), it's Harry\. Just checking in/)
    await shot(`openers-${width}`)
    await page.keyboard.press('Escape')
    await id('opener-sheet').waitFor({ state: 'hidden' })

    assert.equal(await page.getByRole('button', { name: 'Arrange Home', exact: true }).count(), 1)
    await id('button-arrange-top').click()
    await id('preset-steps').click()
    await id('show-words').click()
    await id('input-home-words').fill('For Mia. She thinks I hung the moon.')
    await id('down-steps').click()
    await reach('down-steps')
    await shot(`arrange-${width}`)
    await id('home-action-contacts').click()
    await id('button-arrange-done').click()
    await until(async () => (await state()).homeWords.startsWith('For Mia'), 'words saved')
    await page.reload()
    await id('home-words').waitFor()
    const order = await page.evaluate(() => ['home-words', 'today-rhythm', 'home-step-track', 'home-people'].map((key) => document.querySelector(`[data-testid=${key}]`)?.getBoundingClientRect().top))
    assert.deepEqual(order, [...order].sort((a, b) => a - b))
    assert.ok(await id('nav-emergency').isVisible())
    assert.match(await id('pinned-action').locator('a').getAttribute('href'), /^tel:/)
    assert.ok((await id('pinned-action').boundingBox()).y < (await id('home-words').boundingBox()).y)
    assert.equal((await state()).settings.keyringMetal, 'brass')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await shot(`home-${width}`)

    // Correcting a wrong date keeps the words without keeping unearned tags.
    await page.goto(`${url}settings`)
    await id('button-edit-profile').click()
    const previousCleanDate = (await state()).profile.cleanDate
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Melbourne' }).format(new Date())
    await page.locator('input[type=date]').fill(today)
    await page.getByRole('radio', { name: 'Fix a typo' }).click()
    await page.getByRole('button', { name: /save/i }).click()
    await until(async () => (await state()).profile.cleanDate !== previousCleanDate, 'new clean date saved')
    await page.goto(url)
    await id('button-keytags').click()
    await page.getByText('Written before').waitFor()
    assert.equal(await id('pick-tag-30d').count(), 0)
    assert.equal((await state()).garden.standing.length, 0)
    assert.equal(await id('big-tag-welcome').count(), 1)
    await page.getByText('Tuesday night. Sam handed it to me.').waitFor()
    await page.keyboard.press('Escape')

    await page.goto(`${url}settings`)
    await page.getByRole('switch', { name: /discreet|shared/i }).first().click()
    await until(async () => (await state()).settings.discreetMode === true, 'discreet mode saved')
    await page.goto(url)
    await id('keyring').waitFor()
    assert.equal(await id('button-keytags').count(), 0)
    assert.equal(await id('home-words').count(), 0)
    assert.equal(await id('pinned-action').count(), 0)
    await id('button-arrange-top').click()
    await id('preset-simple').click()
    assert.equal(await id('input-home-words').count(), 0)
    await id('button-arrange-done').click()
    await id('arrange-home').waitFor({ state: 'hidden' })
    assert.equal(await id('today-rhythm').count(), 0)
    await page.goto(`${url}?checkin=morning`)
    await id('morning-intention-card').waitFor()
    // A reminder tapped while another screen is open arrives as an in-app link, not a page load.
    await page.goto(`${url}settings`)
    await id('settings-you').waitFor()
    await page.evaluate(() => {
      history.pushState({}, '', '/?checkin=evening')
      dispatchEvent(new PopStateEvent('popstate'))
    })
    await id('evening-inventory-card').waitFor()
    await page.waitForTimeout(600)
    assert.ok(await id('evening-inventory-card').isVisible())
    console.log(`PASS ${width} ${colorScheme}: keytag backs, ring, first lines, code, arranged Home, kept after a new clean date, hidden when discreet`)
    await app.ctx.close()
  }

  // With motion on, the page on its way out must not become the next one: it swallowed the reminder and built every page twice.
  const moving = await open({ reducedMotion: 'no-preference' })
  {
    const { page, id } = moving
    // From Home, so its code is already loaded, as it is when a phone wakes the app.
    await page.evaluate(() => {
      history.pushState({}, '', '/settings')
      dispatchEvent(new PopStateEvent('popstate'))
    })
    await id('settings-you').waitFor()
    await page.waitForTimeout(800)
    await page.evaluate(() => {
      window.homes = new Set()
      new MutationObserver(() => document.querySelectorAll('[data-testid=today-rhythm]').forEach((node) => window.homes.add(node))).observe(document.body, { childList: true, subtree: true })
      history.pushState({}, '', '/?checkin=evening')
      dispatchEvent(new PopStateEvent('popstate'))
    })
    await page.waitForTimeout(1500)
    assert.equal(await page.evaluate(() => window.homes.size), 1, 'Home is built once')
    assert.ok(await id('evening-inventory-card').isVisible())
    console.log('PASS a reminder tapped on another screen opens its check-in, and each page is built once')

    // A screen reader's double tap sends the keyring a click and no key.
    await page.goto(url)
    await id('keyring').waitFor()
    await page.evaluate(() => { window.buzzes = 0; navigator.vibrate = () => ++window.buzzes > 0 })
    await id('keyring').evaluate((ring) => ring.click())
    await page.waitForFunction(() => window.buzzes > 0) // also loads the haptics code
    // Count only what a click sets off at once. Tags that knock together buzz later, on animation frames.
    const buzzesFrom = (selector) =>
      page.evaluate(async (target) => {
        window.buzzes = 0
        document.querySelector(target).click()
        for (let turn = 0; turn < 50; turn++) await null
        return window.buzzes
      }, selector)
    assert.equal(await buzzesFrom('[data-testid=keyring]'), 1, 'a click on the keyring jingles it')
    // A finger tap lands on the canvas, which jingles from its pointer handlers; the click that follows must not.
    assert.equal(await buzzesFrom('[data-testid=keyring] canvas'), 0, 'a click bubbling up from a finger tap does nothing')
    console.log('PASS a click on the keyring itself jingles it once, and a finger tap is not jingled twice')
    await moving.ctx.close()
  }

  // Day one reads as a beginning, never a zero. The clean date itself, and the day count after it, stay exact.
  for (const [width, height, colorScheme] of [[320, 680, 'light'], [360, 740, 'dark'], [390, 844, 'light']]) {
    const first = await open({ width, height, colorScheme, at: '2026-12-24T10:00:00+11:00', cleanDate: '2026-12-24' })
    const { page, id, state, shot, reach } = first
    const hero = async () => (await id('clean-time-hero').innerText()).replace(/\s+/g, ' ')
    const home = async () => {
      await page.goto(url)
      await id('today-rhythm').waitFor()
    }
    const readsAsDayOne = async (from, name) => {
      const text = await hero()
      assert.match(text, /Day one/, `${width} ${name}`)
      assert.match(text, from, `${width} ${name}`)
      assert.doesNotMatch(text, /\b0\b|days? clean/i, `${width} ${name}`)
      await page.evaluate(() => document.fonts.ready)
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} ${name} fits across`)
      const box = await id('clean-days').boundingBox()
      const nav = await id('nav-home').boundingBox()
      assert.ok(box.y >= 0 && box.x + box.width <= width && box.y + box.height < nav.y, `${width} ${name} is on the first screen`)
      await reach('button-keytags')
      await shot(`day-one-${name}-${width}`)
    }
    await home()
    await readsAsDayOne(/Counting from today/, 'keyring')
    assert.match(await hero(), /white keytag/)
    assert.equal((await state()).profile.cleanDate, '2026-12-23T13:00:00.000Z')

    await id('button-arrange-top').click()
    await id('cover-pocket').click()
    await id('button-arrange-done').click()
    await id('arrange-home').waitFor({ state: 'hidden' })
    await readsAsDayOne(/Counting from today/, 'pocket')

    await page.goto(`${url}settings`)
    await id('switch-discreet-mode').click()
    await until(async () => (await state()).settings.discreetMode === true, 'day-one discreet setting saved')
    await home()
    assert.doesNotMatch(await page.locator('body').innerText(), /day one|days? clean|counting from/i)
    await shot(`day-one-discreet-${width}`)

    if (width === 360) {
      await page.goto(`${url}settings`)
      await id('switch-discreet-mode').click()
      await until(async () => (await state()).settings.discreetMode === false, 'day-one personal setting restored')
      // Started at 8pm last night: still inside the first 24 hours, but not "today".
      await page.evaluate(
        () =>
          new Promise((resolve, reject) => {
            const request = indexedDB.open('keyval-store')
            request.onerror = reject
            request.onsuccess = () => {
              const store = request.result.transaction('keyval', 'readwrite').objectStore('keyval')
              const get = store.get('recovery-companion-storage')
              get.onsuccess = () => {
                const saved = JSON.parse(get.result)
                saved.state.profile.cleanDate = '2026-12-23T09:00:00.000Z'
                saved.state.settings.homeCover = 'keyring'
                store.put(JSON.stringify(saved), 'recovery-companion-storage').onsuccess = resolve
              }
            }
          }),
      )
      await home()
      await readsAsDayOne(/Counting from 23 Dec, 0?8:00 ?pm/i, 'last-night')
      await page.clock.fastForward('10:30:00')
      await home()
      assert.match(await hero(), /1 day clean/)
      assert.doesNotMatch(await hero(), /Day one|Counting from/)
    }
    await first.ctx.close()
  }
  console.log('PASS day one on both covers at 320, 360 and 390, last-night start, then 1 day clean; nothing said when discreet')

  // A dismissed note stays dismissed.
  const quiet = await open()
  {
    const { page, id } = quiet
    await page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const request = indexedDB.open('keyval-store')
          request.onerror = reject
          request.onsuccess = () => {
            const store = request.result.transaction('keyval', 'readwrite').objectStore('keyval')
            const get = store.get('recovery-companion-storage')
            get.onsuccess = () => {
              const saved = JSON.parse(get.result)
              const date = new Date(Date.now() - 9 * 86_400_000).toISOString()
              saved.state.journalEntries = { old: { id: 'old', date, content: 'x', tags: [], updatedAtISO: date } }
              store.put(JSON.stringify(saved), 'recovery-companion-storage').onsuccess = resolve
            }
          }
        }),
    )
    await page.reload()
    await id('noticed-note').getByText("You haven't written in your journal for 9 days.").waitFor()
    await id('noticed-note').getByLabel('Dismiss').click()
    await id('noticed-note').waitFor({ state: 'detached' })
    await quiet.state()
    await page.reload()
    await id('today-rhythm').waitFor()
    await page.waitForTimeout(500)
    assert.equal(await id('noticed-note').count(), 0)
    console.log('PASS a dismissed note stays away')
    await quiet.ctx.close()
  }
  assert.deepEqual(outside, [])
  assert.deepEqual(problems, [])
  console.log('PASS no outside requests, no page errors')
} finally {
  await browser.close()
  await new Promise((resolve) => server.httpServer.close(resolve))
}
