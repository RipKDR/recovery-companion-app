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
  const carried = page.locator('.pz-lifted .pz-piece')
  // Between tray and board the shape stays under the thumb's eye line, and letting go there puts it back.
  await touch('touchStart', from.x + 25, from.y + 25)
  for (const x of [40, 60, 80]) {
    await page.waitForTimeout(65)
    await touch('touchMove', from.x + x, from.y + 20)
    await page.waitForFunction(([x, y]) => {
      const box = document.querySelector('.pz-lifted .pz-piece')?.getBoundingClientRect()
      return box && Math.abs(box.x + box.width / 2 - x) < 1.5 && box.bottom < y
    }, [from.x + x, from.y + 20])
  }
  await touch('touchMove', from.x + 80, from.y + 60)
  await touch('touchEnd')
  await carried.waitFor({ state: 'detached' })
  // That was a flick. The next tap must still count.
  await button('Gallery').tap()
  await button('Back').tap()
  assert.equal(await page.locator('.pz-tray [aria-pressed=true]').count(), 0)
  assert.equal(await grid.locator('button[data-tone="1"]').count(), 0)
  await touch('touchStart', from.x + 25, from.y + 25)
  for (const fraction of [.3, .7, .95, 1]) {
    await page.waitForTimeout(65)
    await touch('touchMove', from.x + 25 + (to.x - from.x - 25) * fraction, from.y + 25 + (to.y + 35 - from.y) * fraction)
  }
  await page.waitForTimeout(65)
  await page.locator('.pz-ghost i').first().waitFor()
  if (process.env.RC_SCREENSHOTS) await page.screenshot({ path: join(process.env.RC_SCREENSHOTS, 'puzzle-dragging-360-dark.png') })
  await touch('touchEnd')
  await grid.locator('button[data-tone="1"]').first().waitFor()
  assert.equal(await grid.locator('button[data-tone="1"]').count(), 3)
  await page.waitForFunction(() => document.querySelector('.pz-tray button:disabled'))
  await shots('dragged')
  await button('Undo').tap()
  await corner.tap()
  await shots('selected')
  await grid.locator('button').first().tap()
  assert.equal(await grid.locator('button[data-tone="1"]').count(), 3)
  await shots('placed')
  console.log('PASS offline touch drag, undo and tap placement')
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('rc-puzzle')))
  const open = async () => {
    await id('more-puzzle').tap()
    await page.locator('.pz-shell').waitFor()
  }
  const load = async data => {
    await button('Done').tap()
    await page.locator('.pz-shell').waitFor({ state: 'hidden' })
    await page.evaluate(data => localStorage.setItem('rc-puzzle', JSON.stringify(data)), data)
    await open()
  }
  const placed = await read()
  await id('puzzle-talk').tap()
  await page.locator('[data-talk-heading]').waitFor()
  await shots('talk')
  await page.keyboard.press('Escape')
  await page.locator('#support-dialog').waitFor({ state: 'hidden' })
  await button('Gallery').tap()
  assert.equal(await page.getByText('still to colour').count(), 3)
  await shots('empty')
  await button('Back').tap()
  await button('Done').tap()
  await page.reload()
  await open()
  assert.deepEqual(await read(), placed)
  assert.equal(await grid.locator('button[data-tone="1"]').count(), 3)
  await button('Rail').press('Enter')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  assert.equal((await read()).board[3], 2)
  await button('Undo').tap()
  assert.deepEqual(await read(), placed)

  const mesh = placed.board.map((_, i) => (i + Math.floor(i / 8)) % 2)
  await load({ ...placed, board: mesh, count: 7 })
  await shots('stuck')
  await button('Make room').tap()
  assert.equal((await read()).count, 7)
  assert.ok((await read()).board.every(x => !x))
  await button('Undo').tap()
  assert.deepEqual((await read()).board, mesh)
  await button('Make room').tap()

  // Undo gives the board back, never the colour already earned. A drag also drops an older tapped choice.
  const row = placed.board.map((_, i) => Number(i > 0 && i < 8))
  await load({ ...placed, tray: [0, 3, 5], board: row, count: 11 })
  await button('Pebble').tap()
  await cell(0).tap()
  await page.getByText('You coloured the sky.').first().waitFor()
  await button('Undo').tap()
  assert.deepEqual([(await read()).count, (await read()).board], [12, row])
  await button('Rail').tap()
  const rail = await button('Rail').boundingBox()
  await touch('touchStart', rail.x + 30, rail.y + 30)
  await touch('touchMove', rail.x + 30, rail.y + 50)
  await page.locator('.pz-lifted i').first().waitFor()
  await touch('touchEnd')
  await carried.waitFor({ state: 'detached' })
  assert.equal(await page.locator('.pz-tray [aria-pressed=true]').count(), 0)
  await load({ ...placed, count: 7 })

  await page.clock.install()
  await button('Done').tap()
  await open()
  await page.clock.fastForward(1201000)
  await button('Keep going').waitFor()
  await shots('rest')
  const paused = await read()
  await load({ ...paused, board: mesh })
  await page.clock.fastForward(1201000)
  await button('Make room').tap()
  await button('Keep going').tap()

  const next = scene => button(['Colour Red Centre', 'Colour Ningaloo', 'Colour Cape Otway again'][scene])
  const almost = placed.board.map((_, i) => Number(i > 0 && i < 8))
  for (let scene = 0; scene < 3; scene++) {
    const data = { ...placed, tray: [0, 3, 5], board: almost, scene, completed: scene }
    for (const count of [12, 24, 35]) {
      await load({ ...data, count })
      await shots('scene-' + scene + '-' + count)
    }
    await button('Pebble').tap()
    await cell(0).tap()
    await next(scene).waitFor()
    await shots('finished-' + scene)
    assert.equal((await read()).completed, scene + 1)
    assert.equal((await read()).scene, scene)
    if (scene < 2) {
      await next(scene).tap()
      assert.equal((await read()).scene, scene + 1)
      await shots('begin-' + (scene + 1))
    }
  }
  await button('Done').tap()
  await page.reload()
  await open()
  await button('Gallery').tap()
  assert.equal(await page.getByRole('img', { name: '3 of 3 parts coloured' }).count(), 3)
  await shots('gallery')
  await button('Back').tap()
  await next(2).tap()
  assert.equal((await read()).completed, 3)
  await page.evaluate(() => {
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'rc-puzzle') throw Error('Full')
      write.call(this, key, value)
    }
  })
  await corner.tap()
  await cell(0).tap()
  await page.locator('.pz-body [role=alert]').waitFor()
  await shots('unsaved')
  await button('Done').tap()
  await page.goto(url + 'settings')
  await id('button-reset-data').tap()
  await id('button-reset-confirm').tap()
  await id('input-name').waitFor()
  assert.equal(await read(), null)
  console.log('PASS Talk, offline resume, keyboard, make room, pause, three scenes, gallery, failed writes and wipe')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.httpServer.close()
}
