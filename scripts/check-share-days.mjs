// Share your days: the picture holds only the words on it, the very file on screen is what goes, nothing goes before
// the phone's own share sheet, and discreet mode shows no way in. Synthetic data in throwaway browser profiles.
// Only the local build is reachable, and the phone's share sheet is replaced: nothing is ever sent.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome' })
// Still day 89 for a member who stopped at noon. The clock runs, so this leaves a slow machine ten minutes to look.
const NOW = new Date('2026-12-28T11:49:10+11:00')
const shots = process.env.RC_SCREENSHOTS

async function phone(width, height, scheme, { sharing = true, worker = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, colorScheme: scheme, acceptDownloads: true,
    reducedMotion: 'reduce', timezoneId: 'Australia/Melbourne', locale: 'en-AU', serviceWorkers: worker ? 'allow' : 'block',
  })
  await ctx.route('**/*', (route) => (route.request().url().startsWith(url) && !route.request().url().startsWith(`${url}api/`) ? route.continue() : route.abort()))
  await ctx.addInitScript(({ sharing, scheme }) => {
    localStorage.setItem('theme', scheme)
    window.sent = []
    window.pictures = new Map()
    const make = URL.createObjectURL.bind(URL)
    URL.createObjectURL = (blob) => {
      const made = make(blob)
      window.pictures.set(made, blob)
      return made
    }
    const define = (name, value) => Object.defineProperty(navigator, name, { configurable: true, value })
    define('canShare', sharing ? (data) => Boolean(data?.files?.length) : undefined)
    define('share', sharing ? async (data) => {
      window.sent.push(data)
      if (window.refuse) throw new DOMException('Synthetic', window.refuse)
    } : undefined)
    if (!sharing) { delete Navigator.prototype.canShare; delete Navigator.prototype.share; delete navigator.canShare; delete navigator.share }
  }, { sharing, scheme })
  const page = await ctx.newPage()
  page.setDefaultTimeout(15_000)
  const problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  await page.clock.install({ time: NOW })
  const id = (key) => page.getByTestId(key)
  const change = (source) => page.evaluate((source) => new Promise((done, fail) => {
    const request = indexedDB.open('keyval-store')
    request.onsuccess = () => {
      const store = request.result.transaction('keyval', 'readwrite').objectStore('keyval')
      const get = store.get('recovery-companion-storage')
      get.onsuccess = () => {
        const value = typeof get.result === 'string' ? JSON.parse(get.result) : get.result
        new Function('state', source)(value.state)
        const put = store.put(typeof get.result === 'string' ? JSON.stringify(value) : value, 'recovery-companion-storage')
        put.onsuccess = () => { request.result.close(); done() }
        put.onerror = () => fail(put.error)
      }
    }
  }), source)
  await page.goto(url)
  await id('input-name').fill('Zebediah')
  await id('input-clean-date').fill('2026-09-29')
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).tap()
  await id('button-keytags').waitFor()
  await page.waitForFunction(() => new Promise((done) => {
    const request = indexedDB.open('keyval-store')
    request.onsuccess = () => {
      const get = request.result.transaction('keyval').objectStore('keyval').get('recovery-companion-storage')
      get.onsuccess = () => { request.result.close(); done(JSON.stringify(get.result ?? '').includes('seen-baseline')) }
    }
  }))
  /** Reopens More with this clean date, and whatever else is changed. */
  const more = async (cleanDate, extra = '') => {
    await change(`state.profile.cleanDate = ${JSON.stringify(cleanDate)}; ${extra}`)
    await page.goto(`${url}more`)
    await id('more-achievements').waitFor()
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('light')), scheme === 'light')
  }
  const says = async (words) => {
    await page.getByRole('img', { name: `The picture. It says: ${words}`, exact: true }).waitFor()
    await page.waitForFunction(() => document.querySelector('[data-testid=share-days-picture]')?.naturalWidth === 1080)
  }
  const photo = async (name) => {
    if (!shots) return
    await page.waitForTimeout(700)
    await page.screenshot({ path: join(shots, `${name}-${width}-${scheme}.png`) })
  }
  const end = async () => {
    assert.deepEqual(problems, [])
    await ctx.close()
  }
  return { ctx, page, id, more, says, photo, end }
}

