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
  const mail = { boxes: new Map(), calls: [], failPut: false }
  mail.serve = async (route) => {
    const request = route.request()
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
      if (mail.failPut) {
        mail.failPut = false
        return done(503, '{}')
      }
      if (box.stopped) return done(403, '{}')
      if (createHash('sha256').update(token).digest('base64url') !== box.w) return done(401, '{}')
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

/** Home without a reload, then the app is looked at again, which is when it collects. */
async function goHome({ page, id }) {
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
  await pause(1200)
  await friend.look('leave')
  await friend.id('button-record').tap()
  await friend.id('record-time').waitFor()
  await new Promise((done) => setTimeout(done, 900))
  await friend.shot('leave-recording')
  await friend.id('button-stop-recording').tap()
  await friend.id('button-listen-back').tap()
  await friend.look('leave-review')
  mail.failPut = true
  await friend.id('button-use-recording').tap()
  await friend.id('leave-problem').waitFor()
  assert.equal(await friend.id('button-use-recording').innerText(), 'Try again', 'the recording is still in hand')
  await friend.id('button-use-recording').tap()
  await friend.id('leave-sent').waitFor()
  await friend.look('leave-sent')
  const [box] = mail.boxes.values()
  assert.equal(box.notes.size, 1)

  await comeBack(home.page)
  await home.id('voice-arrived').getByText('Sam left you their voice. Tap your 90 days keytag.').waitFor()
  await until(() => box.notes.size === 0, 'collected from the server once saved')
  assert.match(await home.id('keyring').getAttribute('aria-label'), /Voices on: 90 days\. Not heard yet: 90 days\./)
  await home.look('home-arrived')

  await home.id('button-keytags').tap()
  await home.id('keytag-sheet').waitFor()
  const [note] = await voices(home.page)
  assert.equal(note.from, 'Sam')
  assert.equal(note.tagId, '90d')
  assert.equal(note.source, 'link')
  assert.equal(note.heardAtISO, undefined, 'nothing plays without a tap')
  assert.equal(await home.id('tag-voice').getAttribute('data-playing'), 'false')
  await home.look('sheet-waiting')
  await home.id('big-tag-90d').tap()
  await home.page.locator('[data-testid=tag-voice][data-playing=true]').waitFor()
  await until(async () => (await voices(home.page))[0].heardAtISO, 'heard once it really started')
  if (motion === 'reduce') {
    assert.equal(await home.id('tag-voice').evaluate((el) => el.style.transform), '', 'no sway with reduced motion')
    await home.shot('sheet-playing')
  } else {
    await until(async () => (await home.id('tag-voice').evaluate((el) => el.style.transform)).includes('rotate'), 'the tag sways')
    await home.shot('sheet-playing-a')
    await new Promise((done) => setTimeout(done, 350))
    await home.shot('sheet-playing-b')
  }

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

async function addFile({ id }) {
  await id('way-file').tap()
  await id('input-voice-file').setInputFiles(wav(20))
  await id('button-keep-file').tap()
  await id('button-voice-done').tap()
}

import { readdirSync, writeFileSync } from 'node:fs'
const round = process.argv[2] || 'round1'
const dir = join(out, round)
mkdirSync(dir, { recursive: true })
const pause = (ms) => new Promise((done) => setTimeout(done, ms))

/** Speech-like: bursts of loudness with gaps, so the sway and rings look as they would. */
function talk(seconds = 24, rate = 8000) {
  const file = wav(seconds, rate).buffer
  for (let i = 0; i < rate * seconds; i++) {
    const t = i / rate
    const loud = Math.max(0.03, Math.sin(t * 5.1) ** 2 * (Math.sin(t * 1.3) > -0.4 ? 1 : 0.05))
    file.writeInt16LE(Math.round(Math.sin(i / 3) * 14000 * loud), 44 + i * 2)
  }
  return { name: 'talk.wav', mimeType: 'audio/wav', buffer: file }
}

for (const [width, height, colorScheme] of [[390, 844, 'dark'], [390, 844, 'light'], [320, 640, 'dark']]) {
  const tag = `${width}-${colorScheme}`
  const mail = mailbox()
  const home = await member(mail, { width, height, colorScheme, motion: 'no-preference' })
  const { page, id, ask } = home
  let n = 0
  const snap = async (p, name, wait = 700) => {
    await p.evaluate((light) => document.documentElement.classList.toggle('light', light), colorScheme === 'light')
    await pause(wait)
    await p.screenshot({ path: join(dir, `${tag}-${String(++n).padStart(2, '0')}-${name}.png`) })
  }
  await snap(page, 'contacts')
  const link = await makeLink(home)
  await snap(page, 'link')
  await id('button-voice-back').tap()
  await snap(page, 'ways', 500)
  await id('way-here').tap()
  await snap(page, 'here-ready')
  await id('button-record').tap()
  await id('record-time').waitFor()
  await snap(page, 'here-recording', 1500)
  await id('button-stop-recording').tap()
  await id('button-use-recording').waitFor()
  await snap(page, 'here-review')
  await id('button-use-recording').tap()
  await snap(page, 'done')
  await id('button-voice-done').tap()
  await ask.tap()
  await id('way-file').tap()
  await id('input-voice-file').setInputFiles(talk())
  await id('button-keep-file').waitFor()
  await snap(page, 'add-file')
  await id('button-close-ask-voice').tap()

  const friend = await context(mail, { width, height, colorScheme, motion: 'no-preference' })
  await friend.page.goto(link)
  await friend.id('leave-page').waitFor()
  await snap(friend.page, 'leave')
  await friend.id('button-record').tap()
  await friend.id('record-time').waitFor()
  await snap(friend.page, 'leave-recording', 1800)
  await friend.id('button-stop-recording').tap()
  await friend.id('button-use-recording').waitFor()
  await snap(friend.page, 'leave-review')
  await friend.id('button-use-recording').tap()
  await friend.id('leave-sent').waitFor()
  await snap(friend.page, 'leave-sent-mid', 180)
  await snap(friend.page, 'leave-sent')
  await friend.page.goto(`${url}leave#1.short`)
  await pause(1200)
  await snap(friend.page, 'leave-half')
  await friend.ctx.close()

  await goHomeFrom(home)
  await comeBack(page)
  await id('voice-arrived').getByText('left you their voice').waitFor()
  await snap(page, 'home-arrived', 2500)
  await id('button-keytags').tap()
  await id('keytag-sheet').waitFor()
  await snap(page, 'sheet-waiting')
  await id('big-tag-90d').tap()
  await snap(page, 'playing-a', 500)
  await snap(page, 'playing-b', 330)
  await snap(page, 'playing-c', 420)
  const panel = page.locator('[data-testid=keytag-sheet] .overflow-y-auto')
  await panel.evaluate((el) => el.querySelector('#keytag-voices').scrollIntoView())
  await snap(page, 'list-playing', 500)
  const first = page.locator('[data-testid^=options-]').first()
  await first.tap()
  await snap(page, 'list-options')
  await page.locator('[data-testid^=remove-]:visible').first().tap()
  await snap(page, 'remove')
  await home.ctx.close()
}

// Tiles, eight screens to a sheet, to be looked at together.
const sheet = await browser.newPage()
for (const tag of ['390-dark', '390-light', '320-dark']) {
  const files = readdirSync(dir).filter((f) => f.startsWith(tag) && f.endsWith('.png') && !f.includes('sheetof')).sort()
  const [w, h] = tag.startsWith('320') ? [320, 640] : [390, 844]
  for (let i = 0; i * 8 < files.length; i++) {
    const tiles = files.slice(i * 8, i * 8 + 8).map((f) => `<figure style="margin:0"><figcaption style="font:12px sans-serif;color:#0f0;background:#000">${f.slice(tag.length + 1, -4)}</figcaption><img width="${w}" src="data:image/png;base64,${readFileSync(join(dir, f)).toString('base64')}"></figure>`)
    await sheet.setViewportSize({ width: w * 4 + 24, height: (h + 16) * 2 + 8 })
    await sheet.setContent(`<body style="margin:0;background:#f0f;display:grid;grid-template-columns:repeat(4,${w}px);gap:8px">${tiles.join('')}</body>`)
    await sheet.screenshot({ path: join(dir, `sheetof-${tag}-${i + 1}.png`) })
  }
}
console.log('problems', problems, 'outside', outside.length, readdirSync(dir).filter((f) => f.startsWith('sheetof')))
await browser.close(); process.exit(0)

async function goHomeFrom({ id }) {
  await id('nav-home').tap()
  await id('keyring').waitFor()
}
