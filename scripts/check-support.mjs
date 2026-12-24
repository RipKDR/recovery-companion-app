// Run after pnpm build. Set PLAYWRIGHT_CORE to an installed playwright-core directory if not locally resolvable.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const numbers = ['1300652820', '1800250015', '1737', '0800628632', '03001236600', '03009991212', '18006624357']

function inspect() {
  const dialog = document.querySelector('[role=dialog]')
  const controls = [...dialog.querySelectorAll('a,button'), ...document.querySelectorAll('nav a, [data-testid=nav-emergency]')]
  const luminance = (color) => color.match(/\d+/g).slice(0, 3).reduce((sum, raw, i) => {
    const c = Number(raw) / 255
    return sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  }, 0)
  const text = [...dialog.querySelectorAll('a, p, h2, strong, span:not(.sr-only)'), ...document.querySelectorAll('nav a, [data-testid=nav-emergency]')]
  const contrasts = text.map((element) => {
    let bg = element
    while (bg.parentElement && getComputedStyle(bg).backgroundColor === 'rgba(0, 0, 0, 0)') bg = bg.parentElement
    const fgL = luminance(getComputedStyle(element).color)
    const bgL = luminance(getComputedStyle(bg).backgroundColor)
    return (Math.max(fgL, bgL) + 0.05) / (Math.min(fgL, bgL) + 0.05)
  })
  return {
    named: dialog.getAttribute('aria-label') || document.getElementById(dialog.getAttribute('aria-labelledby'))?.textContent || '',
    focused: dialog.contains(document.activeElement),
    widthOK: dialog.scrollWidth <= dialog.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth,
    minTarget: Math.min(...controls.map((e) => Math.min(e.offsetWidth, e.offsetHeight))),
    minContrast: Math.min(...contrasts).toFixed(2),
    numbers: [...dialog.querySelectorAll('a[href^="tel:"]')].map((e) => e.getAttribute('href').slice(4)),
  }
}

async function check(width, light) {
  const context = await browser.newContext({ viewport: { width, height: width === 360 ? 740 : 844 }, reducedMotion: 'reduce', timezoneId: 'Australia/Melbourne' })
  context.setDefaultTimeout(5500)
  const requests = []
  await context.route('**/*', (route) => {
    const target = route.request().url()
    if (target.startsWith(url) && !target.startsWith(url + 'api/')) return route.continue()
    requests.push('blocked request')
    return route.abort()
  })
  await context.addInitScript(() => {
    window.attempts = 0
    document.addEventListener('click', (event) => {
      if (event.target.closest('a[href^="tel:"],a[href^="sms:"]')) {
        event.preventDefault()
        window.attempts++
      }
    }, true)
  })
  const p = await context.newPage()
  const id = (name) => p.getByTestId(name)
  const talk = id('nav-emergency')
  const dialog = p.getByRole('dialog')
  const failures = []
  const report = (ok, reason) => { if (!ok) failures.push(reason) }
  async function shot(name) {
    if (process.env.RC_SCREENSHOTS) await p.screenshot({ path: `${process.env.RC_SCREENSHOTS}/${width}-${name}.png` })
  }
  async function theme(large) {
    await p.evaluate(([day, big]) => {
      document.documentElement.classList.toggle('light', day)
      document.documentElement.style.fontSize = big ? '150%' : ''
    }, [light, large])
  }
  async function panel(name) {
    const start = await p.evaluate(() => performance.now())
    await talk.click()
    await dialog.waitFor()
    const ms = Math.round(await p.evaluate(() => performance.now()) - start)
    const data = await p.evaluate(inspect)
    console.log(width, name, 'one tap ms', ms, { ...data, numbers: data.numbers.length })
    report(data.named === 'Talk to someone' && data.focused, name + ' dialog focus/name')
    report(data.minTarget >= 44 && data.widthOK && Number(data.minContrast) >= 4.5, name + ' size/contrast')
    assert.deepEqual(data.numbers, numbers)
    assert.equal(await p.evaluate(() => window.attempts), 0)
    await shot(name)
    const last = dialog.locator('a[href^="tel:"]').last()
    await last.scrollIntoViewIfNeeded()
    assert.ok(await last.evaluate((el) => {
      const rect = el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))
    }))
    await dialog.getByRole('button', { name: 'Close' }).click({ trial: true })
    await p.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    report(await talk.evaluate((el) => el === document.activeElement), name + ' return focus')
  }
  try {
    await p.goto(url)
    await id('input-name').waitFor()
    console.log(width, 'cold ms', Math.round(await p.evaluate(() => performance.now())))
    await p.evaluate(() => document.addEventListener('input', (e) => requestAnimationFrame(() => requestAnimationFrame(() => { window.lag = performance.now() - e.timeStamp })), { once: true }))
    await id('input-name').fill('Test')
    await id('input-clean-date').fill('2024-01-01')
    await p.waitForFunction(() => window.lag > 0)
    console.log(width, 'input to second frame ms', Math.round(await p.evaluate(() => window.lag)))
    await p.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 12000 })
    await context.setOffline(true)
    await theme(light)
    await shot('setup')
    await panel('first')
    assert.equal(await id('input-name').inputValue(), 'Test')
    await theme(false)
    for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
    await id('nav-home').waitFor()
    // Reading waits its turn behind a save under way. Leaving the page sooner can lose it.
    await p.evaluate(() => new Promise((resolve, reject) => {
      const request = indexedDB.open('keyval-store')
      request.onerror = reject
      request.onsuccess = () => {
        request.result.transaction('keyval').objectStore('keyval').count().onsuccess = () => { request.result.close(); resolve() }
      }
    }))
    await p.reload({ waitUntil: 'load' })
    await id('nav-home').waitFor()
    await theme(light)
    await p.locator('h1').first().waitFor({ timeout: 2500 }).catch(() => {})
    await shot('home')
    await panel('member')
    await theme(false)
    for (const key of ['nav-steps', 'nav-journal', 'nav-more']) {
      await id(key).focus()
      await p.keyboard.press('Enter')
      await p.waitForURL(url + key.slice(4))
      await talk.click()
      await dialog.getByRole('link', { name: 'Find a meeting' }).waitFor()
      await p.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
    }
    await p.goto(url + 'achievements')
    await p.locator('[data-testid^="section-"]').first().waitFor()
    assert.doesNotMatch(await p.locator('body').textContent(), /\b(points?|streaks?)\b/i)
    await p.goto(url + 'emergency')
    await p.getByRole('heading', { name: 'Talk to someone' }).waitFor()
    await p.getByRole('link', { name: 'Find a meeting' }).click()
    await p.waitForURL(url + 'meetings')
    await p.locator('h1').first().waitFor()
    assert.equal(await p.evaluate(() => window.attempts), 0)
    const safe = await p.evaluate(async () => {
      const keys = await caches.keys()
      const cache = await caches.open(keys.find((key) => key.startsWith('recovery-shell-')))
      return (await cache.keys()).every(({ url }) => !new URL(url).search && !url.includes('/api/'))
    })
    assert.ok(safe)
    console.log(width, 'offline reload, keyboard navigation, history, direct link, meetings OK; blocked requests:', requests.length)
    return failures
  } finally {
    await context.setOffline(false)
    await context.close()
  }
}

try {
  const night = await check(360, false)
  const day = await check(390, true)
  assert.deepEqual([...night, ...day], [])
} finally {
  await browser.close()
  await server.close()
}