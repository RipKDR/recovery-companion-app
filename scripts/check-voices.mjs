// Voices on the keytags: a private link, the page behind it, recording here, adding a file, and listening.
// Invented data only. The mailbox is answered here, the microphone is Chrome's fake one, and other origins are blocked.
// A phone throughout: a touch screen with a mobile viewport, tapped and swiped, never clicked.
import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync } from 'node:fs'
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
const browser = await chromium.launch({
  channel: process.env.RC_BROWSER || 'chrome',
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
})
const securityHeaders = Object.fromEntries(
  JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).headers.flatMap((entry) => entry.headers.map((header) => [header.key.toLowerCase(), header.value])),
)
const problems = []
const outside = []
const wide = []
// Old enough that 90 days is the newest keytag.
const CLEAN = new Date(Date.now() - 100 * 86_400_000).toISOString().slice(0, 10)

/** The mailbox server, as small as it can be while still refusing the wrong token. */
function mailbox() {
  const mail = { boxes: new Map(), calls: [], sent: [], failPut: false, offline: false, putDelay: 0 }
  mail.serve = async (route) => {
    const request = route.request()
    if (mail.offline) return route.abort('internetdisconnected')
    const target = new URL(request.url())
    const id = target.searchParams.get('id')
    const note = target.searchParams.get('note')
    const method = request.method()
    const token = request.headers().authorization?.slice(7) ?? ''
    mail.calls.push(method)
    const box = mail.boxes.get(id)
    const done = (status, body, type = 'application/json') => route.fulfill({ status, body, contentType: type })
    if (method === 'POST') {
      mail.boxes.set(id, { w: request.postData(), stopped: false, notes: new Map() })
      return done(204)
    }
    if (!box) return done(method === 'DELETE' ? 204 : 404, '{}')
    if (method === 'PUT') {
      if (mail.putDelay) {
        const delay = mail.putDelay
        mail.putDelay = 0
        await new Promise((resolve) => setTimeout(resolve, delay))
      }
      if (mail.failPut) {
        mail.failPut = false
        return done(503, '{}')
      }
      if (box.stopped) return done(403, '{}')
      if (createHash('sha256').update(token).digest('base64url') !== box.w) return done(401, '{}')
      if (box.notes.size >= 5) return done(409, '{}')
      mail.sent.push(request.postDataBuffer())
      box.notes.set(randomBytes(16).toString('base64url'), request.postDataBuffer())
      return done(204)
    }
    if (method === 'GET') {
      if (box.stopped) return done(404, '{}')
      if (!note) return done(200, JSON.stringify({ notes: [...box.notes.keys()] }))
      return box.notes.has(note) ? done(200, box.notes.get(note), 'application/octet-stream') : done(404, '{}')
    }
    if (note) box.notes.delete(note)
    else {
      box.stopped = true
      box.notes.clear()
    }
    return done(204)
  }
  return mail
}

async function context(mail, { width = 390, height = 844, colorScheme = 'dark', motion = 'reduce', userAgent, offline = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, reducedMotion: motion, hasTouch: true, isMobile: true, locale: 'en-AU', permissions: ['microphone'], serviceWorkers: offline ? 'allow' : 'block', userAgent })
  ctx.setDefaultTimeout(10_000)
  await ctx.addInitScript({ path: axePath })
  // Marks a history traversal that has not landed yet. See sheetGone.
  await ctx.addInitScript(() => {
    const go = history.go.bind(history)
    history.go = (steps) => {
      window.__traversing = true
      addEventListener('popstate', () => { window.__traversing = false }, { once: true })
      go(steps)
    }
  })
  await ctx.route('**/*', async (route) => {
    const target = route.request().url()
    if (target.startsWith(`${url}api/voice-link`)) return mail.serve(route)
    if (target.startsWith('blob:') || target.startsWith('data:')) return route.continue()
    if (!target.startsWith(url) || target.startsWith(`${url}api/`)) {
      outside.push(target)
      return route.abort()
    }
    // The shipped security headers, so a blocked recording or microphone shows up here.
    if (route.request().resourceType() !== 'document') return route.continue()
    const response = await route.fetch()
    return route.fulfill({ response, headers: { ...response.headers(), ...securityHeaders } })
  })
  // Home loads NA's meeting list by itself; it is answered with invented meetings.
  await serveNaList(ctx)
  const page = await ctx.newPage()
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => message.type() === 'error' && /Content Security Policy/i.test(message.text()) && problems.push(message.text()))
  const id = (key) => page.getByTestId(key)
  const look = async (name) => {
    await page.evaluate((light) => document.documentElement.classList.toggle('light', light), colorScheme === 'light')
    await page.evaluate(async () => {
      const moving = () => document.getAnimations().filter((move) => move.playState === 'running' && Number.isFinite(move.effect?.getComputedTiming().endTime))
      for (let rounds = 0; rounds < 20 && moving().length > 0; rounds++) await Promise.allSettled(moving().map((move) => move.finished))
    })
    const report = await page.evaluate(async () => {
      const audit = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
      const scope = document.querySelector('[role=dialog][data-state=open]') ?? document.querySelector('main')
      const small = [...(scope?.querySelectorAll('a,button,input:not([type=file]),textarea') ?? [])]
        .filter((el) => el.getClientRects().length && !el.closest('.sr-only') && !el.classList.contains('sr-only'))
        .map((el) => [el.dataset.testid ?? el.textContent.slice(0, 20), el.offsetHeight]).filter(([, tall]) => tall < 44)
      return { overflow: document.documentElement.scrollWidth - innerWidth, small, axe: audit.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html.slice(0, 160))]) }
    })
    assert.deepEqual(report, { overflow: 0, small: [], axe: [] }, `${name} ${width} ${colorScheme}`)
    if (out) await page.screenshot({ path: join(out, `${name}-${width}-${colorScheme}-${motion}.png`) })
  }
  const shot = async (name) => {
    if (out) await page.screenshot({ path: join(out, `${name}-${width}-${colorScheme}-${motion}.png`) })
  }
  return { ctx, page, id, look, shot }
}

