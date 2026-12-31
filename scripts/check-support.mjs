// Run after pnpm build. Set PLAYWRIGHT_CORE to an installed playwright-core directory if not locally resolvable.
import { serveNaList } from './na-list.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const numbers = ['1300652820', '1800250015', '1737', '0800628632', '03001236600', '03009991212', '18006624357']
const australia = ['1300652820', '1800250015']

function inspect() {
  const dialog = document.querySelector('[role=dialog]')
  const bar = [...document.querySelectorAll('nav a, [data-testid=nav-ride], [data-testid=nav-emergency]')]
  const controls = [...dialog.querySelectorAll('a,button,input'), ...bar]
  const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  // Paints the element's own layers from the page up, so a see-through fill counts as what it looks like.
  const seen = (element, withText) => {
    const layers = []
    const mark = document.querySelector('[data-testid=nav-mark]')
    for (let at = element; at; at = at.parentElement) {
      layers.unshift(getComputedStyle(at).backgroundColor)
      // The bar's chosen tab is filled by the mark lying behind it, which counts only if it is solid and really there.
      if (!mark || !at.matches('nav [aria-current]') || getComputedStyle(mark).opacity !== '1') continue
      const [under, over] = [mark.getBoundingClientRect(), at.getBoundingClientRect()]
      if (Math.abs(under.x - over.x) < 2 && Math.abs(under.width - over.width) < 2) layers.unshift(getComputedStyle(mark).backgroundColor)
    }
    if (withText) layers.push(getComputedStyle(element).color)
    pen.clearRect(0, 0, 1, 1)
    for (const colour of layers) {
      pen.fillStyle = colour
      pen.fillRect(0, 0, 1, 1)
    }
    return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).reduce((sum, raw, i) => {
      const c = raw / 255
      return sum + [0.2126, 0.7152, 0.0722][i] * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
    }, 0)
  }
  const text = [...dialog.querySelectorAll('a, p, h2, h3, label, button, strong, span:not(.sr-only)'), ...bar].filter((element) => element.textContent.trim())
  const contrasts = text.map((element) => {
    const fg = seen(element, true)
    const bg = seen(element, false)
    return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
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
  const tall = width === 360 ? 740 : 844
  const context = await browser.newContext({ viewport: { width, height: tall }, reducedMotion: 'reduce', timezoneId: 'Australia/Melbourne' })
  context.setDefaultTimeout(5500)
  const requests = []
  await context.route('**/*', (route) => {
    const target = route.request().url()
    if (target.startsWith(url) && !target.startsWith(url + 'api/')) return route.continue()
    requests.push('blocked request')
    return route.abort()
  })
  await serveNaList(context)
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
  const focused = (locator) => locator.evaluate((el) => el === document.activeElement)
  /** Whole, on the screen, and nothing on top of it. */
  const onTop = (locator) => locator.evaluate((el) => {
    const rect = el.getBoundingClientRect()
    return rect.top >= 0 && rect.bottom <= innerHeight && [rect.top + 3, rect.bottom - 3].every((y) => el.contains(document.elementFromPoint(rect.x + rect.width / 2, y)))
  })
  const sound = (data, name) => {
    report(data.named === 'Talk to someone' && data.focused, name + ' dialog focus/name')
    report(data.minTarget >= 44 && data.widthOK && Number(data.minContrast) >= 4.5, `${name} size/contrast ${JSON.stringify(data)}`)
  }

  /** Nobody saved: the screen helps add one person, and help lines are one row. Never a list of hotlines. */
  async function panel(name, country) {
    const start = await p.evaluate(() => performance.now())
    await talk.click()
    await dialog.waitFor()
    const ms = Math.round(await p.evaluate(() => performance.now()) - start)
    const data = await p.evaluate(inspect)
    console.log(width, name, 'one tap ms', ms, { ...data, numbers: data.numbers.length })
    sound(data, name)
    assert.deepEqual(data.numbers, [], 'help lines wait behind their row')
    assert.ok(await id('talk-add').isVisible())
    await shot(name)
    const row = id('help-lines-row')
    assert.ok(await onTop(row), 'the help-line row is on screen without scrolling')
    await row.click()
    const lines = await p.evaluate(inspect)
    sound(lines, name + ' lines')
    assert.deepEqual(lines.numbers, country ? australia : numbers)
    await shot(name + '-lines')
    const last = dialog.locator('a[href^="tel:"]').last()
    await last.scrollIntoViewIfNeeded()
    assert.ok(await onTop(last))
    if (!country) {
      await id('country-australia').click()
      assert.deepEqual((await p.evaluate(inspect)).numbers, australia, 'one country at a time once it is picked')
      assert.match(await dialog.innerText(), /call 000/)
    }
    assert.equal(await p.evaluate(() => window.attempts), 0)
    await id('help-lines-back').click()
    assert.ok(await focused(row), 'Back returns to the row')
    assert.match(await row.innerText(), /Australia/)
    await dialog.getByRole('button', { name: 'Close' }).click({ trial: true })
    await p.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    report(await focused(talk), name + ' return focus')
  }

  /** The first person saved from Talk itself, two more from Contacts. */
  async function savePeople() {
    await talk.click()
    await id('talk-add-save').click()
    assert.ok(await focused(id('talk-add-name')), 'a missing name is asked for')
    await id('talk-add-name').fill('Dani Synthetic')
    await id('talk-add-phone').fill('12')
    await id('talk-add-save').click()
    assert.ok(await focused(id('talk-add-phone')), 'so is a number that cannot be dialled')
    await id('talk-add-phone').fill('0400 000 011')
    await id('talk-add-save').click()
    await id('talk-first').waitFor()
    assert.ok(await focused(id('talk-call')), 'the person just saved is the button to press')
    await p.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await id('nav-home').click()
    await id('home-contacts').click()
    for (const [name, phone, kind] of [['Marcus Synthetic', '0400 000 012', 'sponsor'], ['Tash Synthetic', '0400 000 013', 'other']]) {
      await id('button-add-contact').click()
      await id('input-contact-name').fill(name)
      await id('input-contact-phone').fill(phone)
      await id(`relationship-${kind}`).click()
      if (kind === 'other') await id('switch-emergency-contact').click()
      await id('button-save-contact').click()
      await dialog.waitFor({ state: 'hidden' })
    }
    const listed = await p.locator('[data-testid^="button-edit-contact-"]').evaluateAll((rows) => rows.map((row) => row.getAttribute('aria-label').split(' ')[0]))
    assert.deepEqual(listed, ['Marcus', 'Tash', 'Dani'], 'Contacts lists people in the same order as Talk')
  }

  /** Three people, in the one order, all on screen; then the next one after a call nobody picked up. */
  async function threePeople() {
    const names = () => dialog.locator('a[href^="tel:"]').evaluateAll((links) => links.map((a) => a.getAttribute('aria-label')))
    const all = ['Call Marcus', 'Call Tash', 'Call Dani']
    for (const height of [640, tall]) {
      await p.setViewportSize({ width, height })
      await talk.click()
      await id('talk-first').waitFor()
      const { from, bottom } = await dialog.evaluate(async (el) => {
        const moves = el.getAnimations()
        const from = moves.map(() => new DOMMatrix(getComputedStyle(el).transform).m42)
        await Promise.all(moves.map((move) => move.finished))
        return { from, bottom: el.getBoundingClientRect().bottom }
      })
      assert.ok(from.every((y) => y >= 0 && y <= 40), `the sheet rises from the bottom edge, never drops from above: ${from}`)
      assert.equal(bottom, height, 'and rests on it')
      assert.deepEqual(await names(), all)
      for (const target of [id('talk-call'), id('talk-contact').nth(0), id('talk-contact').nth(1), id('help-lines-row')]) {
        assert.ok(await onTop(target), `${width}x${height}: everyone is on screen without scrolling`)
      }
      const big = await id('talk-call').boundingBox()
      const small = await id('talk-contact').first().boundingBox()
      assert.ok(big.height > small.height && big.y < small.y, 'the first person is the biggest')
      if (height !== tall) {
        await p.keyboard.press('Escape')
        await dialog.waitFor({ state: 'hidden' })
      }
    }
    sound(await p.evaluate(inspect), 'three people')
    // Text at 200%: the words that matter stay whole, and everyone is still there to be reached.
    await p.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    const split = await dialog.evaluate((el) => {
      const found = []
      for (const holder of el.querySelectorAll('[data-testid="talk-first"], [data-testid="talk-contact"]')) {
        const text = document.createTreeWalker(holder, NodeFilter.SHOW_TEXT)
        while (text.nextNode()) for (const { 0: word, index } of text.currentNode.data.matchAll(/\S+/g)) {
          const range = document.createRange()
          range.setStart(text.currentNode, index)
          range.setEnd(text.currentNode, index + word.length)
          if (new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1) found.push(word)
        }
      }
      return found
    })
    assert.deepEqual(split, [], 'no word is split at 200%')
    for (const target of [id('talk-call'), id('talk-contact').nth(1)]) await target.click({ trial: true })
    await shot('three-200')
    await id('help-lines-row').click()
    assert.ok(await onTop(id('help-lines-back')), 'help lines open at the top, however far down the people were scrolled')
    await id('help-lines-back').click()
    await id('talk-first').waitFor()
    await p.evaluate(() => { document.documentElement.style.fontSize = '' })
    await dialog.evaluate((el) => el.querySelector('.overflow-y-auto').scrollTo(0, 0))
    assert.doesNotMatch(await dialog.innerText(), /Synthetic/)
    await shot('three')

    // What a phone does when it leaves the app for a call and comes back.
    const thereAndBack = () => p.evaluate(() => {
      for (const value of ['hidden', 'visible']) {
        Object.defineProperty(document, 'visibilityState', { value, configurable: true })
        document.dispatchEvent(new Event('visibilitychange'))
      }
      // Let the screen redraw, so that "nothing changed" is a real answer.
      return new Promise((done) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => done())), 100))
    })
    const nowCalling = (label) => dialog.locator(`[data-testid="talk-call"][aria-label="${label}"]`).waitFor()
    await thereAndBack()
    assert.deepEqual(await names(), all, 'leaving for another reason is not a call')
    await id('talk-call').click()
    assert.deepEqual(await names(), all, 'nothing moves under the finger')
    await thereAndBack()
    await nowCalling('Call Tash')
    assert.deepEqual(await names(), ['Call Tash', 'Call Marcus', 'Call Dani'])
    assert.match(await id('talk-next').innerText(), /No answer from Marcus\? Tash is next/)
    await shot('next')
    for (const next of ['Call Dani', 'Call Marcus', 'Call Tash']) {
      await id('talk-call').click()
      await thereAndBack()
      await nowCalling(next)
      assert.equal((await names())[0], next, 'round again once everyone has been tried')
    }
    assert.equal(await p.evaluate(() => window.attempts), 4, 'only the four taps above dialled')
    await p.evaluate(() => { window.attempts = 0 })
    await p.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await talk.click()
    await id('talk-first').waitFor()
    assert.deepEqual(await names(), all, 'closing Talk forgets who was tried')
    await p.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
  }

  try {
    await p.goto(url)
    await id('input-name').waitFor()
    console.log(width, 'cold ms', Math.round(await p.evaluate(() => performance.now())))
    // The required controls should be reachable without discovering a scroll under the sticky footer.
    await p.evaluate(() => document.fonts.ready)
    for (const key of ['input-name', 'input-clean-date', 'button-clean-date-today']) {
      const field = id(key)
      assert.ok(await field.evaluate((el) => {
        const rect = el.getBoundingClientRect()
        const footer = document.querySelector('[data-testid="text-onboarding-needs"]').parentElement
        return scrollY === 0 && rect.bottom <= footer.getBoundingClientRect().top && el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))
      }), `${key} visible before scrolling`)
    }
    await p.evaluate(() => document.addEventListener('input', (e) => requestAnimationFrame(() => requestAnimationFrame(() => { window.lag = performance.now() - e.timeStamp })), { once: true }))
    await id('input-name').fill('Test')
    await id('input-clean-date').fill('2024-01-01')
    await p.waitForFunction(() => window.lag > 0)
    console.log(width, 'input to second frame ms', Math.round(await p.evaluate(() => window.lag)))
    await p.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 12000 })
    await context.setOffline(true)
    await theme(light)
    await shot('setup')
    // Before setup Talk is in the page, once, and scrolls away with it.
    assert.equal(await talk.count(), 1)
    assert.ok(await talk.evaluate((el) => {
      for (let at = el; at; at = at.parentElement) if (['fixed', 'sticky'].includes(getComputedStyle(at).position)) return false
      return true
    }), 'Talk does not float over the form')
    for (const field of ['input-name', 'input-clean-date', 'button-clean-date-today', 'button-continue-step-1']) {
      await id(field).scrollIntoViewIfNeeded()
      assert.ok(await onTop(id(field)), `nothing covers ${field}`)
    }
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
    assert.equal(await talk.count(), 1)
    const dock = await id('nav-actions').evaluate((actions) => {
      const fill = (el) => getComputedStyle(el).backgroundColor
      return {
        matching: fill(actions) === fill(actions.previousElementSibling),
        distinct: fill(actions.querySelector('[data-testid=nav-emergency]')) !== fill(actions.querySelector('[data-testid=nav-ride]')),
      }
    })
    assert.deepEqual(dock, { matching: true, distinct: true }, 'matching docks, Talk distinct from Ride')
    await panel('member', 'Australia')
    await theme(false)
    for (const key of ['nav-meetings', 'nav-garden', 'nav-more']) {
      await id(key).focus()
      await p.keyboard.press('Enter')
      await p.waitForURL(url + key.slice(4))
      await talk.click()
      await dialog.getByRole('link', { name: 'Find a meeting' }).waitFor()
      await p.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
    }
    await savePeople()
    await threePeople()
    await p.goto(url + 'achievements')
    await p.locator('[data-testid^="section-"]').first().waitFor()
    assert.doesNotMatch(await p.locator('body').textContent(), /\b(points?|streaks?)\b/i)
    await p.goto(url + 'emergency')
    await p.getByRole('heading', { name: 'Talk to someone' }).waitFor()
    await id('talk-first').waitFor()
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
    console.log(width, 'three people on screen, next person, offline reload, keyboard navigation, history, direct link, meetings OK; blocked requests:', requests.length)
    return failures
  } finally {
    await context.setOffline(false)
    await context.close()
  }
}

try {
  const [night, day] = await Promise.all([check(360, false), check(390, true)])
  assert.deepEqual([...night, ...day], [])
} finally {
  await browser.close()
  await server.close()
}