/** What went to the share sheet, checked against what was on screen. */
const lastSent = (page) => page.evaluate(async () => {
  const data = window.sent.at(-1)
  const [file] = data.files
  const bytes = new Uint8Array(await file.arrayBuffer())
  const chunks = []
  const view = new DataView(bytes.buffer)
  for (let at = 8; at < bytes.length; at += view.getUint32(at) + 12) chunks.push(String.fromCharCode(...bytes.slice(at + 4, at + 8)))
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1080
  const paper = canvas.getContext('2d')
  paper.drawImage(await createImageBitmap(file), 0, 0)
  const pixels = paper.getImageData(0, 0, 1080, 1080).data
  // The box the light ink fills, to prove there are words and that they keep inside the card.
  let left = 1080, right = 0, top = 1080, bottom = 0
  for (let y = 0; y < 1080; y++) for (let x = 0; x < 1080; x++) {
    if (pixels[(y * 1080 + x) * 4] < 150) continue
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y)
  }
  return {
    keys: Object.keys(data), files: data.files.length, name: file.name, type: file.type, chunks: [...new Set(chunks)],
    same: window.pictures.get(document.querySelector('[data-testid=share-days-picture]').src) === file,
    text: new TextDecoder('latin1').decode(bytes), box: { left, right, top, bottom },
  }
})

async function sharing(width, height, scheme) {
  const { page, id, more, says, photo, end } = await phone(width, height, scheme)
  const share = async () => {
    const before = await page.evaluate(() => window.sent.length)
    await id('button-share-days').tap()
    await page.waitForFunction((n) => window.sent.length === n + 1, before)
    const sent = await lastSent(page)
    assert.deepEqual(sent.keys, ['files'], 'something went along with the picture')
    assert.equal(sent.files, 1)
    assert.equal(sent.type, 'image/png')
    assert.ok(sent.same, 'what went is not the picture on screen')
    assert.deepEqual(sent.chunks.filter((kind) => /tEXt|zTXt|iTXt|eXIf|tIME/.test(kind)), [], 'the file carries words or a time inside it')
    assert.doesNotMatch(sent.text, /recovery|companion|zebediah/i)
    const { left, right, top, bottom } = sent.box
    assert.ok(left >= 90 && right <= 990 && top >= 150 && bottom <= 930, `the words leave the margins: ${JSON.stringify(sent.box)}`)
    assert.ok(Math.abs(left + right - 1080) < 40 && Math.abs(top + bottom - 1080) < 90, `the words are off centre: ${JSON.stringify(sent.box)}`)
    return sent.name
  }

  // From More, in two taps, with every control in reach and no scrolling.
  await more('2026-09-29T12:00:00+11:00')
  await id('more-share-days').scrollIntoViewIfNeeded()
  await photo('more')
  await id('more-share-days').tap()
  await says('89 days clean')
  assert.equal(await page.evaluate(() => window.sent.length), 0, 'something was shared before it was asked for')
  await page.waitForTimeout(600)
  for (const key of ['button-share-days', 'button-close-share-days', 'share-days-picture']) {
    const box = await id(key).boundingBox()
    assert.ok(box.height >= 44 && box.y >= 0 && box.y + box.height <= height, `${key} is out of reach`)
  }
  assert.equal(await share(), '89-days.png')

  // The day turns over with the sheet open: the card on screen, and what goes, follow it.
  await page.clock.fastForward(660_000)
  await says('90 days clean')
  assert.equal(await share(), '90-days.png')
  await photo('share-90')

  // Changing their mind is not a failure. A phone that refuses offers to save it instead.
  await page.evaluate(() => { window.refuse = 'AbortError' })
  await share()
  assert.equal(await id('share-days-problem').textContent(), '')
  assert.equal(await id('button-share-days').textContent(), 'Share')
  await page.evaluate(() => { window.refuse = 'NotAllowedError' })
  await share()
  await id('share-days-problem').getByText('Save it, then send it').waitFor()
  await photo('refused')
  const [kept] = await Promise.all([page.waitForEvent('download'), id('button-share-days').tap()])
  assert.equal(kept.suggestedFilename(), '90-days.png')
  await page.goBack()
  await id('share-days-sheet').waitFor({ state: 'detached' })
  // Opened again, it starts afresh: a drawing that failed is tried again, and says nothing of last time.
  await page.evaluate(() => {
    window.toBlob = HTMLCanvasElement.prototype.toBlob
    HTMLCanvasElement.prototype.toBlob = (done) => done(null)
  })
  await id('more-share-days').tap()
  await id('share-days-problem').getByText('couldn’t be made').waitFor()
  assert.ok(await id('button-share-days').isDisabled(), 'there is no picture to share')
  await id('button-close-share-days').tap()
  await id('share-days-sheet').waitFor({ state: 'detached' })
  await page.evaluate(() => { HTMLCanvasElement.prototype.toBlob = window.toBlob })
  await id('more-share-days').tap()
  await says('90 days clean')
  assert.equal(await id('share-days-problem').textContent(), '')
  assert.equal(await id('button-share-days').textContent(), 'Share')
  await page.goBack()
  await id('share-days-sheet').waitFor({ state: 'detached' })
  assert.equal(new URL(page.url()).pathname, '/more', 'Back left the page under the sheet')

  for (const [cleanDate, words, name] of [
    ['2026-12-28T08:00:00+11:00', 'Day one clean', 'day-one.png'],
    ['2026-12-27T08:00:00+11:00', '1 day clean', '1-day.png'],
    ['1993-03-08T08:00:00+11:00', '12,348 days clean', '12348-days.png'],
  ]) {
    await more(cleanDate)
    await id('more-share-days').tap()
    await says(words)
    assert.equal(await share(), name)
    await photo(name.replace('.png', ''))
  }

  // From the keytags, over them, and Back returns to them.
  await page.goto(url)
  await id('button-keytags').tap()
  await id('button-share-from-tag').tap()
  await says('12,348 days clean')
  await share()
  await page.goBack()
  await id('share-days-sheet').waitFor({ state: 'detached' })
  await id('keytag-sheet').waitFor()
  await photo('keytags')

  // No way in when there is nothing to count, or on a phone other people see.
  await more('2031-01-01')
  assert.equal(await id('more-share-days').count(), 0, 'offered without a clean date')
  await more('2026-09-29', 'state.settings.discreetMode = true')
  assert.equal(await id('more-share-days').count(), 0, 'offered in discreet mode')
  assert.equal(await page.getByText(/clean/i).count(), 0, 'More names clean time in discreet mode')
  await end()
}