const stored = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const request = indexedDB.open('keyval-store')
  request.onerror = () => reject(request.error)
  request.onsuccess = () => {
    const get = request.result.transaction('keyval').objectStore('keyval').get('recovery-companion-storage')
    get.onsuccess = () => { request.result.close(); resolve(typeof get.result === 'string' ? JSON.parse(get.result).state : get.result?.state) }
  }
}))
const voices = async (page) => Object.values((await stored(page)).voiceNotes)
const mediaCount = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const request = indexedDB.open('recovery-companion-media')
  request.onerror = () => reject(request.error)
  request.onsuccess = () => {
    const count = request.result.transaction('media').objectStore('media').count()
    count.onsuccess = () => { request.result.close(); resolve(count.result) }
  }
}))
async function until(check, what) {
  for (let tries = 0; tries < 100; tries++) {
    if (await check()) return
    await new Promise((done) => setTimeout(done, 80))
  }
  assert.fail(what)
}

/** A member with one contact, Sam, sitting on Contacts. */
async function member(mail, options) {
  const made = await context(mail, options)
  const { page, id } = made
  await page.goto(url)
  await id('input-name').fill('Demo')
  await id('input-clean-date').fill(CLEAN)
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).tap()
  await id('nav-home').waitFor()
  await page.goto(`${url}contacts`)
  await id('button-add-contact').tap()
  await id('input-contact-name').fill('Sam')
  await id('input-contact-phone').fill('0400 000 000')
  await id('button-save-contact').tap()
  const ask = page.locator('[data-testid^="button-voice-"]').first()
  await ask.waitFor()
  return { ...made, ask }
}

async function makeLink({ id, ask }) {
  await ask.tap()
  await id('way-link').tap()
  await id('button-make-voice-link').tap()
  return (await id('voice-link-url').innerText()).trim()
}

async function record(id, wait = 1400) {
  await id('button-record').tap()
  await id('record-time').waitFor()
  await new Promise((done) => setTimeout(done, wait))
  await id('button-stop-recording').tap()
  await id('button-use-recording').waitFor()
}

/** From a finished recording to sent, with how they look or without. */
async function send(friend, { skip = false } = {}) {
  await friend.id('button-use-recording').filter({ hasText: 'Next' }).tap()
  await friend.id('look-page').waitFor()
  await friend.id(skip ? 'button-look-skip' : 'button-look-done').tap()
}

/** Home without a reload, then the app is looked at again, which is when it collects. */
async function goHome({ id }) {
  await id('button-close-ask-voice').tap()
  await id('ask-voice-sheet').waitFor({ state: 'hidden' })
  await id('nav-home').tap()
  await id('keyring').waitFor()
}
const comeBack = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

/** One second of tone, as a file someone might send. */
function wav(seconds = 1, rate = 8000) {
  const data = rate * seconds * 2
  const file = Buffer.alloc(44 + data)
  file.write('RIFF', 0)
  file.writeUInt32LE(36 + data, 4)
  file.write('WAVEfmt ', 8)
  file.writeUInt32LE(16, 16)
  file.writeUInt16LE(1, 20)
  file.writeUInt16LE(1, 22)
  file.writeUInt32LE(rate, 24)
  file.writeUInt32LE(rate * 2, 28)
  file.writeUInt16LE(2, 32)
  file.writeUInt16LE(16, 34)
  file.write('data', 36)
  file.writeUInt32LE(data, 40)
  for (let i = 0; i < rate * seconds; i++) file.writeInt16LE(Math.round(Math.sin(i / 3) * 12000), 44 + i * 2)
  return { name: 'note.wav', mimeType: 'audio/wav', buffer: file }
}

/** Text at twice the size still fits across. */
async function large(page, name) {
  const over = await page.evaluate(async () => {
    document.documentElement.style.fontSize = '200%'
    await new Promise((done) => setTimeout(done, 250))
    const panel = document.querySelector('[role=dialog][data-state=open] .overflow-y-auto')
    const by = Math.max(document.documentElement.scrollWidth - innerWidth, panel ? panel.scrollWidth - panel.clientWidth : 0)
    const wide = [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > innerWidth + 1 && !el.closest('svg, .sr-only, [data-testid=tag-voice]')).map((el) => `${el.tagName} ${el.dataset.testid ?? ''}`).slice(0, 6)
    document.documentElement.style.fontSize = ''
    return by > 0 ? { by, wide } : null
  })
  if (over) wide.push(`${name} at 200%: ${JSON.stringify(over)}`)
}

