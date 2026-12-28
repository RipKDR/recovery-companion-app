// Unlock moments and backgrounds: what was already reached is not announced, a new thing is shown once and only on
// Home, discreet mode shows nothing at all, and what is unlocked stays when the clean date moves.
// Synthetic data in a throwaway browser profile. Only the local build is reachable.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome' })
const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, reducedMotion: 'reduce', timezoneId: 'Australia/Melbourne', locale: 'en-AU', serviceWorkers: 'block' })
await ctx.route('**/*', (route) => (route.request().url().startsWith(url) && !route.request().url().startsWith(`${url}api/`) ? route.continue() : route.abort()))
const page = await ctx.newPage()
page.setDefaultTimeout(15_000)
await page.clock.setFixedTime(new Date('2026-12-23T12:00:00+11:00'))
const problems = []
page.on('pageerror', (error) => problems.push(error.message))
const id = (key) => page.getByTestId(key)

/** Reads the saved state, or changes it with `source`, a function body over `state`. */
const saved = (source = '') =>
  page.evaluate((source) => new Promise((done, fail) => {
    const request = indexedDB.open('keyval-store')
    request.onsuccess = () => {
      const store = () => request.result.transaction('keyval', 'readwrite').objectStore('keyval')
      const get = store().get('recovery-companion-storage')
      get.onsuccess = () => {
        const value = typeof get.result === 'string' ? JSON.parse(get.result) : get.result
        if (!source) { request.result.close(); return done(value.state) }
        new Function('state', source)(value.state)
        const put = store().put(typeof get.result === 'string' ? JSON.stringify(value) : value, 'recovery-companion-storage')
        put.onsuccess = () => { request.result.close(); done(value.state) }
        put.onerror = () => fail(put.error)
      }
    }
  }), source)
const until = async (test, what) => {
  for (let tries = 0; tries < 60; tries++) {
    if (test(await saved())) return
    await page.waitForTimeout(100)
  }
  assert.fail(what)
}
/** Long enough for the moment to have come if it was going to. */
const quiet = async (what) => {
  await page.waitForTimeout(1500)
  assert.equal(await id('unlock-stage').count(), 0, what)
}