/** No signal, on a phone that cannot share pictures: it is still made, and saved. */
async function saving() {
  const { ctx, page, id, more, says, photo, end } = await phone(360, 640, 'light', { sharing: false, worker: true })
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) await new Promise((done) => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }))
  })
  await ctx.setOffline(true)
  await more('2026-09-29T08:00:00+11:00')
  await id('more-share-days').tap()
  await says('90 days clean')
  assert.ok(await page.evaluate(() => document.fonts.check('500 100px "Newsreader Variable"', '90')), 'the card was drawn without its own type')
  assert.equal(await id('button-share-days').textContent(), 'Save the picture')
  await id('share-days-problem').getByText('Save it, then send it').waitFor()
  const button = await id('button-share-days').boundingBox()
  assert.ok(button.y + button.height <= 640, 'saving is out of reach')
  await photo('save')
  const [kept] = await Promise.all([page.waitForEvent('download'), id('button-share-days').tap()])
  assert.equal(kept.suggestedFilename(), '90-days.png')
  await end()
}

try {
  const runs = await Promise.allSettled([sharing(360, 640, 'dark'), sharing(390, 844, 'light'), saving()])
  const failed = runs.filter((run) => run.status === 'rejected').map((run) => run.reason)
  if (failed.length) throw new AggregateError(failed, failed.map((error) => error.stack).join('\n'))
  console.log('PASS share your days')
} finally {
  await browser.close()
  await server.close()
}
process.exit(0)
