// Local-only, mocked simulation (no deployment or live transfer):
// PLAYWRIGHT_CORE=/path/to/playwright-core node scripts/check-sponsor-privacy.mjs
// Uses Vite's dev server so it does not need a checkout build. Older links are seeded with a legacy fixture.
import { serveNaList } from './na-list.mjs'
import { openStep } from './open-step.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'vite'
import { open } from '../src/lib/sponsor-link/crypto.ts'
import { base64UrlToBytes, buildLinkUrl, bytesToBase64Url, deriveLinkId } from '../src/lib/sponsor-link/format.ts'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false },
  logLevel: 'error',
})
await server.listen()
const base = server.resolvedUrls.local[0]
assert.equal(new URL(base).hostname, '127.0.0.1')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })

const records = new Map()
const events = []
const consentHeaders = []
const findings = []
const external = []
let release = Promise.withResolvers()
let held = Promise.withResolvers()
let holdNext = false
let failDelete = false
let offline = false
let stage = 'startup'

const original = 'Fixture A'
const revised = 'Fixture B'
const privateNote = 'Fixture C'
const last = 'Fixture D'
const second = 'Fixture second private'
const secondEdited = 'Fixture second edited'
const staleEdit = 'Fixture stale edit'
const offlineEdit = 'Fixture offline send'
const afterStop = 'Fixture after a failed stop'
const secretMarkers = [original, revised, privateNote, last, second, secondEdited, staleEdit, offlineEdit, afterStop]

const check = (value, label) => {
  if (!value) findings.push(label)
}

function resetTransport() {
  records.clear()
  consentHeaders.length = 0
  events.length = 0
  findings.length = 0
  external.length = 0
  holdNext = false
  failDelete = false
  offline = false
  stage = 'startup'
  release = Promise.withResolvers()
  held = Promise.withResolvers()
}

function holdNextUpload() {
  held = Promise.withResolvers()
  release = Promise.withResolvers()
  holdNext = true
  return held.promise
}

async function until(read, matches, label) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const value = await read()
    if (matches(value)) return value
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error(`Timed out waiting for ${label}`)
}

async function profile(role, width) {
  const context = await browser.newContext({
    viewport: { width, height: 820 },
    timezoneId: 'Australia/Melbourne',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  })
  context.setDefaultTimeout(15000)
  await context.route('**/*', async (route) => {
    const request = route.request()
    const target = new URL(request.url())
    if (target.origin !== new URL(base).origin) {
      external.push(true)
      return route.abort()
    }
    if (!target.pathname.startsWith('/api/')) {
      // Unrelated CSS may be mid-edit; behavior checks do not need production styles.
      if (target.pathname === '/src/index.css') {
        return route.fulfill({ status: 200, contentType: 'application/javascript', body: 'export default {}' })
      }
      return route.continue()
    }
    const method = request.method()
    if (target.pathname !== '/api/sponsor-link' || (role === 'sponsor' && method !== 'GET')) {
      findings.push('unexpected request')
      return route.abort()
    }
    const id = target.searchParams.get('id')
    if (role === 'member' && offline) return route.abort('internetdisconnected')
    if (method === 'PUT') {
      if (holdNext) {
        holdNext = false
        held.resolve()
        await release.promise
      }
      const bytes = request.postDataBuffer()
      check(secretMarkers.every((marker) => !bytes.includes(marker)), 'unencrypted answer')
      records.set(id, bytes)
      consentHeaders.push(request.headers()['x-sponsor-consent'] ?? null)
      events.push('PUT')
      return route.fulfill({ status: 204 })
    }
    if (method === 'DELETE') {
      if (failDelete) return route.fulfill({ status: 503 })
      records.delete(id)
      events.push('DELETE')
      return route.fulfill({ status: 204 })
    }
    if (method === 'GET') {
      if (!records.has(id)) return route.fulfill({ status: 404, json: { error: 'not_found' } })
      return route.fulfill({ status: 200, contentType: 'application/octet-stream', body: records.get(id) })
    }
    return route.abort()
  })
  await serveNaList(context)
  return context.newPage()
}

