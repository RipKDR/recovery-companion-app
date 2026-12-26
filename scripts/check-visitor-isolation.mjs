// A sponsor link or a voice link on the member's phone must not open the member's saved record.
// Local preview, synthetic v15 member record, no API or external requests.
import { serveNaList } from './na-list.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = server.resolvedUrls.local[0]
assert.equal(new URL(base).hostname, '127.0.0.1')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const KEY = 'recovery-companion-storage'
const problems = []

try {
  for (const [path, marker] of [['leave', 'leave-page'], ['sponsor', 'sponsor-message']]) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', timezoneId: 'Australia/Melbourne', reducedMotion: 'reduce' })
    ctx.setDefaultTimeout(8000)
    await ctx.addInitScript((key) => {
      window.memberReads = 0
      window.memberWrites = 0
      const get = IDBObjectStore.prototype.get
      IDBObjectStore.prototype.get = function (...args) {
        if (args[0] === key) window.memberReads++
        return get.apply(this, args)
      }
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (...args) {
        if (args[1] === key) window.memberWrites++
        return put.apply(this, args)
      }
      const del = IDBObjectStore.prototype.delete
      IDBObjectStore.prototype.delete = function (...args) {
        if (args[0] === key) window.memberWrites++
        return del.apply(this, args)
      }
      const localGet = Storage.prototype.getItem
      const localSet = Storage.prototype.setItem
      Storage.prototype.getItem = function (k) {
        if (k === key) window.memberReads++
        return localGet.call(this, k)
      }
      Storage.prototype.setItem = function (k, ...rest) {
        if (k === key) window.memberWrites++
        return localSet.call(this, k, ...rest)
      }
    }, KEY)
    await ctx.route('**/*', (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (url.origin !== new URL(base).origin || url.pathname.startsWith('/api/') || request.method() !== 'GET') {
        problems.push(`${path}: unexpected ${request.method()} ${url.pathname}`)
        return route.abort()
      }
      if (path === 'leave' && url.pathname === '/leave') return route.continue({ url: base + 'leave.html' })
      return route.continue()
    })
    await serveNaList(ctx)
    const page = await ctx.newPage()
    page.on('pageerror', (error) => problems.push(`${path}: ${error.name}`))
    await page.goto(base + 'privacy.html')
    await page.evaluate((key) => new Promise((resolve, reject) => {
      const request = indexedDB.open('keyval-store', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('keyval')
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const tx = request.result.transaction('keyval', 'readwrite')
        tx.objectStore('keyval').put(JSON.stringify({ version: 15, state: { version: 15, onboardingComplete: false, profile: null } }), key)
        tx.oncomplete = () => { request.result.close(); resolve() }
        tx.onerror = () => reject(tx.error)
      }
    }), KEY)
    await page.goto(base + path)
    await page.getByTestId(marker).waitFor()
    await page.waitForTimeout(400)
    const whileVisitor = await page.evaluate(() => ({
      reads: window.memberReads,
      writes: window.memberWrites,
      memberShell: Boolean(document.querySelector('[data-testid="nav-home"], [data-testid="input-name"]')),
    }))
    assert.equal(whileVisitor.reads, 0, `${path}: a visitor page read the member record`)
    assert.equal(whileVisitor.writes, 0, `${path}: a visitor page wrote the member record`)
    assert.equal(whileVisitor.memberShell, false, `${path}: member shell appeared on a visitor page`)

    await page.goto(base)
    await page.getByTestId('input-name').waitFor()
    const onReturn = await page.evaluate(() => ({ reads: window.memberReads, writes: window.memberWrites }))
    assert.equal(onReturn.reads, 1, `${path}: returning to the member app should open the record once`)
    await ctx.close()
  }
} finally {
  await browser.close()
  await server.close()
}
assert.deepEqual(problems, [], `unexpected requests or page errors: ${problems.join(', ')}`)
console.log('PASS visitor pages open no member record; returning to the member app opens it once')