async function trip(motion) {
  const mail = mailbox()
  const home = await member(mail, { motion, offline: true })
  assert.equal(mail.calls.length, 0, 'nothing is asked of the server before there is a link')
  const link = await makeLink(home)
  assert.match(link, /\/leave#1\.[\w-]{22}\.[\w-]{43}$/)
  await home.look('link')
  await goHome(home)

  const friend = await context(mail, { motion })
  await friend.page.goto(link)
  await friend.id('leave-page').waitFor()
  assert.equal(await friend.page.title(), 'Leave a voice message')
  assert.equal(new URL(friend.page.url()).hash, '', 'the key leaves the address bar')
  assert.doesNotMatch(await friend.page.locator('body').innerText(), /recovery|Demo|meeting|clean/i)
  await friend.page.reload()
  await friend.id('button-record').waitFor()
  await friend.look('leave')
  await friend.id('button-record').tap()
  await friend.id('record-time').waitFor()
  await new Promise((done) => setTimeout(done, 900))
  await friend.shot('leave-recording')
  await friend.id('button-stop-recording').tap()
  await friend.id('button-listen-back').tap()
  await friend.look('leave-review')
  mail.failPut = true
  mail.putDelay = 600
  await friend.id('button-use-recording').filter({ hasText: 'Next' }).tap()
  await friend.id('look-page').waitFor()
  assert.ok(await friend.page.evaluate(() => document.querySelector('audio').paused), 'their recording stops when the page changes')
  assert.doesNotMatch(await friend.page.locator('body').innerText(), /recovery|Demo|meeting|clean|keytag|patch|sponsor/i, 'their page never says what this is for')
  for (const tab of ['body', 'hair', 'face', 'extras', 'clothes']) {
    await friend.id(`avatar-tab-${tab}`).tap()
    await friend.look(`look-${tab}`)
  }
  await friend.id('avatar-tab-hair').tap()
  await friend.id('avatar-hair-locs').tap()
  // Back is their recording, still there, and what they chose is still there after it.
  await friend.page.goBack()
  await friend.id('look-page').waitFor({ state: 'detached' })
  await until(() => friend.page.evaluate(() => document.activeElement?.tagName === 'H1' && document.activeElement.checkVisibility()), 'focus comes back to the recording')
  await friend.id('button-use-recording').tap()
  await friend.page.getByRole('img', { name: /^You: locs/ }).waitFor()
  await friend.id('button-look-done').tap()
  await friend.id('button-look-done').filter({ hasText: 'Sending…' }).waitFor()
  await friend.shot('leave-sending')
  await friend.id('look-problem').waitFor()
  assert.equal(await friend.id('button-look-done').innerText(), 'Try again', 'the recording is still in hand')
  await friend.look('look-failed')
  await friend.id('button-look-done').tap()
  await friend.id('leave-sent').waitFor()
  await friend.look('leave-sent')
  const [box] = mail.boxes.values()
  assert.equal(box.notes.size, 1)

  await comeBack(home.page)
  await home.id('voice-arrived').getByText('Sam left you their voice. Tap your 90 days keytag.').waitFor()
  await until(async () => (await voices(home.page)).length === 1, 'saved on the phone before any server delete')
  assert.equal(box.notes.size, 1, 'the first pass keeps the server copy')
  await home.page.reload()
  await home.id('keyring').waitFor()
  await until(() => box.notes.size === 0, 'a later pass reads the saved note and recording back, then deletes')
  assert.match(await home.id('keyring').getAttribute('aria-label'), /Voices on: 90 days\. Not heard yet: 90 days\./)
  await home.look('home-arrived')

  await home.id('button-keytags').tap()
  await home.id('keytag-sheet').waitFor()
  const [note] = await voices(home.page)
  assert.equal(note.from, 'Sam')
  assert.equal(note.tagId, '90d')
  assert.equal(note.source, 'link')
  assert.equal(note.look?.hair, 'locs', 'how they look came with their voice')
  assert.ok(![...box.notes.values()].concat(mail.sent).some((body) => body.includes('locs')), 'and only inside the seal')
  assert.equal(note.heardAtISO, undefined, 'nothing plays without a tap')
  assert.equal(await home.id('tag-voice').getAttribute('data-playing'), 'false')
  await home.look('sheet-waiting')
  await home.page.evaluate(() => {
    window.__mouths = new Set()
    new MutationObserver(() => {
      const shown = [...document.querySelectorAll('.person-mouth')].findIndex((mouth) => mouth.dataset.shown === 'true')
      if (shown >= 0) window.__mouths.add(shown)
    }).observe(document.body, { subtree: true, childList: true, attributeFilter: ['data-shown'] })
  })
  await home.id('big-tag-90d').tap()
  await home.page.locator('[data-testid=tag-voice][data-playing=true]').waitFor()
  await until(async () => (await voices(home.page))[0].heardAtISO, 'heard once it really started')
  if (motion === 'reduce') {
    assert.equal(await home.id('tag-voice').evaluate((el) => el.style.transform), '', 'no sway with reduced motion')
    await home.shot('sheet-playing')
  } else {
    await until(async () => (await home.id('tag-voice').evaluate((el) => el.style.transform)).includes('rotate'), 'the tag sways')
    for (const frame of ['a', 'b', 'c', 'd', 'e']) {
      await home.shot(`sheet-playing-${frame}`)
      await new Promise((done) => setTimeout(done, 140))
    }
  }
  // Whoever left it stands beside the tag, and their mouth goes by how loud they are.
  const person = home.id('keytag-sheet').getByTestId('person').first()
  await person.waitFor()
  await until(async () => (await home.id('tag-voice').getAttribute('data-playing')) === 'false', 'played to the end')
  const mouths = await home.page.evaluate(() => [...window.__mouths])
  if (motion === 'reduce') assert.deepEqual(mouths, [0], 'still, with reduced motion')
  else assert.ok(mouths.some((size) => size > 0), `the mouth opens: ${mouths}`)

  await home.page.reload()
  await home.id('keyring').waitFor()
  await home.page.evaluate(() => navigator.serviceWorker.ready.then(() => {}))
  await home.ctx.setOffline(true)
  await home.page.reload()
  await home.id('keyring').waitFor()
  await home.id('button-keytags').tap()
  await home.id('big-tag-90d').tap()
  await home.page.locator('[data-testid=tag-voice][data-playing=true]').waitFor()
  assert.equal((await voices(home.page)).length, 1, 'once, not twice')
  await home.ctx.setOffline(false)
  await friend.ctx.close()
  await home.ctx.close()
}

/** A finger, from one point to another. */
async function swipe(page, from, to) {
  const touch = await page.context().newCDPSession(page)
  const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints })
  await send('touchStart', [from])
  for (let step = 1; step <= 12; step++) {
    await send('touchMove', [{ x: from.x + ((to.x - from.x) * step) / 12, y: from.y + ((to.y - from.y) * step) / 12 }])
    await new Promise((done) => setTimeout(done, 16))
  }
  await send('touchEnd', [])
  await touch.detach()
}

/** Every part of it is on the screen, after scrolling to it if need be. */
async function reachable(page, locator, what) {
  await locator.scrollIntoViewIfNeeded()
  await until(async () => {
    const box = await locator.boundingBox()
    const view = page.viewportSize()
    return box && box.x >= -1 && box.y >= -1 && box.x + box.width <= view.width + 1 && box.y + box.height <= view.height + 1
  }, `${what} is on screen`)
}

/** Without scrolling there: it has to be in view already. */
async function onScreen(page, locator, what) {
  await until(async () => {
    const box = await locator.boundingBox()
    return box && box.y >= -1 && box.y + box.height <= page.viewportSize().height + 1
  }, `${what} is on screen without scrolling`)
}

/** A closing voice sheet takes its Back entry off, and a page load started before that lands is cancelled. */
async function sheetGone(page, sheet) {
  await page.getByTestId(sheet).waitFor({ state: 'hidden' })
  await page.waitForFunction(() => !window.__traversing)
}

async function addFile({ id }) {
  await id('way-file').tap()
  await id('input-voice-file').setInputFiles(wav(20))
  await id('button-keep-file').tap()
  await id('button-voice-done').tap()
}

