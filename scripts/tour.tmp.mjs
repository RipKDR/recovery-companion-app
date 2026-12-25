import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { serveNaList } from './na-list.mjs'
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const out = process.env.RC_SCREENSHOTS
mkdirSync(out, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome' })
const long = 'I kept telling myself it was only on weekends. Then it was Sunday night, then Monday lunch, and I was arranging the whole week around it without admitting that to anyone.\n\nMy sister noticed first. I was short with her and called it tiredness.'
const answer = (q, s, text) => ({ questionId: q, stepNumber: s, answer: text, updatedAtISO: '2026-03-03T09:00:00.000Z' })
const book = (n, cover, answers, date) => ({ id: `book_${n}`, cover, startedAtISO: date, answers, lastStepQuestion: {}, updatedAtISO: date })
const many = Object.fromEntries([1, 2, 3].flatMap((s) => [1, 2, 3, 4, 5].map((q) => [`${s}:q${q}`, answer(`q${q}`, s, 'Invented words.')])))
const views = [['d390', 390, 844, 'dark'], ['l390', 390, 844, 'light'], ['d320', 320, 640, 'dark']]
for (const [tag, width, height, scheme] of views) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, hasTouch: true, locale: 'en-AU', serviceWorkers: 'block' })
  ctx.setDefaultTimeout(8000)
  await ctx.addInitScript((theme) => localStorage.setItem('theme', theme), scheme)
  await ctx.route('**/*', (r) => (r.request().url().startsWith(url) && !r.request().url().includes('/api/') ? r.continue() : r.abort()))
  await serveNaList(ctx)
  const page = await ctx.newPage()
  const id = (k) => page.getByTestId(k)
  const names = []
  const shot = async (name) => { await page.screenshot({ path: `${out}/${tag}-${name}.png` }); names.push(name) }
  const settle = async () => { await id('book-opener').waitFor({ state: 'detached' }); await page.waitForTimeout(450) }
  await page.goto(url)
  await id('input-name').fill('Demo'); await id('input-clean-date').fill('2024-02-10')
  for (const k of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(k).click()
  await id('nav-home').waitFor(); await page.waitForTimeout(500)
  const seed = async (next) => {
    await page.goto(`${url}privacy.html`)
    await page.evaluate((next) => new Promise((res) => { const r = indexedDB.open('keyval-store'); r.onsuccess = () => { const s = r.result.transaction('keyval', 'readwrite').objectStore('keyval'); const g = s.get('recovery-companion-storage'); g.onsuccess = () => { const rec = JSON.parse(g.result); Object.assign(rec.state, next, next.theme ? { settings: { ...rec.state.settings, theme: next.theme } } : {}); s.put(JSON.stringify(rec), 'recovery-companion-storage').onsuccess = () => res() } } }), next)
  }
  await seed({ theme: scheme })
  await page.goto(`${url}steps`); await id('shelf').waitFor(); await page.waitForTimeout(300)
  await shot('01-shelf-empty')
  await seed({
    openBookId: 'book_9',
    stepAnswers: { '1:q1': answer('q1', 1, long), '1:q2': answer('q2', 1, 'Short one.') },
    stepBooks: {
      book_1: book(1, { title: 'First time through', colour: 'oxblood', pattern: 'scallops' }, many, '2024-04-02T00:00:00.000Z'),
      book_2: book(2, { title: 'Winter', line: 'Keep coming back to the page', colour: 'sand', pattern: 'hills' }, { '1:q1': answer('q1', 1, 'x') }, '2025-06-09T00:00:00.000Z'),
      book_3: book(3, { title: 'Sea wall', colour: '#d9d4ff', pattern: 'waves' }, { '1:q1': answer('q1', 1, 'x') }, '2025-11-12T00:00:00.000Z'),
      book_9: { ...book(9, { title: 'The long way home', line: 'One day, then the next', colour: 'forest', pattern: 'sunrise' }, {}, '2026-05-01T00:00:00.000Z') },
    },
  })
  await page.goto(`${url}steps`); await id('shelf').waitFor(); await page.waitForTimeout(300)
  await shot('02-shelf')
  await page.evaluate(() => window.scrollTo(0, 99999)); await page.waitForTimeout(150)
  await shot('03-shelf-bottom')
  await page.evaluate(() => window.scrollTo(0, 0))
  const freeze = (ms) => page.evaluate((ms) => { for (const a of document.getAnimations()) if (a.effect?.getComputedTiming().duration === 820) { a.pause(); a.currentTime = ms } }, ms)
  await id('book-open').click()
  await freeze(120); await shot('04-open-120'); await freeze(250); await shot('05-open-250')
  await page.waitForTimeout(500)
  for (const t of [380, 480, 600, 720]) { await freeze(t); await shot(`06-open-${t}`) }
  await id('book-opener').click(); await settle()
  await shot('07-contents')
  await page.evaluate(() => window.scrollTo(0, 420)); await shot('08-contents-rows')
  await id('step-card-4').click(); await id('step-title-page').waitFor(); await page.waitForTimeout(300)
  await shot('09-title')
  await id('button-next').click(); await page.waitForTimeout(450)
  await shot('10-question-empty')
  await id('button-back').click(); await id('step-card-1').click(); await id('button-next').waitFor(); await page.waitForTimeout(300)
  if (!(await id('question-q1').count())) { await id('button-previous').click(); await page.waitForTimeout(400); if (!(await id('question-q1').count())) { await id('button-previous').click(); await page.waitForTimeout(400) } }
  await shot('11-question-long')
  const cdp = await ctx.newCDPSession(page)
  const box = await id('book-leaves').boundingBox()
  const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: box.y + 40 }] })
  for (const [name, part] of [['12-turn-early', 0.7], ['13-turn-mid', 0.4]]) {
    await touch('touchStart', box.x + box.width - 25)
    for (let k = 1; k <= 6; k++) { await touch('touchMove', box.x + box.width - 25 - (box.width * (1 - part) * k) / 6); await page.waitForTimeout(25) }
    await shot(name); await touch('touchCancel'); await page.waitForTimeout(400)
  }
  await id('button-questions').click(); await page.waitForTimeout(500)
  await page.locator('[data-testid^=question-jump-]').last().click(); await page.waitForTimeout(500)
  await page.evaluate(() => window.scrollTo(0, 99999)); await page.waitForTimeout(200)
  await shot('14-last-page')
  await page.goto(`${url}steps`); await page.goBack().catch(() => {})
  await page.goto(`${url}steps`); await id('shelf').waitFor()
  await id('button-dress').click(); await id('cover-editor').waitFor(); await page.waitForTimeout(600)
  await shot('15-cover')
  await id('tab-cover-stamp').click(); await id('cover-pattern-none').scrollIntoViewIfNeeded(); await page.waitForTimeout(200)
  await shot('16-cover-mid')
  await id('tab-cover-picture').click(); await id('button-draw').scrollIntoViewIfNeeded(); await shot('17-cover-bottom')
  await id('button-draw').click(); await id('drawing-canvas').scrollIntoViewIfNeeded(); await page.waitForTimeout(200)
  const pad = await id('drawing-canvas').boundingBox()
  await page.mouse.move(pad.x + 30, pad.y + pad.height * 0.62); await page.mouse.down()
  for (let k = 1; k <= 20; k++) await page.mouse.move(pad.x + 30 + k * (pad.width - 60) / 20, pad.y + pad.height * 0.68 + Math.sin(k / 2) * 30)
  await page.mouse.up(); await page.waitForTimeout(200)
  await shot('18-drawing')
  await id('button-cancel-cover').click(); await id('button-save-cover').waitFor({ state: 'detached' })
  await id('button-start-book').click(); await page.waitForTimeout(600); await shot('19-new-ask')
  await id('button-cancel-cover').click(); await id('button-save-cover').waitFor({ state: 'detached' })
  await id('button-cover-book_1').click(); await page.waitForTimeout(400); await id('button-remove-book').click(); await page.waitForTimeout(700); await shot('20-remove')
  // Contact sheets, so a whole round can be looked at together.
  const sheet = await browser.newPage()
  for (let from = 0, n = 1; from < names.length; from += 8, n++) {
    const cells = names.slice(from, from + 8).map((name) => `<figure><img src="data:image/png;base64,${readFileSync(`${out}/${tag}-${name}.png`).toString('base64')}"><figcaption>${name}</figcaption></figure>`).join('')
    const w = width === 320 ? 256 : 292
    await sheet.setViewportSize({ width: w * 4 + 50, height: 100 })
    await sheet.setContent(`<style>body{margin:0;padding:5px;background:#f0f;display:grid;grid-template-columns:repeat(4,${w}px);gap:10px;font:12px sans-serif}figure{margin:0}img{width:100%;display:block}figcaption{background:#fff;color:#000}</style>${cells}`)
    await sheet.screenshot({ path: `${out}/sheet-${tag}-${n}.png`, fullPage: true })
  }
  await ctx.close()
  console.log(tag, names.length)
}
await browser.close()
process.exit(0)