/** Reading waits its turn behind a save under way. Leaving the page sooner can lose it. */
const saved = (page) => page.evaluate(() => new Promise((resolve, reject) => {
  const request = indexedDB.open('keyval-store')
  request.onerror = reject
  request.onsuccess = () => {
    request.result.transaction('keyval').objectStore('keyval').count().onsuccess = () => { request.result.close(); resolve() }
  }
}))

async function state(page) {
  return page.evaluate(async () => {
    const db = await new Promise((resolve, reject) => {
      const r = indexedDB.open('keyval-store')
      r.onsuccess = () => resolve(r.result)
      r.onerror = () => reject(new Error('fixture database unavailable'))
    })
    try {
      return await new Promise((resolve, reject) => {
        const r = db.transaction('keyval').objectStore('keyval').get('recovery-companion-storage')
        r.onsuccess = () => resolve(JSON.parse(r.result).state)
        r.onerror = () => reject(new Error('fixture not saved'))
      })
    } finally {
      db.close()
    }
  })
}

async function checkSnapshot(link, expected) {
  assert.ok(records.has(link.id), 'expected a mocked snapshot')
  const result = await open(base64UrlToBytes(link.key), link.id, new Uint8Array(records.get(link.id)))
  assert.ok(result.ok, 'test reader must be able to open its own snapshot')
  const snap = result.snapshot
  check(snap.memberName === null, 'profile name shared')
  check(Object.keys(snap).sort().join() === 'answers,lastActivityISO,memberName,publishedAtISO,v', 'unexpected snapshot fields')
  check(snap.answers.length === 1 && snap.answers[0].answer === expected, 'incorrect answer')
  const answerFields = new Set(['answer', 'questionId', 'stepNumber', 'updatedAtISO', 'round', 'questionText'])
  check(Object.keys(snap.answers[0]).every((key) => answerFields.has(key)), 'extra answer metadata')
  check(!JSON.stringify(snap).includes(privateNote), 'private note shared')
}

async function onboard(member, m) {
  await member.clock.install()
  await member.goto(base)
  await m('input-name').fill('Synthetic Private')
  await m('input-clean-date').fill('2024-01-02')
  await m('button-continue-step-1').click()
  await m('input-gratitude').fill('Journal only')
  await m('button-continue-step-2').click()
  await m('button-finish-onboarding').click()
  await m('nav-home').waitFor()
}

async function editAnswer(member, m, questionId, value, disconnected = false) {
  await member.goto(base + 'steps')
  await openStep(member)
  const target = member.getByTestId(`answer-${questionId}`)
  while (!(await target.count()) || !(await target.isVisible().catch(() => false))) {
    await member.getByTestId(questionId === 'q1' ? 'button-previous' : 'button-next').click()
    await target.waitFor({ state: 'visible' })
  }
  if (disconnected) {
    offline = true
    await member.context().setOffline(true)
  }
  await target.fill(value)
  await m('write-status').filter({ hasText: 'Saved on this phone' }).waitFor()
  await state(member)
}

async function seedLegacyLink(member, fixture) {
  await member.goto(base)
  await member.evaluate(
    async (link) => {
      const { useRecoveryStore, waitForSave } = await import('/src/store/index.ts')
      useRecoveryStore.getState().setSponsorLink(link)
      await waitForSave()
    },
    fixture,
  )
}

async function legacyFixture() {
  const token = crypto.getRandomValues(new Uint8Array(32))
  const key = crypto.getRandomValues(new Uint8Array(32))
  return {
    id: await deriveLinkId(token),
    key: bytesToBase64Url(key),
    writeToken: bytesToBase64Url(token),
    createdAtISO: '2026-01-01T00:00:00.000Z',
  }
}