const CASES = {
  'link, leave, collect, play, reload and play offline, with motion': () => trip('no-preference'),
  'the same with reduced motion': () => trip('reduce'),

  async 'Home and More lead to the voice ask until a first voice arrives or it is dismissed'() {
    const mail = mailbox()
    const v = await member(mail)
    const { page, id } = v
    const settings = async (at = page) => (await stored(at)).settings
    await id('nav-home').tap()
    await id('home-voices-ask').tap()
    await page.getByText('Whose voice?').waitFor()
    await v.look('home-voices-sheet')
    await id('input-voice-name').fill('Lee')
    await id('button-voice-name').tap()
    await id('way-file').waitFor()
    await id('button-close-ask-voice').tap()
    await id('ask-voice-sheet').waitFor({ state: 'detached' })
    // Asking again starts again.
    await id('home-voices-ask').tap()
    await page.getByText('Whose voice?').waitFor()
    await id('button-close-ask-voice').tap()
    await id('ask-voice-sheet').waitFor({ state: 'detached' })
    await id('home-voices').scrollIntoViewIfNeeded()
    await v.shot('home-voices-row')

    await id('nav-more').tap()
    await id('more-voices').tap()
    await id('input-voice-name').fill('Sam')
    await id('button-voice-name').tap()
    assert.notEqual((await settings()).voiceInviteOff, true, 'nothing put away yet')
    await addFile(v)
    await id('nav-home').tap()
    await id('home-people').waitFor()
    await until(async () => (await settings()).voiceInviteOff === true, 'the invitation has done its job')
    assert.equal(await id('home-voices').count(), 0)
    await v.ctx.close()

    const other = await member(mail)
    await other.id('nav-home').tap()
    await other.id('home-voices-dismiss').tap()
    await other.id('home-voices').waitFor({ state: 'detached' })
    await until(async () => (await settings(other.page)).voiceInviteOff === true, 'dismissal is kept')
    await other.page.reload()
    await other.id('home-people').waitFor()
    assert.equal(await other.id('home-voices').count(), 0)
    await other.ctx.close()
  },

  async 'record here, add a file, move, remove, and turn the link off'() {
    const mail = mailbox()
    const home = await member(mail, {})
    const { page, id, ask, look } = home
    const link = await makeLink(home)
    await id('button-voice-back').tap()
    await page.evaluate(() => {
      AudioContext.prototype.resume = function () {
        window.__voiceResume = true
        return Promise.reject(new DOMException('No audio graph', 'NotSupportedError'))
      }
      AudioContext.prototype.createAnalyser = () => { throw new DOMException('No analyser', 'NotSupportedError') }
    })
    await id('way-here').tap()
    await record(id)
    assert.ok(await page.evaluate(() => window.__voiceResume), 'resume was attempted inside the tap')
    await look('record-here')
    await id('button-use-recording').tap()
    await id('button-voice-done').tap()
    await ask.tap()
    await id('way-file').tap()
    await id('input-voice-file').setInputFiles({ name: 'no.txt', mimeType: 'text/plain', buffer: Buffer.from('not sound') })
    await id('voice-file-problem').waitFor()
    await id('input-voice-file').setInputFiles(wav())
    await look('add-file')
    await id('button-keep-file').tap()
    await id('button-voice-done').tap()
    await until(async () => (await voices(page)).length === 2, 'both kept')
    assert.deepEqual((await voices(page)).map((note) => note.source).sort(), ['file', 'here'])

    await sheetGone(page, 'ask-voice-sheet')
    await page.goto(url)
    await id('button-keytags').tap()
    await id('keytag-sheet').waitFor()
    await look('sheet-two')
    const newest = (await voices(page)).find((note) => note.source === 'file')
    await id(`options-${newest.id}`).tap()
    await look('sheet-options')
    await id(`move-${newest.id}-30d`).tap()
    await until(async () => (await voices(page)).some((note) => note.tagId === '30d'), 'moved')
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'keytag-voices', 'focus stays with the list')
    await id('pick-tag-30d').tap()
    await id(`options-${newest.id}`).tap()
    await id(`remove-${newest.id}`).tap()
    await look('remove')
    await id('button-confirm-remove-voice').tap()
    await until(async () => (await voices(page)).length === 1, 'removed')
    await sheetGone(page, 'voice-remove-sheet')

    await page.goto(`${url}contacts`)
    await ask.tap()
    await id('way-link').tap()
    await id('button-stop-voice-link').tap()
    await id('button-confirm-stop-voice-link').tap()
    await until(async () => Object.keys((await stored(page)).voiceLinks).length === 0, 'the link is off')
    assert.ok([...mail.boxes.values()].every((box) => box.stopped))

    const friend = await context(mail, {})
    await friend.page.goto(link)
    await record(friend.id, 900)
    await send(friend)
    await friend.page.getByRole('heading', { name: 'This link is off' }).waitFor()
    await friend.look('leave-off')
    await friend.ctx.close()
    await home.ctx.close()
  },

  async 'removing a contact closes their link, and discreet mode leaves no trace on Home'() {
    const mail = mailbox()
    const home = await member(mail, {})
    const { page, id, ask } = home
    await ask.tap()
    await id('way-file').tap()
    await id('input-voice-file').setInputFiles(wav())
    await id('button-keep-file').tap()
    await id('button-voice-done').tap()
    await makeLink(home)
    await id('button-close-ask-voice').tap()
    await id('ask-voice-sheet').waitFor({ state: 'hidden' })
    await page.locator('[data-testid^="button-edit-contact-"]').first().tap()
    await page.locator('[data-testid^="button-delete-contact-"]').tap()
    await id('button-confirm-delete').tap()
    await until(async () => Object.keys((await stored(page)).voiceLinks).length === 0, 'their link is closed')
    assert.ok([...mail.boxes.values()].every((box) => box.stopped))
    assert.equal((await voices(page)).length, 1, 'what they left stays')
    await page.goto(`${url}settings`)
    await id('switch-discreet-mode').tap()
    await until(async () => (await stored(page)).settings.discreetMode, 'saved')
    await page.goto(url)
    await id('keyring').waitFor()
    assert.doesNotMatch(await page.locator('main').innerText(), /voice/i)
    assert.doesNotMatch(await id('keyring').getAttribute('aria-label'), /voice|heard/i)
    await home.ctx.close()
  },

  async 'the link page without a microphone, inside another app, and with half a link'() {
    const mail = mailbox()
    const home = await member(mail, {})
    const link = await makeLink(home)

    const deaf = await context(mail, {})
    await deaf.ctx.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'))
    })
    await deaf.page.goto(link)
    await deaf.id('button-record').tap()
    await deaf.id('record-refused').waitFor()
    await deaf.id('button-record-retry').tap()
    await deaf.id('record-refused').waitFor()
    await deaf.id('input-leave-file').setInputFiles(wav())
    await deaf.look('leave-refused')
    await deaf.id('button-send-file').filter({ hasText: 'Next' }).tap()
    await deaf.id('button-look-done').tap()
    await deaf.id('leave-sent').waitFor()
    await deaf.ctx.close()

    const inside = await context(mail, { userAgent: 'Mozilla/5.0 (Linux; Android 14; wv) Instagram 300.0' })
    await inside.page.goto(link)
    await inside.id('leave-in-app').waitFor()
    await inside.look('leave-in-app')
    await inside.ctx.close()

    const half = await context(mail, {})
    await half.page.goto(`${url}leave#1.short`)
    await half.page.getByRole('heading', { name: 'This link isn’t complete' }).waitFor()
    await half.ctx.close()
    await home.ctx.close()
  },

  async 'without the look screen the voice still goes, and a friend can be done in under a minute'() {
    const mail = mailbox()
    const home = await member(mail, { motion: 'no-preference' })
    const link = await makeLink(home)
    await goHome(home)

    const cut = await context(mail, {})
    await cut.ctx.route('**/assets/LookScreen-*', (route) => route.abort())
    await cut.page.goto(link)
    await record(cut.id, 900)
    assert.equal(await cut.id('button-use-recording').innerText(), 'Send it')
    await cut.id('button-use-recording').tap()
    await cut.id('leave-sent').waitFor()
    await cut.ctx.close()

    // One choice from every tab, with a second and a half to look before each tap.
    const friend = await context(mail, { width: 360, height: 640, motion: 'no-preference' })
    await friend.page.goto(link)
    const started = Date.now()
    await record(friend.id, 5000)
    const tap = async (key) => {
      await new Promise((done) => setTimeout(done, 1500))
      await friend.id(key).tap()
    }
    for (const key of ['button-use-recording', 'avatar-skin-olive', 'avatar-tab-hair', 'avatar-hair-long', 'avatar-hairColour-brown', 'avatar-tab-face', 'avatar-face-grin', 'avatar-tab-extras', 'avatar-glasses-round', 'avatar-tab-clothes', 'avatar-clothing-tee', 'button-look-done']) await tap(key)
    await friend.id('leave-sent').waitFor()
    const seconds = (Date.now() - started) / 1000
    console.log(`record, choose from five tabs and send: ${seconds.toFixed(0)} seconds by touch`)
    assert.ok(seconds < 60, 'under a minute')
    await friend.ctx.close()

    await comeBack(home.page)
    await until(async () => (await voices(home.page)).length === 2, 'both arrived')
    assert.deepEqual((await voices(home.page)).map((note) => note.look?.hair).sort(), ['long', undefined])

    // Their patch, their voice from it, and nothing left of either once the voice is removed.
    await home.page.goto(`${url}avatar`)
    await home.id('patch-0').waitFor()
    assert.equal(await home.id('avatar-friends').getByRole('button').count(), 1, 'one patch for one friend')
    await home.look('avatar-patch')
    // On the figure itself, where the patch is sewn.
    const stage = await home.page.locator('.person-wall').first().boundingBox()
    const scale = Math.min(stage.width / 430, stage.height / 640)
    await home.page.touchscreen.tap(stage.x + stage.width / 2 + (130 - 215) * scale, stage.y + stage.height - (640 - 26 - 374) * scale)
    await home.id('friend-sheet').waitFor()
    await home.id('button-friend-play').filter({ hasText: 'Pause' }).waitFor()
    await home.id('button-friend-play').tap()
    await home.look('friend-sheet')
    await large(home.page, 'friend sheet')

    // The recording that would play next is gone from the phone: the first tap plays another of theirs instead.
    const next = (await voices(home.page)).find((note) => !note.heardAtISO)
    await home.page.evaluate((id) => new Promise((resolve, reject) => {
      const request = indexedDB.open('recovery-companion-media')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const change = request.result.transaction('media', 'readwrite')
        change.objectStore('media').delete(id)
        change.oncomplete = () => { request.result.close(); resolve() }
      }
    }), next.mediaId)
    assert.equal(await mediaCount(home.page), 1)
    await home.page.reload()
    await home.id('patch-0').waitFor()
    await home.page.waitForTimeout(800)
    await home.id('patch-0').tap()
    await home.id('button-friend-play').filter({ hasText: 'Pause' }).waitFor()
    await home.id('button-friend-play').tap()

    for (const left of [1, 0]) {
      const [note] = await voices(home.page)
      await home.id(`options-${note.id}`).tap()
      await home.id(`remove-${note.id}`).tap()
      await home.id('button-confirm-remove-voice').tap()
      await until(async () => (await voices(home.page)).length === left, 'removed')
      await sheetGone(home.page, 'voice-remove-sheet')
    }
    await home.id('friend-sheet').getByRole('status').filter({ hasText: 'Removed.' }).waitFor()
    assert.equal(await home.id('friend-sheet').getByTestId('person').count(), 0)
    await home.id('button-close-friend').tap()
    await home.id('patch-0').waitFor({ state: 'detached' })
    const kept = JSON.stringify(await stored(home.page)) + await home.page.evaluate(() => JSON.stringify({ ...localStorage }))
    assert.doesNotMatch(kept, /"lipstick"|"nosering"/, 'the look went with the voice')
    assert.equal(await mediaCount(home.page), 0)
    await home.ctx.close()
  },

  async 'the link page says when five voices are already waiting'() {
    const mail = mailbox()
    const home = await member(mail, {})
    const link = await makeLink(home)
    const [box] = mail.boxes.values()
    for (let i = 0; i < 5; i++) box.notes.set(randomBytes(16).toString('base64url'), Buffer.from([1]))
    const friend = await context(mail, {})
    await friend.page.goto(link)
    await record(friend.id, 900)
    await send(friend)
    await friend.id('look-problem').getByText('They have five waiting already. Try again once they’ve collected them.').waitFor()
    assert.equal(box.notes.size, 5, 'a sixth was not added')
    await friend.look('leave-full')
    await friend.ctx.close()
    await home.ctx.close()
  },

  async 'a stale second tab cannot erase a voice, and a removed voice never returns'() {
    const mail = mailbox()
    const home = await member(mail, {})
    const link = await makeLink(home)
    await goHome(home)
    const stale = await home.ctx.newPage()
    stale.on('pageerror', (error) => problems.push(error.message))
    await stale.goto(`${url}settings`)
    await stale.getByTestId('switch-high-contrast').waitFor()

    const friend = await context(mail, {})
    await friend.page.goto(link)
    await record(friend.id, 900)
    await send(friend, { skip: true })
    await friend.id('leave-sent').waitFor()
    const [box] = mail.boxes.values()
    await comeBack(home.page)
    await until(async () => (await voices(home.page)).length === 1, 'collected in tab A')
    const [original] = await voices(home.page)
    assert.equal(original.look, undefined, 'Skip and send leaves out the avatar')
    assert.equal(await mediaCount(home.page), 1)
    assert.equal(box.notes.size, 1, 'not deleted on the saving pass')

    await stale.getByTestId('switch-high-contrast').tap()
    await until(async () => (await stored(stale)).settings.highContrast && (await voices(stale)).length === 0, 'stale tab B saved its old store')
    assert.equal(box.notes.size, 1, 'the overwritten note is still on the server')
    await home.page.reload()
    await home.id('keyring').waitFor()
    await until(() => box.notes.size === 0, 'read-back on a later pass frees the server slot')
    await until(async () => (await voices(home.page)).length === 1, 'the stale overwrite was put right')
    assert.equal((await voices(home.page))[0].id, original.id)
    assert.equal((await voices(home.page))[0].mediaId, original.mediaId)
    assert.equal(await mediaCount(home.page), 1, 'recovery did not orphan another recording')

    // Even after the server copy has gone, an old tab cannot destroy the only local record.
    await stale.getByTestId('switch-high-contrast').tap()
    await until(async () => (await voices(stale)).length === 0, 'stale tab B saved again after server deletion')
    await stale.close()
    await home.page.reload()
    await home.id('keyring').waitFor()
    await until(async () => (await voices(home.page)).length === 1, 'the local recovery index restores it without the server')
    assert.equal((await voices(home.page))[0].mediaId, original.mediaId)
    assert.equal(await mediaCount(home.page), 1)

    await friend.id('button-leave-another').tap()
    await record(friend.id, 900)
    mail.failPut = true
    await send(friend, { skip: true })
    await friend.id('look-problem').waitFor()
    await friend.page.getByRole('button', { name: /^Try again/ }).tap()
    await friend.id('leave-sent').waitFor()
    await home.page.reload()
    await home.id('keyring').waitFor()
    await until(async () => (await voices(home.page)).length === 2, 'a second voice arrived')
    const added = (await voices(home.page)).find((note) => note.id !== original.id)
    assert.equal(added.look, undefined, 'retrying Skip and send must not attach an avatar')
    await home.id('button-keytags').tap()
    await home.id(`options-${added.id}`).tap()
    await home.id(`remove-${added.id}`).tap()
    await home.id('button-confirm-remove-voice').tap()
    await until(async () => (await voices(home.page)).length === 1, 'the member removed the second voice')
    await sheetGone(home.page, 'voice-remove-sheet')
    assert.equal(box.notes.size, 1, 'its server copy waits for the removal pass')
    await home.page.reload()
    await home.id('keyring').waitFor()
    await until(() => box.notes.size === 0, 'the tombstone deletes without fetching it back')
    assert.equal((await voices(home.page)).length, 1, 'the removed voice did not return')
    assert.equal(await mediaCount(home.page), 1, 'only the voice that is still wanted has media')
    await friend.ctx.close()
    await home.ctx.close()
  },

  async 'delete everything tries voice links first and warns when they stay on'() {
    const mail = mailbox()
    const home = await member(mail, {})
    const link = await makeLink(home)
    await home.id('button-close-ask-voice').tap()
    await sheetGone(home.page, 'ask-voice-sheet')
    await home.page.goto(`${url}settings`)
    mail.offline = true
    const started = Date.now()
    await home.id('button-reset-data').tap()
    await home.id('button-reset-confirm').tap()
    await home.id('input-name').waitFor()
    assert.ok(Date.now() - started < 5000, 'the local wipe never waits more than the two second closure attempt')
    await home.id('voice-wipe-warning').waitFor()
    const [box] = mail.boxes.values()
    assert.equal(box.stopped, false, 'an unreachable mailbox really did stay on')
    mail.offline = false

    const friend = await context(mail, {})
    await friend.page.goto(link)
    await record(friend.id, 900)
    await send(friend, { skip: true })
    await friend.id('leave-sent').waitFor()
    assert.equal(box.notes.size, 1, 'the warning is true: the old link can still accept a voice')
    await friend.ctx.close()
    await home.ctx.close()
  },

  async 'system Back closes the top layer and nothing more'() {
    const mail = mailbox()
    const home = await member(mail, {})
    const { page, id, ask } = home
    const shut = (key) => id(key).waitFor({ state: 'hidden' })
    await ask.tap()
    await id('way-link').tap()
    await id('button-make-voice-link').tap()
    await id('button-stop-voice-link').tap()
    await id('button-confirm-stop-voice-link').waitFor()
    await page.goBack()
    await shut('button-confirm-stop-voice-link')
    await id('voice-link-url').waitFor()
    await page.goBack()
    await id('way-link').waitFor()
    await page.goBack()
    await shut('ask-voice-sheet')
    assert.equal(new URL(page.url()).pathname, '/contacts')

    await ask.tap()
    await addFile(home)
    await shut('ask-voice-sheet')
    await id('nav-home').tap()
    await id('button-keytags').tap()
    await id('button-ask-voice').tap()
    await id('input-voice-name').waitFor()
    await page.goBack()
    await shut('ask-voice-sheet')
    await id('keytag-sheet').waitFor()
    const [note] = await voices(page)
    await id(`options-${note.id}`).tap()
    await id(`remove-${note.id}`).tap()
    await id('voice-remove-sheet').waitFor()
    await page.goBack()
    await shut('voice-remove-sheet')
    await id('keytag-sheet').waitFor()
    await page.goBack()
    await shut('keytag-sheet')
    assert.equal(new URL(page.url()).pathname, '/', 'still on Home')
    // Closed by its own button, a sheet leaves no step behind: one Back now goes to the page before.
    await id('button-keytags').tap()
    await id('button-close-keytags').tap()
    await shut('keytag-sheet')
    await page.goBack()
    await until(() => new URL(page.url()).pathname === '/contacts', 'back to Contacts')
    await home.ctx.close()
  },

  async 'a voice this phone cannot play can still be saved as a file'() {
    const mail = mailbox()
    const home = await member(mail, {})
    await home.ask.tap()
    await addFile(home)
    await sheetGone(home.page, 'ask-voice-sheet')
    await home.page.goto(url)
    await home.page.evaluate(() => {
      Object.defineProperty(HTMLMediaElement.prototype, 'play', {
        configurable: true,
        value: () => Promise.reject(new DOMException('Unsupported recording', 'NotSupportedError')),
      })
    })
    await home.id('button-keytags').tap()
    const [note] = await voices(home.page)
    await home.id('big-tag-90d').tap()
    await home.id(`save-${note.id}`).waitFor()
    assert.equal((await voices(home.page))[0].heardAtISO, undefined, 'a failed play is not marked heard')
    const waiting = home.page.waitForEvent('download')
    await home.id(`save-${note.id}`).tap()
    const download = await waiting
    assert.equal(download.suggestedFilename(), 'voice-note.wav')
    const saved = readFileSync(await download.path())
    const expected = wav(20).buffer
    assert.ok(saved.equals(expected), `the saved file is the original recording (${saved.length} bytes, expected ${expected.length})`)
    await home.ctx.close()
  },

  async 'small and sideways phones, with the keyboard up'() {
    for (const [width, height] of [[360, 640], [844, 390]]) {
      const mail = mailbox()
      const home = await member(mail, { width, height })
      const { page, id, ask, look } = home
      await ask.tap()
      await id('way-file').waitFor()
      await look('ways')
      await reachable(page, id('way-file'), `add a recording at ${width}`)
      await id('way-link').tap()
      await id('button-make-voice-link').tap()
      const link = (await id('voice-link-url').innerText()).trim()
      await look('link-made')
      await reachable(page, id('button-copy-voice-link'), `copy at ${width}`)
      await id('input-voice-words').tap()
      await page.setViewportSize({ width: Math.min(width, 360), height: 340 })
      await reachable(page, id('input-voice-words'), 'the words, above the keyboard')
      await reachable(page, id('button-copy-voice-link'), 'copy, above the keyboard')
      await page.setViewportSize({ width, height })
      await id('button-close-ask-voice').tap()

      await id('nav-home').tap()
      await look('home')
      await id('button-keytags').tap()
      await id('button-ask-voice').tap()
      await id('input-voice-name').tap()
      await page.setViewportSize({ width: Math.min(width, 360), height: 340 })
      await reachable(page, id('input-voice-name'), 'the name, above the keyboard')
      assert.ok(await id('input-voice-name').evaluate((el) => parseFloat(getComputedStyle(el).fontSize) >= 16), 'no zoom on focus')
      await id('input-voice-name').fill('Kim')
      await look('name-keyboard')
      await reachable(page, id('button-voice-name'), 'continue, above the keyboard')
      await page.setViewportSize({ width, height })
      await id('button-voice-name').tap()
      await addFile(home)
      await id('ask-voice-sheet').waitFor({ state: 'hidden' })
      await id('keytag-sheet').waitFor()
      await new Promise((done) => setTimeout(done, 650))
      const sheetBox = await id('keytag-sheet').boundingBox()
      assert.ok(sheetBox && sheetBox.y < height * 0.15, `the parent sheet recovers its height after the keyboard at ${width}`)
      await look('sheet')
      await reachable(page, id('big-tag-90d'), `the tag at ${width}`)

      const friend = await context(mail, { width, height })
      await friend.page.goto(link)
      await friend.id('leave-page').waitFor()
      await friend.id('button-record').waitFor()
      await friend.look('leave')
      await reachable(friend.page, friend.id('button-record'), `record at ${width}`)
      await friend.id('button-record').tap()
      await friend.id('record-time').waitFor()
      await friend.shot('leave-recording')
      await onScreen(friend.page, friend.id('button-stop-recording'), `stop at ${width}`)
      await new Promise((done) => setTimeout(done, 900))
      await friend.id('button-stop-recording').tap()
      await friend.id('button-use-recording').waitFor()
      await friend.look('leave-review')
      await onScreen(friend.page, friend.id('button-use-recording'), `send at ${width}`)
      await friend.id('button-use-recording').filter({ hasText: 'Next' }).tap()
      await friend.id('look-page').waitFor()
      await friend.look('look')
      if (height > 600) await onScreen(friend.page, friend.id('button-look-done'), `send with a look at ${width}`)
      else await reachable(friend.page, friend.id('button-look-done'), `send with a look at ${width}`)
      await friend.ctx.close()
      await home.ctx.close()
    }
  },

  async 'a slow microphone never says it is recording before it is'() {
    const mail = mailbox()
    const home = await member(mail)
    const link = await makeLink(home)
    const friend = await context(mail)
    // A busy phone can take a second to start capturing. Here it always takes 1.5 seconds.
    await friend.ctx.addInitScript(() => {
      const start = MediaRecorder.prototype.start
      window.__early = 0
      MediaRecorder.prototype.start = function (...args) {
        this.addEventListener('start', () => { window.__capturing = true })
        const look = () => {
          if (window.__capturing) return
          if (document.querySelector('[data-testid=record-time]')) window.__early++
          requestAnimationFrame(look)
        }
        look()
        setTimeout(() => start.apply(this, args), 1500)
      }
    })
    await friend.page.goto(link)
    // The least anyone would wait: sound under half a second is refused.
    await record(friend.id, 900)
    assert.equal(await friend.page.evaluate(() => window.__early), 0, 'the clock waits for the microphone')
    await friend.ctx.close()
    await home.ctx.close()
  },

  async 'a stalled microphone releases its tracks and lets the visitor try again'() {
    const mail = mailbox()
    const home = await member(mail)
    const link = await makeLink(home)
    const friend = await context(mail)
    await friend.page.clock.install()
    await friend.ctx.addInitScript(() => {
      const start = MediaRecorder.prototype.start
      MediaRecorder.prototype.start = function () {
        MediaRecorder.prototype.start = start
        window.stalled = this
      }
    })
    await friend.page.goto(link)
    await friend.id('button-record').tap()
    await friend.page.waitForFunction(() => Boolean(window.stalled))
    assert.equal(await friend.id('record-time').count(), 0)
    await friend.page.clock.fastForward(10_000)
    await friend.page.getByText('The microphone didn’t start. Tap to try again.').waitFor()
    assert.deepEqual(await friend.page.evaluate(() => window.stalled.stream.getTracks().map((track) => track.readyState)), ['ended'])
    await record(friend.id, 900)
    await friend.ctx.close()
    await home.ctx.close()
  },

  async 'a tap on a ring tag opens it, swipes scroll without stopping the voice, and a slow phone keeps up'() {
    const mail = mailbox()
    const home = await member(mail, { motion: 'no-preference', height: 640 })
    const { page, id, ask } = home
    await ask.tap()
    await addFile(home)
    await id('ask-voice-sheet').waitFor({ state: 'hidden' })
    await page.goto(url)
    await id('keyring').waitFor()
    await new Promise((done) => setTimeout(done, 3000))
    const ring = await page.locator('canvas').first().boundingBox()
    let opened = false
    for (let down = 0.75; down > 0.3 && !opened; down -= 0.1) {
      for (let across = 0.3; across < 0.75 && !opened; across += 0.1) {
        await page.touchscreen.tap(ring.x + ring.width * across, ring.y + ring.height * down)
        await new Promise((done) => setTimeout(done, 450))
        opened = await id('keytag-sheet').isVisible()
      }
    }
    assert.ok(opened, 'a tap on the ring opens the keytags')

    await id('pick-tag-90d').tap()
    const [note] = await voices(page)
    const slow = await page.context().newCDPSession(page)
    await slow.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await id('big-tag-90d').tap()
    await page.locator('[data-testid=tag-voice][data-playing=true]').waitFor()
    // The covered Home canvas must not compete with the voice playing in the sheet.
    const paints = await page.locator('[data-testid=keyring] canvas').evaluateHandle((canvas) => {
      const ctx = canvas.getContext('2d')
      const clear = ctx.clearRect.bind(ctx)
      const counts = { draws: 0 }
      ctx.clearRect = (...args) => { counts.draws++; clear(...args) }
      return counts
    })
    const frames = await page.evaluate(() => new Promise((done) => {
      const gaps = []
      let last = performance.now()
      const step = (now) => {
        gaps.push(now - last)
        last = now
        if (gaps.length < 90) requestAnimationFrame(step)
        else done(gaps.sort((a, b) => a - b))
      }
      requestAnimationFrame(step)
    }))
    console.log(`frames while playing at quarter speed: median ${frames[45].toFixed(1)} ms, 95th ${frames[85].toFixed(1)} ms`)
    assert.ok(frames[45] < 34, 'at least thirty frames a second')
    const { draws } = await paints.jsonValue()
    assert.ok(draws <= 1, `only the heard mark may repaint the covered keyring, got ${draws} draws`)
    await home.shot('sheet-playing-slow')
    await slow.send('Emulation.setCPUThrottlingRate', { rate: 1 })

    const panel = page.locator('[data-testid=keytag-sheet] .overflow-y-auto')
    const scrolled = () => panel.evaluate((el) => el.scrollTop)
    await id(`play-${note.id}`).scrollIntoViewIfNeeded()
    const track = page.locator(`[data-testid=voice-${note.id}] [role=slider]`)
    await track.waitFor({ state: 'attached' })
    const rail = await page.locator(`[data-testid=voice-${note.id}] [dir=ltr]`).boundingBox()
    const before = await scrolled()
    await swipe(page, { x: rail.x + rail.width / 2, y: rail.y + rail.height / 2 }, { x: rail.x + rail.width / 2, y: rail.y - 220 })
    await until(async () => (await scrolled()) > before + 60, 'a swipe that starts on the scrubber still scrolls')
    assert.equal(await id('tag-voice').getAttribute('data-playing'), 'true', 'and the voice carries on')
    const covered = await paints.jsonValue()
    await id('button-close-keytags').tap()
    await sheetGone(page, 'keytag-sheet')
    await until(async () => (await paints.jsonValue()).draws > covered.draws + 1, 'the keyring wakes when the sheet closes')
    await home.ctx.close()
  },

  async 'fits at 320 dark and 390 light, at twice the text size'() {
    for (const [width, height, colorScheme] of [[320, 640, 'dark'], [390, 844, 'light']]) {
      const mail = mailbox()
      const home = await member(mail, { width, height, colorScheme })
      const { page, id, ask, look } = home
      await look('contacts')
      await large(page, `contacts ${width}`)
      await ask.tap()
      await id('way-link').waitFor()
      await look('ways')
      await large(page, `ways ${width}`)
      await id('way-link').tap()
      await id('button-make-voice-link').tap()
      await id('voice-link-url').waitFor()
      const link = (await id('voice-link-url').innerText()).trim()
      await look('link-made')
      await large(page, `link ${width}`)
      await id('button-voice-back').tap()
      await id('way-file').tap()
      await id('input-voice-file').setInputFiles(wav())
      await id('button-keep-file').tap()
      await id('button-voice-done').tap()
      await page.goto(url)
      await look('home-voice')
      await large(page, `home ${width}`)
      await id('button-keytags').tap()
      await id('keytag-sheet').waitFor()
      await look('sheet')
      await large(page, `sheet ${width}`)

      const friend = await context(mail, { width, height, colorScheme })
      await friend.page.goto(link)
      await friend.id('leave-page').waitFor()
      await friend.id('button-record').waitFor()
      await friend.look('leave')
      await large(friend.page, `leave ${width}`)
      await record(friend.id)
      await friend.look('leave-review')
      await large(friend.page, `leave review ${width}`)
      await friend.id('button-use-recording').filter({ hasText: 'Next' }).tap()
      await friend.id('look-page').waitFor()
      await friend.look('look')
      await large(friend.page, `look ${width}`)
      await friend.ctx.close()
      await home.ctx.close()
    }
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
assert.deepEqual(wide, [], 'every screen fits across at twice the text size')
assert.deepEqual(outside, [], 'nothing left the phone but the mailbox')
assert.equal(failures, 0, `${failures} failed`)
await browser.close()
process.exit(0)
