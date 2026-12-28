// Production preview with isolated Chrome. Real held IndexedDB success, synthetic data only.
import { serveNaList } from './na-list.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = server.resolvedUrls.local[0]
assert.equal(new URL(base).hostname, '127.0.0.1')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const errors = [], outside = []
const screenshot = async (page, name) => process.env.RC_SCREENSHOTS && page.screenshot({ path: `${process.env.RC_SCREENSHOTS}/${name}.png` })
const addCallTrap = () => {
 window.calls = []
 document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="tel:"],a[href^="sms:"]')
  if (a) { e.preventDefault(); window.calls.push(a.getAttribute('href')) }
 }, true)
}
const rowTop = async id => Math.round((await id('help-lines-row').boundingBox()).y)
const positions = dialog => dialog.locator('a[href^="tel:"]').evaluateAll(nodes => nodes.map(a => ({ href: a.getAttribute('href'), y: a.getBoundingClientRect().y })))
/** Set-up reaches the phone, then the app is left: a fixture written while it is open can be replaced by its own late save. */
async function leaveOnceSaved(page) {
 await page.waitForFunction(() => new Promise((resolve, reject) => {
  const r = indexedDB.open('keyval-store'); r.onerror = reject
  r.onsuccess = () => { const q = r.result.transaction('keyval').objectStore('keyval').get('recovery-companion-storage'); q.onsuccess = () => { r.result.close(); resolve(q.result ? JSON.parse(q.result).state.onboardingComplete : false) } }
 }))
 await page.goto(base + 'privacy.html')
}
async function finishSetup(page, id, name='River') {
 await page.goto(base); await id('input-name').fill(name); await id('input-clean-date').fill('2026-12-24')
 for (const n of ['button-continue-step-1','button-continue-step-2','button-finish-onboarding']) await id(n).click()
 await id('nav-home').waitFor()
}
try {
 // Hold the first profile read after reload at three viewport sizes, three trials each.
 for (const [width, theme] of [[360, 'dark'], [320, 'dark'], [390, 'light']]) for (let trial = 0; trial < 3; trial++) {
  const ctx = await browser.newContext({ viewport: { width, height: 740 }, timezoneId: 'Australia/Melbourne', reducedMotion: 'reduce', serviceWorkers: 'block', colorScheme: theme, isMobile: true, hasTouch: true }); ctx.setDefaultTimeout(8500)
  try {
   await ctx.route('**/*', route => route.request().url().startsWith(base) && !route.request().url().startsWith(base + 'api/') ? route.continue() : (outside.push(route.request().url()), route.abort()))
   await serveNaList(ctx)
   await ctx.addInitScript(addCallTrap)
   await ctx.addInitScript(() => {
    if (sessionStorage.getItem('arm') !== '1') return
    sessionStorage.removeItem('arm')
    const open = IDBFactory.prototype.open
    let held = false
    IDBFactory.prototype.open = function (...args) {
     const r = open.apply(this, args)
     if (args[0] === 'keyval-store' && !held) r.addEventListener('success', e => {
      if (!e.isTrusted || held) return
      held = true; e.stopImmediatePropagation(); window.release = () => r.dispatchEvent(new Event('success'))
     }, true)
     return r
    }
   })
   const page = await ctx.newPage(), id = n => page.getByTestId(n), dialog = page.getByRole('dialog')
   page.on('pageerror', () => errors.push(true))
   await finishSetup(page, id)
   await page.evaluate(() => sessionStorage.setItem('arm','1'))
   await page.reload({ waitUntil: 'domcontentloaded' })
   await id('nav-emergency').waitFor(); await id('nav-emergency').click(); await dialog.waitFor()
   assert.deepEqual(await positions(dialog), [], 'no hotlines while people load')
   await id('help-lines-row').waitFor(); await page.waitForTimeout(220); const before = await rowTop(id)
   await page.evaluate(() => document.querySelector('[data-talk-heading]')?.focus())
   await screenshot(page, `${width}-${trial}-open`)
   await page.evaluate(() => window.release())
   await page.waitForFunction(() => !document.querySelector('[data-testid="landing"]'), null, { timeout: 5000 })
   await page.waitForTimeout(220)
   assert.ok(await dialog.isVisible(), `${width} ${trial}: Talk survives hydration`)
   assert.equal(await rowTop(id), before, `${width} ${trial}: the help-line row stays put`); assert.ok(await id('talk-add').isVisible())
   assert.equal(await dialog.locator('[data-talk-heading]').evaluate(e => document.activeElement === e), true)
   assert.equal(await page.evaluate(() => window.calls.length), 0)
   await screenshot(page, `${width}-${trial}-after`)
   await page.keyboard.press('Escape'); await dialog.waitFor({ state:'hidden' })
   assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-controls')), 'support-dialog', 'focus returns to a visible support trigger')
   await id('nav-emergency').click(); await dialog.waitFor(); await id('help-lines-row').click(); assert.equal(await dialog.locator('a[href^="tel:"]').count(), 7); await page.keyboard.press('Escape')
  } finally { await ctx.close() }
 }
 // People who arrive late never move the help-line row, nor the numbers if they are already open.
 for (const linesOpen of [false, true]) {
  const ctx = await browser.newContext({ viewport:{width:360,height:740}, reducedMotion:'reduce', serviceWorkers:'block', timezoneId:'Australia/Melbourne' }); ctx.setDefaultTimeout(8500)
  try {
   await ctx.route('**/*', route => route.request().url().startsWith(base) && !route.request().url().startsWith(base + 'api/') ? route.continue() : (outside.push(route.request().url()), route.abort()))
   await serveNaList(ctx)
   await ctx.addInitScript(addCallTrap)
   await ctx.addInitScript(() => {
    if (sessionStorage.getItem('arm') !== '1') return
    sessionStorage.removeItem('arm')
    const open = IDBFactory.prototype.open; let held = false
    IDBFactory.prototype.open = function (...args) { const r = open.apply(this, args); if (args[0] === 'keyval-store' && !held) r.addEventListener('success', e => { if (!e.isTrusted || held) return; held = true; e.stopImmediatePropagation(); window.release = () => r.dispatchEvent(new Event('success')) }, true); return r }
   })
   const page = await ctx.newPage(), id = n => page.getByTestId(n), dialog = page.getByRole('dialog'); page.on('pageerror', () => errors.push(true))
   await finishSetup(page, id)
   await leaveOnceSaved(page)
   await page.evaluate(async () => {
    const db = await new Promise((resolve,reject)=>{const r=indexedDB.open('keyval-store');r.onsuccess=()=>resolve(r.result);r.onerror=reject})
    const record = await new Promise((resolve,reject)=>{const q=db.transaction('keyval').objectStore('keyval').get('recovery-companion-storage');q.onsuccess=()=>resolve(q.result);q.onerror=reject})
    const data = JSON.parse(record)
    data.state.fellowshipContacts = { a:{id:'a',name:'Saved Person',phone:'0400000001',relationshipType:'sponsor'}, b:{id:'b',name:'Backup Person',phone:'0400000002',isEmergencyContact:true} }
    data.state.settings.talkRegion = 'New Zealand'
    await new Promise((resolve,reject)=>{const tx=db.transaction('keyval','readwrite');tx.objectStore('keyval').put(JSON.stringify(data),'recovery-companion-storage');tx.oncomplete=resolve;tx.onerror=reject}); db.close()
    sessionStorage.setItem('arm','1')
   })
   await page.goto(base, { waitUntil:'domcontentloaded' }); await id('nav-emergency').waitFor(); await id('nav-emergency').click(); await dialog.waitFor()
   assert.equal(await id('talk-first').count(), 0)
   if (linesOpen) await id('help-lines-row').click()
   await page.waitForTimeout(220)
   const before = linesOpen ? await positions(dialog) : await rowTop(id)
   if (linesOpen) assert.equal(before.length, 7)
   await page.evaluate(() => window.release()); await page.waitForFunction(() => !document.querySelector('[data-testid="landing"]'), null, { timeout:5000 }); await page.waitForTimeout(220)
   assert.deepEqual(linesOpen ? await positions(dialog) : await rowTop(id), before, 'people arriving do not move what was already there')
   if (linesOpen) await id('help-lines-back').click()
   assert.deepEqual((await positions(dialog)).map(({ href }) => href), ['tel:0400000001', 'tel:0400000002'])
   await screenshot(page, '360-contacts-after-load')
   assert.equal(await page.evaluate(() => window.calls.length), 0)
   await page.keyboard.press('Escape'); await dialog.waitFor({state:'hidden'})
   await id('nav-emergency').click(); await dialog.waitFor()
   assert.match(await id('help-lines-row').innerText(), /New Zealand/); await id('help-lines-row').click()
   assert.deepEqual((await positions(dialog)).map(({ href }) => href), ['tel:1737', 'tel:0800628632'], 'the saved country applies on the next open')
   await page.keyboard.press('Escape')
  } finally { await ctx.close() }
 }
 // Unreadable record: Talk remains open; explicit retry inside it preserves intent once. Ordinary reload never reopens it.
 {
  const ctx = await browser.newContext({ viewport:{width:360,height:740}, reducedMotion:'reduce', serviceWorkers:'block', timezoneId:'Australia/Melbourne' }); ctx.setDefaultTimeout(8500)
  try {
   await ctx.addInitScript(addCallTrap)
   await ctx.addInitScript(() => {
    if (sessionStorage.getItem('arm') !== '1') return
    sessionStorage.removeItem('arm')
    const open = IDBFactory.prototype.open
    let held = false
    IDBFactory.prototype.open = function (...args) {
     const r = open.apply(this, args)
     if (args[0] === 'keyval-store' && !held) r.addEventListener('success', e => { if (!e.isTrusted || held) return; held = true; e.stopImmediatePropagation(); window.releaseRead = () => r.dispatchEvent(new Event('success')) }, true)
     return r
    }
   })
   const page = await ctx.newPage(), id = n => page.getByTestId(n), dialog = page.getByRole('dialog'); page.on('pageerror', () => errors.push(true))
   await finishSetup(page, id)
   await leaveOnceSaved(page)
   const saved = await page.evaluate(async () => {
    const db = await new Promise((resolve,reject)=>{const r=indexedDB.open('keyval-store');r.onsuccess=()=>resolve(r.result);r.onerror=reject})
    const get = () => new Promise((resolve,reject)=>{const q=db.transaction('keyval').objectStore('keyval').get('recovery-companion-storage');q.onsuccess=()=>resolve(q.result);q.onerror=reject})
    const before = await get()
    await new Promise((resolve,reject)=>{const tx=db.transaction('keyval','readwrite');tx.objectStore('keyval').put('{damaged','recovery-companion-storage');tx.oncomplete=resolve;tx.onerror=reject}); db.close(); sessionStorage.setItem('arm','1'); return before
   })
   await page.goto(base, {waitUntil:'domcontentloaded'}); await id('nav-emergency').waitFor(); await id('nav-emergency').click(); await dialog.waitFor()
   assert.equal(await dialog.locator('a[href^="tel:"]').count(),0); await id('help-lines-row').waitFor()
   await page.evaluate(() => window.releaseRead()); await page.getByText('Your saved data didn’t open').waitFor({timeout:5000})
   assert.ok(await dialog.isVisible()); assert.equal(await dialog.locator('a[href^="tel:"]').count(),7)
   await page.evaluate(async good => { const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('keyval-store');r.onsuccess=()=>resolve(r.result);r.onerror=reject}); await new Promise((resolve,reject)=>{const tx=db.transaction('keyval','readwrite');tx.objectStore('keyval').put(good,'recovery-companion-storage');tx.oncomplete=resolve;tx.onerror=reject}); db.close() }, saved)
   await screenshot(page,'360-retry-open'); await id('support-retry-read').click(); await id('nav-home').waitFor(); await dialog.waitFor()
   assert.ok(await dialog.isVisible()); await id('talk-add').waitFor(); assert.equal(await dialog.locator('a[href^="tel:"]').count(),0)
   assert.equal(await page.evaluate(() => sessionStorage.getItem('support-resume-once')),null)
   await page.keyboard.press('Escape'); await dialog.waitFor({state:'hidden'})
   assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-controls')), 'support-dialog','retry reload restores focus on close')
   await page.reload(); await id('nav-home').waitFor(); assert.equal(await dialog.count(),0,'ordinary reload does not reopen support'); assert.equal(await page.evaluate(() => window.calls.length),0)
   await screenshot(page,'360-retry-after')
  } finally { await ctx.close() }
 }
 assert.deepEqual(errors, []); assert.deepEqual(outside, [])
 console.log('PASS 9 held-read trials, help-line row and open numbers stay put as people arrive, focus restored, no dials; unreadable shows every number, explicit retry preserves Talk once')
} finally { await browser.close(); server.httpServer.close() }
