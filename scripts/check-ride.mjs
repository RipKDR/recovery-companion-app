// Synthetic member. No API requests, external services, or calls.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome' })
try {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })
  await ctx.route('**/*', route => route.request().url().startsWith(url) && !route.request().url().startsWith(url + 'api/') ? route.continue() : route.abort())
  await ctx.addInitScript(() => {
    document.addEventListener('click', e => {
      if (e.target.closest('a[href^="tel:"],a[href^="sms:"]')) { e.preventDefault(); throw Error('external call') }
    }, true)
    DeviceOrientationEvent.requestPermission = async () => window.grant ? 'granted' : 'denied'
  })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(10000)
  const id = key => page.getByTestId(key)
  const button = name => page.getByRole('button', { name, exact: true })
  const marble = page.locator('.ride-pearl')
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('rc-ride')))
  const set = value => page.evaluate(v => localStorage.setItem('rc-ride', JSON.stringify(v)), value)
  const shots = async name => {
    if (!process.env.RC_SCREENSHOTS) return
    for (const [width, height] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({ width, height })
      for (const light of [true, false]) {
        await page.evaluate(light => document.documentElement.classList.toggle('light', light), light)
        await page.screenshot({ path: join(process.env.RC_SCREENSHOTS, `ride-${name}-${width}-${light ? 'light' : 'dark'}.png`) })
      }
    }
  }
  await page.goto(url)
  await id('input-name').fill('Demo')
  await id('input-clean-date').fill('2026-09-15')
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).tap()
  await id('nav-ride').waitFor()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20000 })
  await ctx.setOffline(true)
  await page.reload()
  await id('nav-ride').waitFor()
  await shots('home')
  await id('nav-ride').tap()
  await page.getByText(/Tilt unavailable/).waitFor()
  await shots('drag')
  const cdp = await ctx.newCDPSession(page)
  const ready = () => page.waitForFunction(() => !!document.querySelector('.ride-pearl')?.style.transform)
  await ready()
  await page.waitForFunction(() => document.querySelector('.ride-pearl').getBoundingClientRect().y > 400)
  const start = await marble.evaluate(el => el.getBoundingClientRect().toJSON())
  const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 255 }] : [] })
  await touch('touchStart', 100)
  await touch('touchMove', 164)
  await page.waitForFunction(x => document.querySelector('.ride-pearl').getBoundingClientRect().x > x + 20, start.x)
  await touch('touchEnd')
  await id('ride-talk').tap()
  await page.locator('[data-talk-heading]').waitFor()
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('rc-ride'))?.x > 70)
  const paused = await read()
  assert.ok(paused.x > 70)
  await shots('talk')
  assert.deepEqual(await read(), paused)
  await page.keyboard.press('Escape')
  await page.locator('#support-dialog').waitFor({ state: 'hidden' })
  // A tap in WebKit doesn't move focus. Back must dismiss only Talk and restore its actual opener.
  await button('Leave').focus()
  await id('ride-talk').evaluate((el) => el.click())
  await page.locator('[data-talk-heading]').waitFor()
  await page.goBack()
  await page.locator('#support-dialog').waitFor({ state: 'detached' })
  await page.waitForFunction(() => document.activeElement?.dataset.testid === 'ride-talk')
  assert.ok(await button('Leave').isVisible())
  await button('Feeling physically unwell?').tap()
  await page.getByText(/ambulance/).waitFor()
  await shots('unwell')
  await button('Go back').tap()
  await page.goBack()
  await button('Keep going').waitFor()
  await shots('pause')
  await button('Leave for now').tap()
  await button('Skip').tap()
  await button('Done').tap()
  await page.reload()
  await id('home-ride').tap()
  await ready()
  await page.waitForFunction(x => document.querySelector('.ride-pearl').getBoundingClientRect().x > x + 10, start.x)
  assert.ok((await marble.evaluate(el => el.getBoundingClientRect().x)) > start.x + 10)
  await button('Leave').tap()
  await button('Leave for now').tap()
  await button('Skip').tap()
  await button('Done').tap()
  // Resume by the ring. Complete the board with a tilt, with zero as a real rating.
  await set({ ...paused, x: 104, y: 50 })
  await page.evaluate(() => {
    window.grant = true
    DeviceOrientationEvent.requestPermission = () => new Promise(resolve => setTimeout(() => resolve('granted'), 1800))
  })
  await id('nav-ride').tap()
  await button('Recentre').waitFor()
  const tilt = gamma => page.evaluate(gamma => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 20, gamma })), gamma)
  await ready()
  await page.evaluate(() => { DeviceOrientationEvent.requestPermission = async () => 'granted' })
  await tilt(10)
  await tilt(-15)
  await page.getByText('First crossing').waitFor()
  await shots('first')
  await page.keyboard.press('Escape')
  await button('Keep going').tap()
  await page.getByText('First crossing').waitFor()
  await button('0').tap()
  await ready()
  await tilt(0)
  await button('Recentre').tap()
  await tilt(0)
  await shots('tilt')
  await button('Leave').tap()
  await button('Leave for now').tap()
  await shots('last')
  await button('0').tap()
  await page.getByText(/Try your sponsor/).waitFor()
  await shots('same')
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      if (key === 'recovery-companion-storage') {
        IDBObjectStore.prototype.put = put
        throw new DOMException('Synthetic full disk', 'QuotaExceededError')
      }
      return put.apply(this, arguments)
    }
  })
  await button('Delete all Ride ratings').tap()
  await page.getByText(/Ratings could not be deleted/).waitFor()
  await button('Feeling physically unwell?').tap()
  await page.getByText(/ambulance/).waitFor()
  assert.equal(await page.getByText(/Ratings could not be deleted/).count(), 0)
  await button('Go back').tap()
  await button('Delete all Ride ratings').tap()
  await page.getByText(/Ratings could not be deleted/).waitFor({ state: 'hidden' })
  await button('Done').tap()
  await page.reload()
  await page.evaluate(() => { window.grant = true })
  const next = await read()
  assert.equal(next.number, 1)
  // A covered pit stays covered on resume. The next board must show its own active pit.
  await set({ ...next, number: 3, startTime: 202, age: 3, falls: 2, x: 107, y: 67 })
  await id('nav-ride').tap()
  await ready()
  const hole = page.locator('.ride-board circle[stroke-dasharray]')
  await hole.waitFor({ state: 'attached' })
  assert.equal(await hole.isVisible(), false)
  await tilt(0)
  await tilt(-25)
  await hole.waitFor({ state: 'visible' })
  assert.equal((await read()).number, 4)
  await button('Leave').tap()
  await button('Leave for now').tap()
  await button('Skip').tap()
  await button('Done').tap()
  await set({ ...next, number: 4, x: 265, y: 67, age: 3, startTime: 598 })
  await id('nav-ride').tap()
  await button('Skip').tap()
  await page.getByText(/You’re home/).waitFor()
  await shots('homecoming')
  assert.equal(await read(), null)
  assert.equal(await button('Delete all Ride ratings').count(), 0)
  await button('Done').tap()
  if (process.env.RC_SCREENSHOTS) {
    for (const [number, time] of [[1, 100], [2, 140], [3, 195], [4, 225], [5, 285], [8, 425], [10, 550]]) {
      await set({ ...next, number, startTime: time, x: 50, y: 355 })
      await id('nav-ride').tap()
      await ready()
      await tilt(0)
      await shots('board' + number)
      await button('Leave').tap()
      await button('Leave for now').tap()
      await button('Skip').tap()
      await button('Done').tap()
    }
  }
  await id('nav-ride').tap()
  await ready()
  await tilt(0)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const fps = await page.evaluate(() => new Promise(resolve => {
    const frames = []
    function draw(t) {
      frames.push(t)
      window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 20, gamma: Math.sin(frames.length / 25) * 25 }))
      if (frames.length <= 180) requestAnimationFrame(draw)
      else resolve(180000 / (t - frames[0]))
    }
    requestAnimationFrame(draw)
  }))
  console.log('Ride at 4x CPU:', fps.toFixed(1), 'fps')
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  await id('ride-talk').tap()
  await page.locator('#support-dialog a[href="/meetings"]').tap()
  await marble.waitFor({ state: 'detached' })
  assert.equal(new URL(page.url()).pathname, '/meetings')
  assert.deepEqual(errors, [])
  console.log('PASS offline drag, Talk pause, Back, resume, tilt, optional zero, deletion and arrival')
} finally {
  await browser.close()
  server.httpServer.close()
}
