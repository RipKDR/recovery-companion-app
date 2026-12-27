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

  })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(10000)
  const id = key => page.getByTestId(key)
  const button = name => page.getByRole('button', { name, exact: true })
  const shots = async name => {
    if (!process.env.RC_SCREENSHOTS) return
    for (const [width, height] of [[390, 844], [360, 640]]) {
      await page.setViewportSize({ width, height })
      for (const light of [true, false]) {
        await page.evaluate(light => document.documentElement.classList.toggle('light', light), light)
        await page.waitForTimeout(550)
        assert.equal(await page.locator('.pz-shell').evaluate(el => el.scrollHeight - el.clientHeight), 0)
        await page.screenshot({ path: join(process.env.RC_SCREENSHOTS, `puzzle-${name}-${width}-${light ? 'light' : 'dark'}.png`) })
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
  await id('nav-more').tap()
  await id('more-puzzle').tap()
  const grid = page.locator('.pz-grid')
  await grid.waitFor()
  await shots('start')
  const corner = button('Corner')
  const cell = i => grid.locator('button').nth(i)
  const cdp = await ctx.newCDPSession(page)
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] })
  const from = await corner.boundingBox()
  const to = await cell(9).boundingBox()
  await touch('touchStart', from.x + 25, from.y + 25)
  // A single instantaneous jump is a fling in Chromium and suppresses the following tap.
  for (const fraction of [.3, .7, .95, 1]) {
    await page.waitForTimeout(65)
    await touch('touchMove', from.x + 25 + (to.x - from.x - 25) * fraction, from.y + 25 + (to.y + 35 - from.y) * fraction)
  }
  await page.waitForTimeout(65)
  await page.locator('.pz-ghost i').first().waitFor()
  await touch('touchEnd')
  await grid.locator('button[data-tone="1"]').first().waitFor()
  assert.equal(await grid.locator('button[data-tone="1"]').count(), 3)
  await page.waitForFunction(() => document.querySelector('.pz-tray button:disabled'))
  await shots('dragged')
  await button('Undo').tap()
  await corner.tap()
  await grid.locator('button').first().tap()
  assert.equal(await grid.locator('button[data-tone="1"]').count(), 3)
  await shots('placed')
  console.log('PASS offline touch drag, undo and tap placement')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.httpServer.close()
}
