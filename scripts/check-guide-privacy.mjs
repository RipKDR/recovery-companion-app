// Local-only, synthetic data: pnpm build, then PLAYWRIGHT_CORE=/path/to/playwright-core node scripts/check-guide-privacy.mjs
import { serveNaList } from './na-list.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const origin = new URL(url).origin
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const sent = []
const unexpected = []

try {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: 'reduce', serviceWorkers: 'block' })
  context.setDefaultTimeout(6500)
  await context.route('**/*', (route) => {
    const request = route.request()
    const target = new URL(request.url())
    // The native API origin is baked in only for Capacitor builds, so any other origin here is a leak.
    if (target.origin !== origin) {
      unexpected.push(target.origin)
      return route.abort()
    }
    if (!target.pathname.startsWith('/api/')) return route.continue()
    if (target.pathname !== '/api/ai-sponsor/chat' || request.method() !== 'POST') {
      unexpected.push(target.pathname)
      return route.abort()
    }
    sent.push(request.postDataJSON())
    return route.fulfill({ json: { response: 'Synthetic answer for the test only.' } })
  })
  await serveNaList(context)
  const page = await context.newPage()
  const id = (name) => page.getByTestId(name)
  const only = (message, promptType) => ({ message, conversationHistory: [], promptType })

  await page.goto(url)
  await id('input-name').fill('Test')
  await id('input-clean-date').fill('2024-01-01')
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
  await id('nav-home').waitFor()
  await page.waitForTimeout(1000) // let the store save before editing it

  // Seed from a static page, so the app is not running while its saved state changes.
  await page.goto(url + 'privacy.html')
  await page.evaluate(async () => {
    localStorage.setItem('ai-sponsor-consent-v1', 'granted')
    const db = await new Promise((resolve, reject) => {
      const r = indexedDB.open('keyval-store')
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => reject(r.error)
    })
    const store = () => db.transaction('keyval', 'readwrite').objectStore('keyval')
    const done = (r) => new Promise((resolve, reject) => {
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => reject(r.error)
    })
    const saved = JSON.parse(await done(store().get('recovery-companion-storage')))
    const now = new Date().toISOString()
    saved.state.journalEntries = { j1: { id: 'j1', date: now, content: 'SYNTHETIC_JOURNAL', tags: [], createdAtISO: now, updatedAtISO: now } }
    saved.state.aiSponsorChat = {
      messages: { m1: { id: 'm1', role: 'user', content: 'SYNTHETIC_EARLIER', timestamp: now } },
      isTyping: false,
      settings: { includeJournals: true, includeStepWork: true, includeDailyCards: true },
    }
    await done(store().put(JSON.stringify(saved), 'recovery-companion-storage'))
    db.close()
  })

  // Old consent does not count; declining sends nothing.
  await page.goto(url + 'ai-sponsor')
  await id('button-ai-consent-decline').click()
  await page.waitForURL(url + 'more')
  assert.equal(sent.length, 0)

  // A choice that cannot be saved sends nothing.
  await page.goto(url + 'ai-sponsor')
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    window.restoreStorage = () => { Storage.prototype.setItem = original }
    Storage.prototype.setItem = () => { throw new Error('full') }
  })
  await id('button-ai-consent-accept').click()
  await id('ai-consent-failed').waitFor()
  await page.evaluate(() => window.restoreStorage())
  await id('button-ai-consent-accept').click()

  // Chat: the typed message and nothing else, despite earlier messages and a journal entry.
  await id('input-ai-message').fill('SYNTHETIC_NOW')
  assert.equal(sent.length, 0)
  await id('button-ai-send').click()
  await page.getByText('Synthetic answer for the test only.').waitFor()
  assert.deepEqual(sent, [only('SYNTHETIC_NOW', 'chat')])

  // Summary, patterns and share: preview, cancel sends nothing, then send exactly what was shown.
  async function confirm(view, button, promptType, includes) {
    sent.length = 0
    await id('button-ai-options').click()
    await id(`button-ai-${view}`).click()
    if (view === 'prep') await id('input-ai-share').fill('SYNTHETIC_SHARE')
    await id(button).click()
    await id('button-ai-preview-cancel').click()
    assert.equal(sent.length, 0)
    await id(button).click()
    const shown = await id('ai-send-preview-text').textContent()
    assert.ok(shown.includes(includes))
    if (view === 'prep') assert.ok(!shown.includes('SYNTHETIC_JOURNAL'))
    assert.ok(!shown.includes('SYNTHETIC_EARLIER'))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    assert.equal(sent.length, 0)
    const response = page.waitForResponse((r) => r.url().endsWith('/api/ai-sponsor/chat'))
    await id('button-ai-preview-send').click()
    await response
    assert.deepEqual(sent, [only(shown, promptType)])
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
  }
  await confirm('digest', 'button-ai-make-digest', 'digest', 'SYNTHETIC_JOURNAL')
  await confirm('patterns', 'button-ai-find-patterns', 'pattern-detection', 'SYNTHETIC_JOURNAL')
  await confirm('prep', 'button-ai-share-suggestions', 'meeting-prep', 'SYNTHETIC_SHARE')

  // Offline: said plainly, nothing sent.
  sent.length = 0
  await context.setOffline(true)
  await id('input-ai-message').fill('SYNTHETIC_OFFLINE')
  await id('button-ai-send').click()
  await page.getByText('You are offline. Nothing was sent.').waitFor()
  assert.equal(sent.length, 0)

  assert.deepEqual(unexpected, [])
  console.log('guide privacy OK')
} finally {
  await browser.close()
  await server.close()
}