async function runLegacySuite() {
  resetTransport()
  const member = await profile('member', 360)
  const sponsor = await profile('sponsor', 390)
  const m = (key) => member.getByTestId(key)
  const s = (key) => sponsor.getByTestId(key)
  const goLink = async () => {
    await member.goto(base + 'sponsor-connection')
    await m('sponsor-connection').waitFor()
  }

  stage = 'legacy fixture profile'
  await onboard(member, m)
  await editAnswer(member, m, 'q1', original)

  stage = 'seed legacy fixture'
  const legacy = await legacyFixture()
  await seedLegacyLink(member, legacy)
  assert.ok(!(await state(member)).sponsorLink?.reviewedOnly, 'legacy fixture must not use reviewedOnly')
  await goLink()
  stage = 'legacy label and automatic upload'
  const copy = await m('sponsor-connection').innerText()
  check(/older link/i.test(copy) && /automatic/i.test(copy), 'legacy label missing')
  check(events.length === 0, 'legacy write before automatic update')
  const firstPut = member.waitForResponse((r) => r.request().method() === 'PUT' && r.status() === 204)
  const uploading = holdNextUpload()
  await member.clock.fastForward(310000)
  await uploading
  // Something else is saved while the answers are on their way. They must not go a second time.
  await member.evaluate(async () => {
    const { useRecoveryStore, waitForSave } = await import('/src/store/index.ts')
    useRecoveryStore.getState().setHomeWords('')
    await waitForSave()
  })
  await member.clock.runFor(1000)
  release.resolve()
  await firstPut
  const link = await until(
    async () => (await state(member)).sponsorLink,
    (value) => Boolean(value?.publishedAtISO),
    'legacy link save',
  )
  await member.waitForTimeout(500)
  assert.equal(events.length, 1, 'the same answers were sent twice')
  assert.equal((await state(member)).sponsorLink.publishCount, 1)
  await checkSnapshot(link, original)
  check(await member.getByRole('img', { name: 'Sponsor link code' }).count() === 0, 'QR exposed automatically')
  console.log('PASS legacy fixture keeps automatic updates, labelled as older link')

  stage = 'legacy isolated sponsor view'
  await sponsor.goto(buildLinkUrl(new URL(base).origin, link.id, link.key))
  await s('button-sponsor-step-1').click()
  await sponsor.getByText(original, { exact: true }).first().waitFor()
  assert.equal(new URL(sponsor.url()).hash.length, 0)
  const note = s('input-sponsor-note-1:step')
  await note.fill(privateNote)
  await sponsor.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await saved(sponsor)
  await sponsor.reload()
  await s('button-sponsor-step-1').click()
  assert.ok((await note.inputValue()) === privateNote)
  assert.ok(!JSON.stringify(await state(member)).includes(privateNote))
  console.log('PASS legacy sponsor note persists locally, fragment removed, no note in member state')

  stage = 'legacy offline edit and automatic reconnect'
  await editAnswer(member, m, 'q1', revised, true)
  await member.clock.fastForward(310000)
  assert.equal(events.length, 1)
  await checkSnapshot(link, original)
  const sent = member.waitForResponse((r) => r.request().method() === 'PUT' && r.status() === 204)
  offline = false
  await member.context().setOffline(false)
  await member.evaluate(() => window.dispatchEvent(new Event('online')))
  await member.clock.fastForward(310000)
  await sent
  const linkRevised = await until(
    async () => (await state(member)).sponsorLink,
    (value) => value?.publishedFingerprint !== link.publishedFingerprint,
    'legacy revised link save',
  )
  await checkSnapshot(linkRevised, revised)
  await s('button-sponsor-refresh').click()
  await sponsor.getByText(revised, { exact: true }).first().waitFor()
  console.log('PASS legacy offline edits stayed local until reconnect; sponsor received revised answer')

  stage = 'legacy stop during automatic upload'
  await editAnswer(member, m, 'q1', last)
  await goLink()
  await m('button-stop-sharing').click()
  const warning = await m('sheet-stop-sharing').innerText()
  check(/copies|copied|offline copy/i.test(warning), 'no retained-copy warning')
  const heldUpload = holdNextUpload()
  await member.clock.fastForward(310000)
  await Promise.race([
    heldUpload,
    member.waitForTimeout(5000).then(() => {
      throw new Error('upload not held')
    }),
  ])
  await m('button-confirm-stop-sharing').click()
  await member.evaluate(async () => {
    await fetch('/favicon.png', { cache: 'no-store' })
  })
  release.resolve()
  stage = 'legacy stop result'
  await m('button-create-sponsor-link').waitFor()
  await until(async () => (await state(member)).sponsorLink, (value) => !value, 'legacy link removal')
  check(events.slice(-2).join() === 'PUT,DELETE' && !records.has(link.id), 'delayed upload restored revoked link')
  console.log('Completion order:', events.join(' '))

  stage = 'legacy sponsor after revocation'
  await s('button-sponsor-refresh').click()
  await s('sponsor-message').waitFor()
  assert.equal(await s('tab-sponsor-work').count(), 0)
  await s('sponsor-notes').waitFor()
  await until(
    async () =>
      sponsor.locator('textarea').evaluateAll((nodes, expected) => nodes.some((el) => el.value === expected), privateNote),
    Boolean,
    'legacy retained note after revocation',
  )
  await sponsor.reload()
  await s('sponsor-message').waitFor()
  assert.equal(await s('tab-sponsor-work').count(), 0)
  console.log('PASS legacy sponsor refresh and reload: no linked work, notes retained')

  stage = 'legacy failed delete and retry'
  const secondLegacy = await legacyFixture()
  await seedLegacyLink(member, secondLegacy)
  await goLink()
  await m('button-stop-sharing').click()
  failDelete = true
  await m('button-confirm-stop-sharing').click()
  await m('text-stop-sharing-error').waitFor()
  assert.ok((await state(member)).sponsorLink?.stopRequested)
  const sends = events.length
  await member.reload()
  await m('button-stop-sharing').waitFor()
  assert.equal(await m('button-toggle-qr').count(), 0)
  await editAnswer(member, m, 'q1', afterStop)
  await member.clock.fastForward(310000)
  await goLink()
  assert.equal(await m('button-send-now').count(), 0)
  assert.equal(events.length, sends)
  await m('button-stop-sharing').click()
  failDelete = false
  await m('button-confirm-stop-sharing').click()
  await m('button-create-sponsor-link').waitFor()
  await until(async () => (await state(member)).sponsorLink, (value) => !value, 'legacy failed delete retry')
  assert.ok(Object.values((await state(member)).stepAnswers).some((a) => a.answer === afterStop))
  check(external.length === 0, 'unexpected external request')
  check(consentHeaders.every((header) => header === null), 'legacy link unexpectedly sent reviewed policy header')
  assert.deepEqual([...new Set(findings)], [])
  console.log('PASS legacy consent fixture, exact fields, hidden QR, failed DELETE retry, member work intact; no external requests')
  await member.context().close()
  await sponsor.context().close()
}

