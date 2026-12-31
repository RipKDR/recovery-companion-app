// Built production preview. Synthetic profile and local routes only; no outbound search, message or AI request.
import { serveNaList } from './na-list.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { preview } from 'vite'
const req = createRequire(import.meta.url)
const { chromium } = req(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const axeSource = req.resolve('axe-core/axe.min.js')
const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
const securityHeaders = Object.fromEntries(
  (vercel.headers ?? []).flatMap((entry) => entry.headers.map((header) => [header.key.toLowerCase(), header.value])),
)
for (const key of ['content-security-policy', 'x-content-type-options', 'referrer-policy', 'x-frame-options', 'permissions-policy']) {
  assert.ok(securityHeaders[key], `vercel.json is missing ${key}`)
}
const server = await preview({ preview: { host: '127.0.0.1', port: 0, headers: securityHeaders } })
const base = server.resolvedUrls.local[0]
assert.equal(new URL(base).hostname, '127.0.0.1')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
let blocked = 0
const errors = []
try {
 const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, timezoneId: 'Australia/Melbourne', colorScheme: 'dark', serviceWorkers: 'block', reducedMotion: 'reduce' })
 ctx.setDefaultTimeout(8500)
 await ctx.addInitScript(() => {
  document.addEventListener('click', e => {
   if (e.target.closest?.('a[href^="tel:"],a[href^="sms:"]')) e.preventDefault()
  }, true)
  window.__cspViolations = []
  document.addEventListener('securitypolicyviolation', (event) => {
   window.__cspViolations.push(`${event.violatedDirective} ${event.blockedURI}`)
  })
 })
 await ctx.addInitScript({ path: axeSource })
 await ctx.route('**/*', route => { const u=route.request().url(); if (u.startsWith(base) && !u.startsWith(base+'api/')) return route.continue(); blocked++; return route.abort() })
 await serveNaList(ctx)
 const p = await ctx.newPage(); p.on('pageerror', () => errors.push(true))
 const id = x => p.getByTestId(x), dialog = p.getByRole('dialog')
 const snapshots = [], seen = new Set()
 async function shot(name) {
  await p.waitForTimeout(350)
  if (!await dialog.count()) assert.equal(await p.getByRole('main').count(), 1, `${name}: one main landmark`)
  const info = await p.evaluate(async () => {
   const dialog = document.querySelector('[role=dialog]') || document.body
   const links = [...dialog.querySelectorAll('a,button,input,select,textarea,[role=switch]')].filter(e => e.getClientRects().length).map(e => {
    const r = e.getBoundingClientRect()
    return { label: (e.getAttribute('aria-label') || e.innerText || e.placeholder || e.dataset.testid || '').trim().slice(0, 55), y: Math.round(r.y), aboveFold: r.y >= 0 && r.bottom <= innerHeight && e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) }
   })
   const audit = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })
   return { route: location.pathname, text: document.body.innerText.slice(0, 2400), overflow: document.documentElement.scrollWidth - innerWidth, links, csp: window.__cspViolations || [], violations: audit.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary, html: n.html.slice(0, 200) })) })) }
   })
   assert.equal(info.overflow, 0, `${name}: horizontal overflow`)
   assert.deepEqual(info.csp, [], `${name}: CSP violations`)
   assert.equal(info.violations.length, 0, `${name}: ${JSON.stringify(info.violations)}`)
  if (name !== '02-guest-talk' && name !== 'discreet-talk') await p.evaluate(() => document.body.focus?.())
  if (name !== 'sponsor') assert.equal(info.links.filter(x => x.label).length > 0, true, `${name}: interactive controls`)
  if (process.env.RC_SCREENSHOTS) await p.screenshot({ path: resolve(process.env.RC_SCREENSHOTS, `${name}.png`), animations: 'disabled' })
  seen.add(name); snapshots.push({ name, ...info })
  console.log(name, info.route, 'axe', info.violations.length)
 }
 const response = await p.goto(base + 'meetings')
 await id('guest-meetings').waitFor()
 for (const [key, value] of Object.entries(securityHeaders)) assert.equal(response.headers()[key], value, `${key}: configured security header`)
 assert.match(securityHeaders['content-security-policy'], /(?:^|;\s*)media-src [^;]*\bdata:/, 'CSP allows recorded journal audio')
 const audioCspIssues = await p.evaluate(async () => {
  const audio = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA=')
  audio.preload = 'metadata'
  audio.load()
  await new Promise((resolve) => setTimeout(resolve, 80))
  return window.__cspViolations || []
 })
 assert.deepEqual(audioCspIssues, [], 'recorded data: audio loads under CSP')
 assert.equal(await p.evaluate(() => getComputedStyle(document.documentElement).colorScheme), 'dark', 'native controls follow the dark theme')
 assert.equal(await p.locator('input[type=date],#input-clean-date').count(), 0)
 assert.deepEqual(await p.evaluate(() => window.location.pathname), '/meetings')
 await shot('01-guest-meetings')
 await p.getByRole('button', { name: 'Talk to someone' }).click(); await dialog.waitFor(); await shot('02-guest-talk'); await p.keyboard.press('Escape'); await dialog.waitFor({ state: 'hidden' })
 await id('link-guest-setup').click(); await id('input-name').waitFor()
 assert.equal(await p.evaluate(() => window.scrollY), 0, 'a new route starts at the top')
 assert.ok(await p.getByRole('button', { name: 'Talk to someone' }).count() > 0)
 // Also for someone with no saved profile, before the member layout or its dock exists.
 await p.setViewportSize({ width: 360, height: 640 })
 await p.evaluate(() => document.fonts.ready)
 assert.ok(await id('link-guest-meetings').evaluate(el => {
  const r = el.getBoundingClientRect()
  return scrollY === 0 && r.top >= 0 && r.bottom <= innerHeight && [r.top + 3, r.bottom - 3].every(y => el.contains(document.elementFromPoint(r.left + r.width / 2, y)))
 }), 'the entire guest meeting shortcut is visible before scrolling')
 await p.setViewportSize({ width: 320, height: 568 })
 await p.evaluate(() => { document.documentElement.style.fontSize = '200%' })
 assert.ok(await p.getByText('Recovery Companion', { exact: true }).first().evaluate(el => {
  const box = el.closest('p')
  return box.scrollWidth <= box.clientWidth + 1 && document.documentElement.scrollWidth === innerWidth
 }), 'the setup header reflows at double text')
 await id('input-name').fill('River'); await id('input-clean-date').fill('2026-12-24')
 await id('button-continue-step-1').tap(); await id('button-continue-step-2').waitFor()
 await p.evaluate(() => { document.documentElement.style.fontSize = '' })
 await p.setViewportSize({ width: 360, height: 740 }); await shot('03-gratitude')
 await id('button-continue-step-2').click(); await id('button-finish-onboarding').waitFor(); await shot('04-finish')
 await id('button-finish-onboarding').click()
 await p.waitForURL(url => url.pathname === '/meetings'); await p.locator('h1').waitFor(); await shot('05-after-setup')
 for (const [name, path] of [['day-one', ''], ['steps', 'steps'], ['journal', 'journal'], ['contacts', 'contacts'], ['more', 'more'], ['worksheets', 'worksheets'], ['resources', 'resources'], ['analytics', 'analytics'], ['achievements', 'achievements'], ['usage-insights', 'usage-insights'], ['ai-sponsor', 'ai-sponsor'], ['sponsor-connection', 'sponsor-connection'], ['settings', 'settings'], ['emergency', 'emergency'], ['sponsor', 'sponsor'], ['meetings', 'meetings?tab=timer']]) {
  await p.goto(base + path); await p.waitForLoadState('networkidle'); await shot(name)
 }
 for (const path of ['garden', 'room', 'today-reflection', 'plans', 'coming-back', 'avatar', 'missing-page']) {
  await p.goto(base + path)
  await p.waitForLoadState('networkidle')
  assert.equal(await p.getByRole('main').count(), 1, `${path}: one main landmark`)
  if (path === 'today-reflection') {
   await p.setViewportSize({ width: 320, height: 568 })
   await p.evaluate(() => { document.documentElement.style.fontSize = '200%' })
   assert.ok(await p.locator('label[for]').evaluateAll(labels => labels.length > 0 && labels.every(el => el.scrollWidth <= el.clientWidth + 1)), 'optional labels can wrap')
   await id('link-back-journal').focus(); await p.keyboard.press('Tab')
   const writing = id('input-daily-share')
   await writing.focus()
   assert.ok(await writing.evaluate(el => {
    const style = getComputedStyle(el)
    return el === document.activeElement && style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2
   }), 'the ruled page keeps a visible keyboard focus ring')
   await p.evaluate(() => { document.documentElement.style.fontSize = '' })
   await p.setViewportSize({ width: 360, height: 740 })
  }
 }
 // Sponsor link: the first thing to do is on the first screen, and every disclosure still comes before the choices.
 const sizes = [[320, 680], [360, 740], [390, 844]]
 const sponsorPage = async (action, name) => {
  for (const [width, height] of sizes) {
   await p.setViewportSize({ width, height }); await p.goto(base + 'sponsor-connection'); await id(action).waitFor(); await p.evaluate(() => document.fonts.ready)
   const seen = await p.evaluate(key => {
    const el = document.querySelector(`[data-testid=${key}]`), r = el.getBoundingClientRect(), list = document.querySelector('[data-testid=sponsor-promises]')
    const choose = document.querySelector('[data-testid=sponsor-choose]'), before = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
    return { tall: r.height, clear: r.top >= 0 && [r.top + 2, r.bottom - 2].every(y => el.contains(document.elementFromPoint(r.x + r.width / 2, y))), promises: [...list.children].filter(li => li.checkVisibility() && li.getClientRects().length).map(li => li.innerText), ordered: before(list, choose) }
   }, action)
   assert.ok(seen.tall >= 44 && seen.clear, `${width} ${name}: first action is a full target clear of the nav`)
   assert.equal(seen.promises.length, 5); assert.ok(seen.ordered, 'disclosures come before the choices')
   for (const said of [/Nothing is sent until you preview/, /Every send needs its own confirmation/, /Anyone with the link can read the answers you send, which questions they belong to and when they were edited and sent/, /encrypted on this phone/, /cannot erase copies/]) assert.ok(seen.promises.some(x => said.test(x)), String(said))
   assert.ok(await id('button-create-sponsor-link').isDisabled()); await shot(`${name}-${width}`)
  }
 }
 // Writing Helper: every fact is on the page without a tap and before the choice, and both choices show at once on an ordinary phone.
 for (const [width, height] of [[320, 680], [360, 640], [390, 844]]) {
  await p.setViewportSize({ width, height }); await p.goto(base + 'ai-sponsor'); await id('button-ai-consent-accept').waitFor(); await p.evaluate(() => document.fonts.ready)
  const seen = await p.evaluate(() => {
   const at = key => document.querySelector(`[data-testid=${key}]`), yes = at('button-ai-consent-accept'), no = at('button-ai-consent-decline'), page = yes.closest('div.mx-auto')
   const said = [...page.querySelectorAll('h1,h2,p,li')].filter(el => el.checkVisibility() && el.getClientRects().length && [yes, no].every(b => el.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING))
   const clear = el => { const r = el.getBoundingClientRect(); return [r.top + 2, r.bottom - 2].every(y => el.contains(document.elementFromPoint(r.x + r.width / 2, y))) }
   return { said: said.map(el => el.innerText).join('\n'), tall: [yes, no].map(el => el.getBoundingClientRect().height), clear: [yes, no].every(clear), hidden: page.querySelectorAll('details,[aria-expanded]').length }
  })
  for (const fact of [/To answer, your text goes over the internet, through our server, to OpenCode, an outside AI service that handles it under its own terms/, /Leave out names and addresses/, /Nothing is sent until you agree/, /only the message you send/, /Earlier messages and your journal are not added/, /does not remember/, /summary or patterns: parts of your journal, step answers and check-ins/, /the words you type and a short request for help/, /exact text first for a summary, patterns or share. It goes only if you press Send/, /internet address/, /Not a person, not your sponsor and not a counsellor/, /can be wrong/, /emergency call local emergency services/, /stop at any time/, /works without it/]) assert.match(seen.said, fact, `${width}: said before the choice`)
  assert.equal(await p.getByRole('heading', { name: 'What it is not' }).count(), 1); assert.equal(seen.hidden, 0); assert.ok(seen.tall.every(tall => tall >= 44))
  if (width === 390) assert.ok(seen.clear, 'both choices are on the first screen')
  await shot(`helper-consent-${width}`)
 }
 await sponsorPage('link-write-answer', 'sponsor-empty')
 assert.equal(await id('button-choose-answers').count(), 0)
 await id('link-write-answer').click(); await p.waitForURL(url => url.pathname === '/steps')
 // Steps is a shelf now: open the book, choose the step, turn past its title page.
 await id('book-open').click(); await id('step-card-1').click(); await id('step-title-page').waitFor(); await id('button-next').click()
 await p.locator('textarea[data-testid^=answer-]').first().fill('Synthetic answer'); await id('write-status').filter({ hasText: 'Saved on this phone' }).waitFor()
 await sponsorPage('button-choose-answers', 'sponsor-ready')
 assert.equal(await id('link-write-answer').count(), 0)
 for (const [width, height] of sizes) {
  await p.setViewportSize({ width, height }); await p.goto(base + 'sponsor-connection'); await id('button-choose-answers').focus(); await p.keyboard.press('Enter')
  const heading = p.getByRole('heading', { name: 'Choose what to share' }), box = p.locator('[data-testid^=checkbox-share-]').first()
  assert.ok(await heading.evaluate(el => el === document.activeElement), 'focus lands on the section heading')
  assert.ok(await heading.evaluate(el => { const r = el.getBoundingClientRect(); return r.top >= 0 && el.contains(document.elementFromPoint(r.x + 4, r.y + r.height / 2)) }), `${width}: heading in view`)
  assert.ok(await box.evaluate(el => { const r = el.getBoundingClientRect(); return el === document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) }), `${width}: first choice in view`)
  assert.equal(await p.locator('input[type=checkbox]:checked').count(), 0); assert.ok(await id('button-create-sponsor-link').isDisabled()); assert.equal(new URL(p.url()).hash, '')
  await p.keyboard.press('Tab'); assert.ok(await box.evaluate(el => el === document.activeElement), 'next tab stop is the first answer')
 }
 await shot('sponsor-choose-390'); await p.setViewportSize({ width: 360, height: 740 })
 await p.goto(base + 'settings')
 await id('settings-jump').press('Enter')
 await p.getByRole('button', { name: 'Your data', exact: true }).press('Enter')
 assert.ok(await p.locator('#settings-data').evaluate(el => {
  const r = el.getBoundingClientRect()
  return el === document.activeElement && !document.querySelector('details[open]') && r.top >= 0 && el.contains(document.elementFromPoint(r.left + 3, r.top + r.height / 2))
 }), 'Settings closes its shortcut list and moves focus to the chosen group')
 await p.getByRole('switch', { name: /discreet/i }).click(); await p.waitForTimeout(350); await p.goto(base); await id('nav-home').waitFor(); await shot('discreet')
 await id('nav-emergency').click(); await dialog.waitFor(); await shot('discreet-talk'); await p.keyboard.press('Escape')
 await dialog.waitFor({ state: 'hidden' }); await id('nav-more').click(); await id('nav-steps').waitFor()
 assert.doesNotMatch(await id('nav-steps').innerText(), /\d/, 'discreet Writing tile must not display a step number or count')
 await p.goto(base); await id('nav-home').waitFor(); await p.keyboard.press('Control+k'); await dialog.waitFor(); await shot('command-palette'); await p.keyboard.press('Escape'); await dialog.waitFor({ state: 'hidden' })
 assert.equal(seen.size, snapshots.length)
 assert.deepEqual(errors, []); assert.equal(blocked, 0)
 console.log('PASS', snapshots.length, 'states; axe WCAG A/AA; synthetic onboarding guest route; no blocked requests or page errors')
} finally { await browser.close(); server.httpServer.close() }