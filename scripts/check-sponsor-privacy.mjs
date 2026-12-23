// Local-only simulation: pnpm build, then PLAYWRIGHT_CORE=/path/to/playwright-core node scripts/check-sponsor-privacy.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { open } from '../src/lib/sponsor-link/crypto.ts'
import { base64UrlToBytes, buildLinkUrl } from '../src/lib/sponsor-link/format.ts'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = server.resolvedUrls.local[0]
assert.equal(new URL(base).hostname, '127.0.0.1')
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-background-networking'] })
const records = new Map()
const events = []
const findings = []
const external = []
const release = Promise.withResolvers()
const held = Promise.withResolvers()
let holdNext = false
let failDelete = false
let offline = false
let stage = 'startup'
const original = 'Fixture A'
const revised = 'Fixture B'
const privateNote = 'Fixture C'
const last = 'Fixture D'
const check = (value, label) => { if (!value) findings.push(label) }

async function profile(role, width) {
  const context = await browser.newContext({
    viewport: { width, height: 820 }, timezoneId: 'Australia/Melbourne', reducedMotion: 'reduce', serviceWorkers: 'block',
  })
  context.setDefaultTimeout(6500)
  await context.route('**/*', async (route) => {
    const request = route.request()
    const target = new URL(request.url())
    if (target.origin !== new URL(base).origin) {
      external.push(true)
      return route.abort()
    }
    if (!target.pathname.startsWith('/api/')) return route.continue()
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
      check(!bytes.includes(original) && !bytes.includes(revised), 'unencrypted answer')
      records.set(id, bytes)
      events.push('PUT')
      return route.fulfill({status:204})
    }
    if (method === 'DELETE') {
      if (failDelete) return route.fulfill({status:503})
      records.delete(id)
      events.push('DELETE')
      return route.fulfill({status:204})
    }
    if (method === 'GET') {
      if (!records.has(id)) return route.fulfill({status:404,json:{error:'not_found'}})
      return route.fulfill({status:200,contentType:'application/octet-stream',body:records.get(id)})
    }
    return route.abort()
  })
  return context.newPage()
}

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
    } finally { db.close() }
  })
}

async function checkSnapshot(link, expected) {
  const result = await open(base64UrlToBytes(link.key), link.id, new Uint8Array(records.get(link.id)))
  assert.ok(result.ok, 'test reader must be able to open its own snapshot')
  const snap = result.snapshot
  check(snap.memberName === null, 'profile name shared')
  check(Object.keys(snap).sort().join() === 'answers,lastActivityISO,memberName,publishedAtISO,v', 'unexpected snapshot fields')
  check(snap.answers.length === 1 && snap.answers[0].answer === expected, 'incorrect answer')
  check(Object.keys(snap.answers[0]).sort().join() === 'answer,questionId,stepNumber,updatedAtISO', 'extra answer metadata')
  check(!JSON.stringify(snap).includes(privateNote), 'private note shared')
}