async function runNewSuite() {
  resetTransport()
  const member = await profile('member', 360)
  const sponsor = await profile('sponsor', 390)
  const m = (key) => member.getByTestId(key)
  const s = (key) => sponsor.getByTestId(key)
  const goLink = async () => {
    await member.goto(base + 'sponsor-connection')
    await m('sponsor-connection').waitFor()
  }

  stage = 'new selection profile'
  await onboard(member, m)
  await editAnswer(member, m, 'q1', original)
  await editAnswer(member, m, 'q2', second)
  await goLink()
  stage = 'new pre-share selection'
  check(events.length === 0, 'write before selection and confirmation')
  const copy = await m('sponsor-connection').innerText()
  check(
    /choose/i.test(copy) &&
      /confirm/i.test(copy) &&
      /background/i.test(copy) &&
      /reconnect/i.test(copy) &&
      /unfinished/i.test(copy) &&
      /anyone/i.test(copy),
    'incomplete pre-share disclosure',
  )
  check(!/Edits are shared automatically|will be sent shortly|keep trying/i.test(copy), 'old automatic promise shown for new link')
  check(await m('checkbox-share-1:q1').isChecked() === false, 'answer preselected')
  check(await m('checkbox-share-1:q2').isChecked() === false, 'second answer preselected')
  check(await m('button-create-sponsor-link').isDisabled(), 'create enabled without an answer')
  await m('button-choose-answers').click()
  check(events.length === 0, 'write on opening the choices')
  check(await member.locator('input[type=checkbox]:checked').count() === 0, 'opening the choices selected an answer')
  check(await m('button-create-sponsor-link').isDisabled(), 'opening the choices enabled create')
  let preview = await m('preview-selected').innerText()
  check(!preview.includes(original) && !preview.includes(second), 'preview shows answers before selection')

  stage = 'new select and preview subset'
  await m('checkbox-share-1:q1').check()
  preview = await m('preview-selected').innerText()
  check(preview.includes(original) && !preview.includes(second), 'inline preview not exact subset')
  check(events.length === 0, 'write on selection alone')
  await m('button-create-sponsor-link').click()
  await m('sheet-send-answers').waitFor()
  const confirmText = await m('sheet-send-answers').innerText()
  check(confirmText.includes(original) && !confirmText.includes(second), 'confirmation preview not exact subset')
  check(events.length === 0, 'write before confirmation')
  const createPut = member.waitForResponse((r) => r.request().method() === 'PUT' && r.status() === 204)
  await m('button-confirm-send-answers').click()
  await createPut
  await m('button-toggle-qr').waitFor()
  const link = await until(
    async () => (await state(member)).sponsorLink,
    (value) => Boolean(value?.publishedAtISO),
    'new link save',
  )
  check(link.reviewedOnly === true, 'new link not marked reviewedOnly')
  check(link.sharedAnswerKeys?.join() === '1:q1', 'new link shared keys wrong')
  await checkSnapshot(link, original)
  console.log('PASS new link created only after explicit selection, exact preview, and confirmation')

  stage = 'new sponsor view'
  await sponsor.goto(buildLinkUrl(new URL(base).origin, link.id, link.key))
  await s('button-sponsor-step-1').click()
  await sponsor.getByText(original, { exact: true }).first().waitFor()
  assert.equal(new URL(sponsor.url()).hash.length, 0)
  check(!(await sponsor.locator('body').innerText()).includes(second), 'unselected answer shared')
  const note = s('input-sponsor-note-1:step')
  await note.fill(privateNote)
  await sponsor.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await saved(sponsor)
  await sponsor.reload()
  await s('button-sponsor-step-1').click()
  assert.ok((await note.inputValue()) === privateNote)
  check(!JSON.stringify(await state(member)).includes(privateNote), 'sponsor note in member state')
  console.log('PASS sponsor sees only the confirmed answer and keeps a private local note')
  stage = 'reviewed link does not claim unsent work is shared'
  await member.goto(base + 'steps'); await m('book-open').waitFor()
  check(await member.getByText(/shared with your sponsor/i).count() === 0, 'shelf claims reviewed answers shared')
  await m('book-open').click(); await m('step-card-1').waitFor()
  check(await member.getByText(/shared with your sponsor/i).count() === 0, 'contents claim reviewed answers shared')
  await openStep(member)
  check(await member.getByText(/shared with your sponsor/i).count() === 0, 'step writer claims reviewed answer shared')
  await goLink()

  stage = 'new edited answers stay local'
  await editAnswer(member, m, 'q1', revised)
  await editAnswer(member, m, 'q2', secondEdited)
  const before = events.length
  await goLink()
  await member.clock.fastForward(310000)
  check(events.length === before, 'background upload after new link')
  offline = true
  await member.context().setOffline(true)
  await member.evaluate(() => {
    window.dispatchEvent(new Event('online'))
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await member.clock.fastForward(600000)
  check(events.length === before, 'reconnect upload after new link')
  offline = false
  await member.context().setOffline(false)
  await member.evaluate(() => window.dispatchEvent(new Event('online')))
  await member.clock.fastForward(600000)
  check(events.length === before, 'online retry after new link')
  const status = await m('text-sponsor-status').innerText()
  check(
    /last sent/i.test(status) && /nothing is sent until you choose answers and confirm/i.test(status),
    'new status unclear about manual sends',
  )
  check(await m('button-send-now').count() === 0, 'send now shown for new link')
  check(await m('text-legacy-link').count() === 0, 'new link labelled legacy')
  preview = await m('preview-selected').innerText()
  check(!preview.includes(revised) && !preview.includes(secondEdited), 'preview includes unsent edits')
  console.log('PASS edits do not upload on timer, reconnect, visibility change, or online event')

  stage = 'new explicit edited send'
  await m('checkbox-share-1:q1').check()
  preview = await m('preview-selected').innerText()
  check(preview.includes(revised) && !preview.includes(secondEdited), 'edited inline preview wrong')
  check(events.length === before, 'write before edit confirmation')
  await m('button-send-selected').click()
  await m('sheet-send-answers').waitFor()
  const editedConfirm = await m('sheet-send-answers').innerText()
  check(editedConfirm.includes(revised) && !editedConfirm.includes(secondEdited), 'edited confirm preview wrong')
  const editedPut = member.waitForResponse((r) => r.request().method() === 'PUT' && r.status() === 204)
  await m('button-confirm-send-answers').click()
  await editedPut
  const linkEdited = await until(
    async () => (await state(member)).sponsorLink,
    (value) => value?.publishedFingerprint !== link.publishedFingerprint,
    'edited link save',
  )
  check(linkEdited.reviewedOnly === true, 'edited link lost reviewedOnly')
  await checkSnapshot(linkEdited, revised)
  check(events.length === before + 1, 'edited send count wrong')
  await s('button-sponsor-refresh').click()
  await sponsor.getByText(revised, { exact: true }).first().waitFor()
  check(!(await sponsor.locator('body').innerText()).includes(secondEdited), 'unselected edited answer shared')
  console.log('PASS edited answer sent only after new preview and confirmation; unselected edit stayed private')

  stage = 'new stale edit at send'
  await goLink()
  await m('checkbox-share-1:q1').check()
  await m('button-send-selected').click()
  await m('sheet-send-answers').waitFor()
  assert.ok((await m('sheet-send-answers').innerText()).includes(revised), 'preview before stale edit missing')
  await member.evaluate(async (value) => {
    const { useRecoveryStore, waitForSave } = await import('/src/store/index.ts')
    useRecoveryStore
      .getState()
      .saveStepAnswer({ questionId: 'q1', stepNumber: 1, answer: value, updatedAtISO: new Date().toISOString() })
    await waitForSave()
  }, staleEdit)
  await until(
    async () => (await state(member)).stepAnswers['1:q1']?.answer,
    (value) => value === staleEdit,
    'stale edit save',
  )
  const beforeStale = events.length
  await m('button-confirm-send-answers').click()
  await m('text-send-answers-error').waitFor()
  const staleText = await m('text-send-answers-error').innerText()
  check(/changed|stale/i.test(staleText) && /nothing was sent/i.test(staleText), 'stale error text')
  check(events.length === beforeStale, 'stale preview uploaded')
  await m('button-cancel-send-answers').click()
  await m('sheet-send-answers').waitFor({ state: 'hidden' })
  const refreshedPreview = await m('preview-selected').innerText()
  check(refreshedPreview.includes(staleEdit) && !refreshedPreview.includes(revised), 'preview did not refresh after edit')
  await m('button-send-selected').click()
  await m('sheet-send-answers').waitFor()
  const stalePut = member.waitForResponse((r) => r.request().method() === 'PUT' && r.status() === 204)
  await m('button-confirm-send-answers').click()
  await stalePut
  const linkStale = await until(
    async () => (await state(member)).sponsorLink,
    (value) => value?.publishedFingerprint !== linkEdited.publishedFingerprint,
    'stale re-confirmed link save',
  )
  await checkSnapshot(linkStale, staleEdit)
  console.log('PASS stale preview blocked when answer changed at send; re-confirmed edit uploaded')

  stage = 'new offline confirmation'
  await editAnswer(member, m, 'q1', offlineEdit)
  await goLink()
  await m('checkbox-share-1:q1').check()
  await m('button-send-selected').click()
  await m('sheet-send-answers').waitFor()
  const beforeOffline = events.length
  offline = true
  await member.context().setOffline(true)
  await m('button-confirm-send-answers').click()
  await m('text-send-answers-error').waitFor()
  const offlineError = await m('text-send-answers-error').innerText()
  check(/offline|connection/i.test(offlineError), 'offline confirmation error missing')
  check(events.length === beforeOffline, 'offline confirmation wrote')
  const failedLink = await until(
    async () => (await state(member)).sponsorLink,
    (value) => value?.lastError === 'offline',
    'offline error save',
  )
  offline = false
  await member.context().setOffline(false)
  await member.evaluate(() => window.dispatchEvent(new Event('online')))
  await member.clock.fastForward(600000)
  check(events.length === beforeOffline, 'reconnect auto-retried new link')
  await m('button-cancel-send-answers').click()
  await m('sheet-send-answers').waitFor({ state: 'hidden' })
  const offlineStatus = await m('text-sponsor-status').innerText()
  check(
    /offline|connection/i.test(offlineStatus) && !/keep trying|waiting to send/i.test(offlineStatus),
    'new offline status promises retry',
  )
  await m('button-send-selected').click()
  await m('sheet-send-answers').waitFor()
  const onlinePut = member.waitForResponse((r) => r.request().method() === 'PUT' && r.status() === 204)
  await m('button-confirm-send-answers').click()
  await onlinePut
  const linkOnline = await until(
    async () => (await state(member)).sponsorLink,
    (value) => Boolean(value?.publishedAtISO) && !value?.lastError && value?.publishedFingerprint !== failedLink.publishedFingerprint,
    'offline re-confirmed link save',
  )
  check(events.length === beforeOffline + 1, 'manual retry count wrong')
  await checkSnapshot(linkOnline, offlineEdit)
  console.log('PASS offline new-link failure stayed local without retry; re-confirmation uploaded')

  stage = 'new stop sharing'
  await m('button-stop-sharing').click()
  const stopWarning = await m('sheet-stop-sharing').innerText()
  check(/copies|copied|offline copy/i.test(stopWarning), 'no retained-copy warning')
  const removed = member.waitForResponse((r) => r.request().method() === 'DELETE' && r.status() === 204)
  await m('button-confirm-stop-sharing').click()
  await removed
  await m('button-create-sponsor-link').waitFor()
  await until(async () => (await state(member)).sponsorLink, (value) => !value, 'new link removal')
  check(!records.has(link.id), 'online copy remains after stop')
  check(Object.values((await state(member)).stepAnswers).some((a) => a.answer === offlineEdit), 'answers not retained')
  check(external.length === 0, 'unexpected external request')
  check(consentHeaders.length > 0 && consentHeaders.every((header) => header === 'reviewed-v1'), 'reviewed upload missing policy header')
  assert.deepEqual([...new Set(findings)], [])
  console.log('PASS new link stop removes online copy, keeps local work, no external requests')
  await member.context().close()
  await sponsor.context().close()
}

try {
  await runLegacySuite()
  await runNewSuite()
  console.log('PASS legacy fixture and new explicit-send privacy checks')
} catch (error) {
  // Do not emit browser traces, link fragments, member content or credentials.
  console.error(
    'FAIL',
    stage,
    error.name,
    error.stack?.match(/check-sponsor-privacy[.]mjs:(\d+)/)?.[1] ?? '',
    'findings:',
    [...new Set(findings)],
    'events:',
    events.join(' '),
  )
  process.exitCode = 1
} finally {
  release.resolve()
  await browser.close()
  await server.close()
}