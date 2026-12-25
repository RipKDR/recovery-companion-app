// Voices on the keytags: a private link, the page behind it, recording here, adding a file, and listening.
// Invented data only. The mailbox is answered here, the microphone is Chrome's fake one, and other origins are blocked.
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
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, reducedMotion: motion, locale: 'en-AU', permissions: ['microphone'], serviceWorkers: offline ? 'allow' : 'block', userAgent })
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
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
  await id('nav-home').waitFor()
  await page.goto(`${url}contacts`)
  await id('button-add-contact').click()
  await id('input-contact-name').fill('Sam')
  await id('input-contact-phone').fill('0400 000 000')
  await id('button-save-contact').click()
  const ask = page.locator('[data-testid^="button-voice-"]').first()
  await ask.waitFor()
  return { ...made, ask }
}

async function makeLink({ id, ask }) {
  await ask.click()
  await id('way-link').click()
  await id('button-make-voice-link').click()
  return (await id('voice-link-url').innerText()).trim()
}

async function record(id, wait = 1400) {
  await id('button-record').click()
  await id('record-time').waitFor()
  await new Promise((done) => setTimeout(done, wait))
  await id('button-stop-recording').click()
  await id('button-use-recording').waitFor()
}

/** Home without a reload, then the app is looked at again, which is when it collects. */
async function goHome({ page, id }) {
  await page.keyboard.press('Escape')
  await id('ask-voice-sheet').waitFor({ state: 'hidden' })
  await id('nav-home').click()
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
  await friend.look('leave')
  await friend.id('button-record').click()
  await friend.id('record-time').waitFor()
  await new Promise((done) => setTimeout(done, 900))
  await friend.shot('leave-recording')
  await friend.id('button-stop-recording').click()
  await friend.id('button-listen-back').click()
  await friend.look('leave-review')
  mail.failPut = true
  await friend.id('button-use-recording').click()
  await friend.id('leave-problem').waitFor()
  assert.equal(await friend.id('button-use-recording').innerText(), 'Try again', 'the recording is still in hand')
  await friend.id('button-use-recording').click()
  await friend.id('leave-sent').waitFor()
  await friend.look('leave-sent')
  const [box] = mail.boxes.values()
  assert.equal(box.notes.size, 1)

  await comeBack(home.page)
  await home.id('voice-arrived').getByText('Sam left you their voice. Tap your 90 days keytag.').waitFor()
  await until(() => box.notes.size === 0, 'collected from the server once saved')
  assert.match(await home.id('keyring').getAttribute('aria-label'), /Voices on: 90 days\. Not heard yet: 90 days\./)
  await home.look('home-arrived')

  await home.id('button-keytags').click()
  await home.id('keytag-sheet').waitFor()
  const [note] = await voices(home.page)
  assert.equal(note.from, 'Sam')
  assert.equal(note.tagId, '90d')
  assert.equal(note.source, 'link')
  assert.equal(note.heardAtISO, undefined, 'nothing plays without a tap')
  assert.equal(await home.id('tag-voice').getAttribute('data-playing'), 'false')
  await home.look('sheet-waiting')
  await home.id('big-tag-90d').click()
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
  await home.id('button-keytags').click()
  await home.id('big-tag-90d').click()
  await home.page.locator('[data-testid=tag-voice][data-playing=true]').waitFor()
  assert.equal((await voices(home.page)).length, 1, 'once, not twice')
  await home.ctx.setOffline(false)
  await friend.ctx.close()
  await home.ctx.close()
}