try {
  await page.goto(url)
  await id('input-name').fill('Demo')
  await id('input-clean-date').fill('2026-09-15')
  for (const key of ['button-continue-step-1', 'button-continue-step-2', 'button-finish-onboarding']) await id(key).click()
  await until((state) => state.celebratedMilestones['seen-baseline'], 'no baseline was recorded')
  await quiet('what was already reached was announced')
  await page.locator('[data-testid=backdrop] [data-scene=gum-trees]').waitFor({ state: 'attached' })

  // Something new: shown once, with the tag as the hero and the background named under it.
  const forget = `for (const k of ['keytag-90d', 'seen-keytag-90d', 'seen-scene-gum-trees']) delete state.celebratedMilestones[k]`
  await saved(forget)
  await page.goto(url + 'journal')
  await quiet('a moment opened away from Home')
  await id('nav-home').click()
  await id('unlock-stage').waitFor()
  assert.equal(await page.getByRole('dialog', { name: '90 days keytag' }).count(), 1, 'the moment has no name to read out')
  await id('unlock-others').getByText('Gum trees').waitFor()
  for (const button of ['unlock-see', 'unlock-not-now']) assert.ok((await id(button).boundingBox()).height >= 44, `${button} is too small to tap`)
  // Help stays one tap away: the bottom bar is not under the stage.
  await id('nav-emergency').click({ trial: true })
  // ...and nothing under the stage can be reached by keyboard or screen reader.
  assert.ok(await id('button-keytags').evaluate((el) => Boolean(el.closest('[inert]'))), 'Home is still reachable behind the stage')
  assert.ok(await id('nav-emergency').evaluate((el) => !el.closest('[inert]')), 'Talk was made inert')
  await id('unlock-not-now').tap()
  await id('unlock-stage').waitFor({ state: 'detached' })
  await until((state) => state.celebratedMilestones['keytag-90d'], 'the tag did not reach the ring')
  await page.reload()
  await id('nav-home').waitFor()
  await quiet('the moment replayed')

  // A sheet that opens by itself ends it: the stage is never shared with, or laid over, a sheet.
  await saved(forget)
  await page.goto(url + 'journal')
  await id('nav-home').click()
  await id('unlock-stage').waitFor()
  await page.evaluate(() => {
    const sheet = document.body.appendChild(document.createElement('div'))
    sheet.setAttribute('role', 'dialog')
  })
  await id('unlock-stage').waitFor({ state: 'detached' })
  await page.reload()
  await id('nav-home').waitFor()

  // Left open and navigated away from, it is over: it does not come back with Home.
  await saved(forget)
  await page.reload()
  await id('unlock-stage').waitFor()
  await page.evaluate(() => { history.pushState(null, '', '/journal') })
  await id('unlock-stage').waitFor({ state: 'detached' })
  await page.evaluate(() => { history.pushState(null, '', '/') })
  await quiet('a moment left behind came back')

  // A new clean date takes nothing back.
  await saved(`state.profile.cleanDate = '2026-12-20'`)
  await page.reload()
  await quiet('editing the clean date was announced')
  await page.locator('[data-testid=backdrop] [data-scene=gum-trees]').waitFor({ state: 'attached' })

  // Nothing in the picture runs through a row, a chart or a page being written on: they are solid. Only loose words are edged.
  await page.goto(url + 'privacy.html')
  await saved(`
    const person = (id, name) => ({ id, name, phone: '0400000000', relationshipType: 'friend', isEmergencyContact: false, createdAtISO: '2026-12-01T00:00:00Z', updatedAtISO: '2026-12-01T00:00:00Z' })
    state.fellowshipContacts = { a: person('a', 'Sam'), b: person('b', 'Robin') }
    state.reflections = { r: { id: 'r', date: '2026-12-20', spoke: 'Enough', createdAtISO: '2026-12-20T01:00:00Z', updatedAtISO: '2026-12-20T01:00:00Z' } }
    state.meetings = [{ id: 'went', date: '2026-12-20', name: 'Riverside', program: 'NA' }]
    state.journalEntries = { e: { id: 'e', date: '2026-12-20', content: 'Kept', mood: 6, tags: [], updatedAtISO: '2026-12-20T01:00:00Z' } }`)
  // The first meeting and entry are something new, which Home says once.
  await page.goto(url)
  await id('unlock-not-now').tap()
  await id('unlock-stage').waitFor({ state: 'detached' })
  for (const path of ['', 'contacts', 'resources', 'worksheets', 'usage-insights', 'today-reflection', 'meetings', 'journal', 'more', 'coming-back', 'analytics', 'avatar', 'steps', 'achievements', 'settings', 'plans', 'sponsor-connection']) {
    await page.goto(url + path)
    await id('backdrop').waitFor({ state: 'attached' })
    const ROW = ':is(a, button).group:is(.min-h-14, .min-h-16):not([data-testid^=rhythm-]), textarea, [data-testid^=meeting-went], [data-testid^=keepsake-], svg.recharts-surface'
    await page.locator(['steps', 'achievements', 'settings', 'plans', 'sponsor-connection'].includes(path) ? 'h1' : ROW).first().waitFor()
    await page.waitForLoadState('networkidle')
    const seen = await page.evaluate((rows) => {
      const under = (el) => {
        for (let at = el; at && at !== document.body; at = at.parentElement) {
          const paint = getComputedStyle(at).backgroundColor
          const alpha = /^rgba|\//.test(paint) ? Number.parseFloat(paint.split(/[,/]/).at(-1)) : 1
          if (alpha === 1) return { paint }
        }
        return null
      }
      // An edge in the page's colour cannot be seen on that same colour.
      const page = getComputedStyle(document.body).backgroundColor
      const shown = [...document.querySelectorAll('body *')].filter((el) => el.checkVisibility())
      const name = (el) => el.closest('[data-testid]')?.dataset.testid ?? el.textContent.slice(0, 40)
      return {
        bare: shown.filter((el) => el.matches(rows) && !under(el)).map(name),
        glowing: shown.filter((el) => [...el.childNodes].some((node) => node.nodeType === 3 && node.data.trim()) && getComputedStyle(el).textShadow !== 'none' && ![undefined, page].includes(under(el)?.paint)).map(name),
        loose: shown.filter((el) => [...el.childNodes].some((node) => node.nodeType === 3 && node.data.trim()) && !el.closest('.sr-only, #recharts_measurement_span') && getComputedStyle(el).textShadow === 'none' && !under(el)).map((el) => `${name(el)}: ${el.textContent.trim().slice(0, 40)}`),
      }
    }, ROW)
    assert.deepEqual(seen, { bare: [], glowing: [], loose: [] }, `/${path} over a picture`)
  }

  // Keep one, or none; the ones ahead say when they open.
  await page.goto(url + 'settings')
  await id('button-colour').click()
  await id('colour-scenes').click()
  await id('scene-locked-headland').getByText('Opens at 180 days').waitFor()
  await id('scene-low-hills').click()
  await until((state) => state.settings.scene === 'low-hills', 'the choice was not saved')
  await page.locator('[data-testid=backdrop] [data-scene=low-hills]').waitFor({ state: 'attached' })
  await id('scene-none').click()
  await until((state) => state.settings.scene === 'none', 'none was not saved')
  assert.equal(await id('backdrop').count(), 0, 'none still shows a background')

  // Corrected to earlier: the new keytag is not a moment, and it still drops onto the ring.
  await page.goto(url)
  await saved(`state.profile.cleanDate = '2026-06-01'`)
  await page.reload()
  await until((state) => state.celebratedMilestones['keytag-6m'], 'the tag never reached the ring')
  await quiet('a corrected clean date was announced')

  // Discreet: no background and no moment, whatever is waiting.
  await saved(`state.settings.scene = undefined; state.settings.discreetMode = true; ${forget}`)
  await page.goto(url)
  await id('nav-home').waitFor()
  await quiet('a moment opened in discreet mode')
  assert.equal(await id('backdrop').count(), 0, 'discreet mode shows a background')

  assert.deepEqual(problems, [])
  console.log('PASS unlock moments and backgrounds')
} catch (error) {
  if (process.env.RC_SCREENSHOTS) await page.screenshot({ path: join(process.env.RC_SCREENSHOTS, 'failed.png') }).catch(() => {})
  throw error
} finally {
  await browser.close()
  await server.close()
}
process.exit(0)