try {
  const member = await profile('member', 360)
  const sponsor = await profile('sponsor', 390)
  const m = key => member.getByTestId(key)
  const s = key => sponsor.getByTestId(key)
  const goLink = async () => {
    await member.goto(base+'sponsor-connection')
    await m('sponsor-connection').waitFor()
  }
  const edit = async (value, disconnected = false) => {
    await member.goto(base+'steps')
    await m('step-card-1').click()
    const box = member.locator('textarea[data-testid^=answer-]').first()
    await box.waitFor()
    if (disconnected) {
      offline = true
      await member.context().setOffline(true)
    }
    await box.fill(value)
    await m('write-status').filter({hasText:'Saved on this phone'}).waitFor()
    await state(member)
  }
  stage = 'synthetic profile'
  await member.clock.install()
  await member.goto(base)
  await m('input-name').fill('Synthetic Private')
  await m('input-clean-date').fill('2024-01-02')
  await m('button-continue-step-1').click()
  await m('input-gratitude').fill('Journal only')
  await m('button-continue-step-2').click()
  await m('button-finish-onboarding').click()
  await m('nav-home').waitFor()
  await edit(original)
  await goLink()
  stage = 'consent'
  check(events.length === 0, 'write before consent')
  const copy = await m('sponsor-connection').innerText()
  check(/automatically/i.test(copy) && /unfinished/i.test(copy) && /anyone/i.test(copy), 'incomplete pre-share disclosure')
  await m('button-create-sponsor-link').click()
  await m('button-toggle-qr').waitFor()
  check(await member.getByRole('img',{name:'Sponsor link code'}).count() === 0, 'QR exposed automatically')
  const link = (await state(member)).sponsorLink
  await checkSnapshot(link, original)
  console.log('Initial consent and encrypted snapshot inspected:', [...new Set(findings)])
  stage = 'isolated sponsor view'
  await sponsor.goto(buildLinkUrl(new URL(base).origin, link.id, link.key))
  await s('button-sponsor-step-1').click()
  await sponsor.getByText(original,{exact:true}).first().waitFor()
  assert.equal(new URL(sponsor.url()).hash.length,0)
  const note = s('input-sponsor-note-1:step')
  await note.fill(privateNote)
  await sponsor.evaluate(() => window.dispatchEvent(new Event('pagehide')))
  await sponsor.reload()
  await s('button-sponsor-step-1').click()
  assert.ok((await note.inputValue()) === privateNote)
  assert.ok(!JSON.stringify(await state(member)).includes(privateNote))
  console.log('PASS isolated sponsor note persists locally, fragment removed, no note in member state')
  stage = 'offline edit and automatic reconnect'
  await edit(revised, true)
  await member.clock.fastForward(310000)
  assert.equal(events.length,1)
  await checkSnapshot(link,original)
  const sent = member.waitForResponse(r=>r.request().method()==='PUT' && r.status()===204)
  offline = false
  await member.context().setOffline(false)
  await member.evaluate(() => window.dispatchEvent(new Event('online')))
  await member.clock.fastForward(310000)
  await sent
  await checkSnapshot(link,revised)
  await s('button-sponsor-refresh').click()
  await sponsor.getByText(revised,{exact:true}).first().waitFor()
  console.log('PASS offline edits stayed local until reconnect; sponsor received revised answer')
  stage = 'stop during automatic upload'
  await edit(last)
  await goLink()
  await m('button-stop-sharing').click()
  const warning = await m('sheet-stop-sharing').innerText()
  check(/copies|copied|offline copy/i.test(warning), 'no retained-copy warning')
  holdNext = true
  await member.clock.fastForward(310000)
  await Promise.race([held.promise, member.waitForTimeout(5000).then(() => { throw new Error('upload not held') })])
  await m('button-confirm-stop-sharing').click()
  await member.evaluate(async () => { await fetch('/favicon.png',{cache:'no-store'}) })
  release.resolve()
  await m('button-create-sponsor-link').waitFor()
  await state(member)
  check(events.slice(-2).join() === 'PUT,DELETE' && !records.has(link.id), 'delayed upload restored revoked link')
  console.log('Completion order:', events.join(' '))
  if (!records.has(link.id)) {
    stage = 'sponsor after revocation'
    await s('button-sponsor-refresh').click()
    await s('sponsor-message').waitFor()
    assert.equal(await s('tab-sponsor-work').count(),0)
    await s('sponsor-notes').waitFor()
    assert.ok(await sponsor.locator('textarea').evaluateAll(nodes=>nodes.some(el=>el.value==='Fixture C')))
    await sponsor.reload()
    await s('sponsor-message').waitFor()
    assert.equal(await s('tab-sponsor-work').count(),0)
    console.log('PASS sponsor refresh and reload: no linked work, notes retained')
  }
  stage = 'failed delete and retry'
  await m('button-create-sponsor-link').click()
  await m('button-stop-sharing').click()
  failDelete = true
  await m('button-confirm-stop-sharing').click()
  await m('text-stop-sharing-error').waitFor()
  assert.ok((await state(member)).sponsorLink?.stopRequested)
  const sends = events.length
  await member.reload()
  await m('button-stop-sharing').waitFor()
  assert.equal(await m('button-toggle-qr').count(), 0)
  await edit('Fixture after a failed stop')
  await member.clock.fastForward(310000)
  await goLink()
  assert.equal(await m('button-send-now').count(), 0)
  assert.equal(events.length, sends)
  await m('button-stop-sharing').click()
  failDelete = false
  await m('button-confirm-stop-sharing').click()
  await m('button-create-sponsor-link').waitFor()
  assert.ok(!(await state(member)).sponsorLink)
  assert.ok(Object.values((await state(member)).stepAnswers).some(a=>a.answer==='Fixture after a failed stop'))
  check(external.length===0, 'unexpected external request')
  assert.deepEqual([...new Set(findings)],[])
  console.log('PASS consent, exact fields, hidden QR, failed DELETE retry, member work intact; no external requests')
} catch (error) {
  // Do not emit browser traces, link fragments, member content or credentials.
  console.error('FAIL',stage,error.name,error.stack?.match(/check-sponsor-privacy[.]mjs:(\d+)/)?.[1] ?? '', 'findings:',[...new Set(findings)],'events:',events.join(' '))
  process.exitCode = 1
} finally {
  release.resolve()
  await browser.close()
  await server.close()
}