const CASES = {
  'link, leave, collect, play, reload and play offline, with motion': () => trip('no-preference'),
  'the same with reduced motion': () => trip('reduce'),

  async 'record here, add a file, move, remove, and turn the link off'() {
    const mail = mailbox()
    const home = await member(mail, {})
    const { page, id, ask, look } = home
    const link = await makeLink(home)
    await id('button-voice-back').click()
    await id('way-here').click()
    await record(id)
    await look('record-here')
    await id('button-use-recording').click()
    await id('button-voice-done').click()
    await ask.click()
    await id('way-file').click()
    await id('input-voice-file').setInputFiles({ name: 'no.txt', mimeType: 'text/plain', buffer: Buffer.from('not sound') })
    await id('voice-file-problem').waitFor()
    await id('input-voice-file').setInputFiles(wav())
    await look('add-file')
    await id('button-keep-file').click()
    await id('button-voice-done').click()
    await until(async () => (await voices(page)).length === 2, 'both kept')
    assert.deepEqual((await voices(page)).map((note) => note.source).sort(), ['file', 'here'])

    await page.goto(url)
    await id('button-keytags').click()
    await look('sheet-two')
    const newest = (await voices(page)).find((note) => note.source === 'file')
    await id(`options-${newest.id}`).click()
    await look('sheet-options')
    await id(`move-${newest.id}-30d`).click()
    await until(async () => (await voices(page)).some((note) => note.tagId === '30d'), 'moved')
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'keytag-voices', 'focus stays with the list')
    await id('pick-tag-30d').click()
    await id(`options-${newest.id}`).click()
    await id(`remove-${newest.id}`).click()
    await look('remove')
    await id('button-confirm-remove-voice').click()
    await until(async () => (await voices(page)).length === 1, 'removed')

    await page.goto(`${url}contacts`)
    await ask.click()
    await id('way-link').click()
    await id('button-stop-voice-link').click()
    await id('button-confirm-stop-voice-link').click()
    await until(async () => Object.keys((await stored(page)).voiceLinks).length === 0, 'the link is off')
    assert.ok([...mail.boxes.values()].every((box) => box.stopped))

    const friend = await context(mail, {})
    await friend.page.goto(link)
    await record(friend.id, 900)
    await friend.id('button-use-recording').click()
    await friend.page.getByRole('heading', { name: 'This link is off' }).waitFor()
    await friend.ctx.close()
    await home.ctx.close()
  },

  async 'removing a contact closes their link, and discreet mode leaves no trace on Home'() {
    const mail = mailbox()
    const home = await member(mail, {})
    const { page, id, ask } = home
    await ask.click()
    await id('way-file').click()
    await id('input-voice-file').setInputFiles(wav())
    await id('button-keep-file').click()
    await id('button-voice-done').click()
    await makeLink(home)
    await page.keyboard.press('Escape')
    await page.locator('[data-testid^="button-edit-contact-"]').first().click()
    await page.locator('[data-testid^="button-delete-contact-"]').click()
    await id('button-confirm-delete').click()
    await until(async () => Object.keys((await stored(page)).voiceLinks).length === 0, 'their link is closed')
    assert.ok([...mail.boxes.values()].every((box) => box.stopped))
    assert.equal((await voices(page)).length, 1, 'what they left stays')
    await page.goto(`${url}settings`)
    await id('switch-discreet-mode').click()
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
    await deaf.id('button-record').click()
    await deaf.id('record-refused').waitFor()
    await deaf.id('input-leave-file').setInputFiles(wav())
    await deaf.look('leave-refused')
    await deaf.id('button-send-file').click()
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

  async 'fits at 320 dark and 390 light, at twice the text size'() {
    for (const [width, height, colorScheme] of [[320, 640, 'dark'], [390, 844, 'light']]) {
      const mail = mailbox()
      const home = await member(mail, { width, height, colorScheme })
      const { page, id, ask, look } = home
      await look('contacts')
      await large(page, `contacts ${width}`)
      await ask.click()
      await id('way-link').waitFor()
      await look('ways')
      await large(page, `ways ${width}`)
      await id('way-link').click()
      await id('button-make-voice-link').click()
      await id('voice-link-url').waitFor()
      const link = (await id('voice-link-url').innerText()).trim()
      await look('link-made')
      await large(page, `link ${width}`)
      await id('button-voice-back').click()
      await id('way-file').click()
      await id('input-voice-file').setInputFiles(wav())
      await id('button-keep-file').click()
      await id('button-voice-done').click()
      await page.goto(url)
      await look('home-voice')
      await large(page, `home ${width}`)
      await id('button-keytags').click()
      await id('keytag-sheet').waitFor()
      await look('sheet')
      await large(page, `sheet ${width}`)

      const friend = await context(mail, { width, height, colorScheme })
      await friend.page.goto(link)
      await friend.look('leave')
      await large(friend.page, `leave ${width}`)
      await record(friend.id)
      await friend.look('leave-review')
      await large(friend.page, `leave review ${width}`)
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
