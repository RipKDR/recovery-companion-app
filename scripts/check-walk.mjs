// Built production preview. Synthetic profile and local routes only; no outbound search, message or AI request.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { preview } from 'vite'
const req = createRequire(import.meta.url)
const { chromium } = req(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const axeSource = req.resolve('axe-core/axe.min.js')
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = server.resolvedUrls.local[0]
assert.equal(new URL(base).hostname, '127.0.0.1')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
let blocked = 0
const errors = []
try {
 const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, timezoneId: 'Australia/Melbourne', colorScheme: 'dark', serviceWorkers: 'block', reducedMotion: 'reduce' })
 ctx.setDefaultTimeout(8500)
 await ctx.route('**/*', route => { const u=route.request().url(); if (u.startsWith(base) && !u.startsWith(base+'api/')) return route.continue(); blocked++; return route.abort() })
 const p = await ctx.newPage(); p.on('pageerror', () => errors.push(true))
 const id = x => p.getByTestId(x), dialog = p.getByRole('dialog')
 const snapshots = [], seen = new Set()
 async function shot(name) {
  await p.waitForTimeout(350)
  if (!await p.evaluate(() => !!window.axe)) await p.addScriptTag({ path: axeSource })
  const info = await p.evaluate(async () => {
   const dialog = document.querySelector('[role=dialog]') || document.body
   const links = [...dialog.querySelectorAll('a,button,input,select,textarea,[role=switch]')].filter(e => e.getClientRects().length).map(e => {
    const r = e.getBoundingClientRect()
    return { label: (e.getAttribute('aria-label') || e.innerText || e.placeholder || e.dataset.testid || '').trim().slice(0, 55), y: Math.round(r.y), aboveFold: r.y >= 0 && r.bottom <= innerHeight && e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) }
   })
   const audit = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
   return { route: location.pathname, text: document.body.innerText.slice(0, 2400), overflow: document.documentElement.scrollWidth - innerWidth, links, violations: audit.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary, html: n.html.slice(0, 200) })) })) }
  })
  assert.equal(info.overflow, 0, `${name}: horizontal overflow`)
  assert.equal(info.violations.length, 0, `${name}: ${JSON.stringify(info.violations)}`)
  if (name !== '02-guest-talk' && name !== 'discreet-talk') await p.evaluate(() => document.body.focus?.())
  if (name !== 'sponsor') assert.equal(info.links.filter(x => x.label).length > 0, true, `${name}: interactive controls`)
  if (process.env.RC_SCREENSHOTS) await p.screenshot({ path: resolve(process.env.RC_SCREENSHOTS, `${name}.png`), animations: 'disabled' })
  seen.add(name); snapshots.push({ name, ...info })
  console.log(name, info.route, 'axe', info.violations.length)
 }
 await p.goto(base + 'meetings')
 await id('guest-meetings').waitFor()
 assert.equal(await p.locator('input[type=date],#input-clean-date').count(), 0)
 assert.deepEqual(await p.evaluate(() => window.location.pathname), '/meetings')
 await shot('01-guest-meetings')
 await p.getByRole('button', { name: 'Talk to someone' }).click(); await dialog.waitFor(); await shot('02-guest-talk'); await p.keyboard.press('Escape'); await dialog.waitFor({ state: 'hidden' })
 await id('link-guest-setup').click(); await id('input-name').waitFor()
 assert.ok(await p.getByRole('button', { name: 'Talk to someone' }).count() > 0)
 await id('input-name').fill('River'); await id('input-clean-date').fill('2026-12-24')
 await id('button-continue-step-1').click(); await id('button-continue-step-2').waitFor(); await shot('03-gratitude')
 await id('button-continue-step-2').click(); await id('button-finish-onboarding').waitFor(); await shot('04-finish')
 await id('button-finish-onboarding').click()
 await p.waitForURL(url => url.pathname === '/meetings'); await p.locator('h1').waitFor(); await shot('05-after-setup')
 for (const [name, path] of [['day-one', ''], ['steps', 'steps'], ['journal', 'journal'], ['contacts', 'contacts'], ['more', 'more'], ['worksheets', 'worksheets'], ['resources', 'resources'], ['analytics', 'analytics'], ['achievements', 'achievements'], ['usage-insights', 'usage-insights'], ['ai-sponsor', 'ai-sponsor'], ['sponsor-connection', 'sponsor-connection'], ['settings', 'settings'], ['emergency', 'emergency'], ['sponsor', 'sponsor'], ['meetings', 'meetings?tab=timer']]) {
  await p.goto(base + path); await p.waitForLoadState('networkidle'); await shot(name)
 }
 await p.goto(base + 'settings'); await p.getByRole('switch', { name: /discreet/i }).click(); await p.waitForTimeout(350); await p.goto(base); await id('nav-home').waitFor(); await shot('discreet')
 await id('nav-emergency').click(); await dialog.waitFor(); await shot('discreet-talk'); await p.keyboard.press('Escape')
 assert.equal(seen.size, snapshots.length)
 assert.deepEqual(errors, []); assert.equal(blocked, 0)
 console.log('PASS', snapshots.length, 'states; axe WCAG A/AA; synthetic onboarding guest route; no blocked requests or page errors')
} finally { await browser.close(); server.httpServer.close() }