// Synthetic members on the built PWA. No API, phone or messaging requests.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { serveNaList } from './na-list.mjs'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome' })
const problems = []
const out = process.env.RC_SCREENSHOTS

async function check(width, height, theme) {
  const ctx = await browser.newContext({
    viewport: { width, height }, hasTouch: true, isMobile: true, reducedMotion: 'reduce',
    timezoneId: 'Australia/Melbourne', locale: 'en-AU',
  })
  ctx.setDefaultTimeout(15000)
  await ctx.route('**/*', (route) => {
    const target = route.request().url()
    if (target.startsWith(url) && !target.startsWith(url + 'api/')) return route.continue()
    return route.abort()
  })
  await serveNaList(ctx)
  await ctx.addInitScript((theme) => {
    localStorage.setItem('theme', theme)
    addEventListener('click', (e) => {
      if (e.target.closest?.('a[href^="tel:"],a[href^="sms:"]')) { e.preventDefault(); throw Error('Unexpected dial') }
    }, true)
  }, theme)
  const page = await ctx.newPage()
  page.on('pageerror', (error) => problems.push(error.message))
  const id = (key) => page.getByTestId(key)
  const button = (name) => page.getByRole('button', { name, exact: true })
  const shot = async (name) => {
    if (!out) return
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: join(out, name + '-' + width + '-' + theme + '.png') })
  }
  await page.clock.install({ time: new Date('2026-12-30T23:50:00+11:00') })
  await page.goto(url)
  await id('input-name').fill('Demo')
  await id('input-clean-date').fill('2026-03-01')
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding', 'nav-more']) await id(key).tap()
  await id('more-plans').waitFor()
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await ctx.setOffline(true)
  await shot('more')
  await id('more-plans').tap()
  const name = page.locator('#plan-name')
  await name.waitFor()
  await shot('empty')
  await page.locator('#plan-date').fill('2027-01-01')
  await name.fill('Family lunch')
  await page.locator('#plan-person').fill('Sam after breakfast')
  await page.locator('#plan-meeting').fill('Town hall at 6 pm')
  await shot('filled')
  if (width === 360 && theme === 'dark') {
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError') }
      window.freeSpace = () => { IDBObjectStore.prototype.put = put }
    })
    await button('Save plan').tap()
    await page.getByText(/Couldn’t save on this device/).waitFor()
    assert.equal(await name.inputValue(), 'Family lunch')
    await shot('failed')
    assert.ok(await button('Save plan').evaluate((el) => {
      const box = el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(box.left + box.width / 2, box.bottom - 2))
    }), 'retry stays above the bottom bar')
    await page.evaluate(() => window.freeSpace())
  }
  await button('Save plan').tap()
  await button('Edit').waitFor()
  await shot('saved')
  await page.reload()
  await page.getByText('Family lunch', { exact: true }).waitFor()
  await button('Edit').tap()
  await name.fill('Family dinner')
  await shot('edit')
  await button('Save plan').tap()
  await page.getByText('Family dinner', { exact: true }).waitFor()
  await id('nav-home').tap()
  await id('nav-home').waitFor()
  await page.getByRole('heading', { name: 'Home', exact: true }).waitFor()
  assert.equal(await id('home-plan').count(), 0)
  await page.clock.fastForward(15 * 60000)
  for (const label of ['Tomorrow', 'Today']) {
    const plan = id('home-plan')
    await plan.getByText(label, { exact: true }).waitFor()
    for (const words of ['Family dinner', 'Sam after breakfast', 'Town hall at 6 pm']) assert.ok((await plan.innerText()).includes(words))
    await shot(label)
    if (label === 'Today') {
      await plan.tap()
      await button('Edit').waitFor()
      await id('nav-more').tap()
      await id('more-settings').tap()
      await id('switch-discreet-mode').tap()
      await id('nav-home').tap()
      await page.getByLabel('Arrange Home').waitFor()
      assert.equal(await id('home-plan').count(), 0)
      await shot('discreet-home')
      await page.goto(url + 'plans')
      await id('more-contacts').waitFor()
      assert.equal(new URL(page.url()).pathname, '/more')
      assert.equal(await id('more-plans').count(), 0)
      assert.ok(!(await page.locator('body').innerText()).includes('Family dinner'))
      await shot('discreet-more')
      await page.goBack()
      await page.getByLabel('Arrange Home').waitFor()
      assert.equal(new URL(page.url()).pathname, '/', 'Back skips the hidden plan page')
      await id('nav-more').tap()
      await id('more-settings').tap()
      await id('switch-discreet-mode').tap()
      await id('nav-home').tap()
      await plan.waitFor()
    }
    await page.clock.fastForward(86400000)
  }
  await id('home-plan').waitFor({ state: 'hidden' })
  await id('nav-more').tap()
  await id('more-plans').tap()
  await button('Remove').tap()
  await button('Keep plan').waitFor()
  await shot('remove')
  await button('Keep plan').tap()
  await button('Remove').tap()
  await button('Remove plan').tap()
  await name.waitFor()
  await page.reload()
  await name.waitFor()
  assert.equal(await page.getByText('Family dinner').count(), 0)
  await ctx.close()
  console.log('PASS offline plan, edit, year boundary, discreet, removal', width, theme)
}

try {
  for (const [width, height] of [[360, 640], [390, 844]]) {
    for (const theme of ['dark', 'light']) await check(width, height, theme)
  }
  assert.deepEqual(problems, [])
} finally {
  await browser.close()
  await server.close()
}
