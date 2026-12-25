// Local-only, synthetic: pnpm build, then PLAYWRIGHT_CORE=/path/to/playwright-core node scripts/check-sponsor-separation.mjs
// One sponsor browser, several member links. Nothing is written to any server: the transport is a map in this file.
import { serveNaList } from './na-list.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { seal } from '../src/lib/sponsor-link/crypto.ts'
import { buildLinkUrl, bytesToBase64Url } from '../src/lib/sponsor-link/format.ts'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const base = server.resolvedUrls.local[0]
const origin = new URL(base).origin
assert.equal(new URL(base).hostname, '127.0.0.1')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })

const records = new Map()
const unexpected = []
let offline = false
let hold
let stage = 'startup'
const AT = '2024-01-02T00:00:00.000Z'
const passphrase = 'synthetic-passphrase'

const snapshot = (name) => ({
  v: 1,
  publishedAtISO: AT,
  lastActivityISO: AT,
  memberName: `Member-${name}`,
  answers: [{ questionId: 'q1', stepNumber: 1, answer: `Answer-${name}`, updatedAtISO: AT }],
})

async function member(name) {
  const id = name.repeat(22)
  const key = crypto.getRandomValues(new Uint8Array(32))
  records.set(id, Buffer.from(await seal(key, id, snapshot(name))))
  return { id, url: buildLinkUrl(origin, id, bytesToBase64Url(key)) }
}

function holdNext(id) {
  const held = Promise.withResolvers()
  const release = Promise.withResolvers()
  const done = Promise.withResolvers()
  hold = { id, held, release, done }
  return hold
}

try {
  const a = await member('A')
  const b = await member('B')
  const c = await member('C')
  records.delete(c.id) // C is a revoked link.

  const context = await browser.newContext({ viewport: { width: 390, height: 820 }, serviceWorkers: 'block' })
  context.setDefaultTimeout(6500)
  await context.route('**/*', async (route) => {
    const request = route.request()
    const target = new URL(request.url())
    if (target.origin !== origin) {
      unexpected.push('external')
      return route.abort()
    }
    if (!target.pathname.startsWith('/api/')) return route.continue()
    if (target.pathname !== '/api/sponsor-link' || request.method() !== 'GET') {
      unexpected.push('write or unknown API call')
      return route.abort()
    }
    const id = target.searchParams.get('id')
    let held
    if (hold?.id === id) {
      held = hold
      hold = undefined
      held.held.resolve()
      await held.release.promise
    }
    if (offline) await route.abort('internetdisconnected')
    else if (!records.has(id)) await route.fulfill({ status: 404, json: { error: 'not_found' } })
    else await route.fulfill({ status: 200, contentType: 'application/octet-stream', body: records.get(id) })
    held?.done.resolve()
  })
  await serveNaList(context)

  const page = await context.newPage()
  const id = (name) => page.getByTestId(name)
  const note = id('input-sponsor-note-1:step')
  const shown = () =>
    page.evaluate(() =>
      [document.body.textContent, ...[...document.querySelectorAll('input, textarea')].map((el) => el.value)].join('\n'),
    )
  const absent = async (...names) => {
    const text = await shown()
    for (const name of names) {
      for (const marker of [`Member-${name}`, `Answer-${name}`, `Note-${name}`]) {
        assert.ok(!text.includes(marker), `${stage}: ${marker} shown`)
      }
    }
  }
  const openLink = async (link, name) => {
    await page.goto(link.url)
    await id('text-sponsor-title').filter({ hasText: `Member-${name}` }).waitFor()
    await id('button-sponsor-step-1').click()
    await page.getByText(`Answer-${name}`, { exact: true }).first().waitFor()
  }

  stage = 'seed unscoped legacy data'
  await page.goto(`${base}privacy.html`)
  await page.evaluate(
    async ({ notes, copy }) => {
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open('keyval-store')
        request.onupgradeneeded = () => request.result.createObjectStore('keyval')
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(new Error('fixture database unavailable'))
      })
      await new Promise((resolve, reject) => {
        const tx = db.transaction('keyval', 'readwrite')
        tx.objectStore('keyval').put(notes, 'sponsor-view:notes')
        tx.objectStore('keyval').put(copy, 'sponsor-view:snapshot')
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(new Error('fixture not saved'))
      })
      db.close()
    },
    { notes: { '1:step': { text: 'Note-L', updatedAtISO: AT } }, copy: snapshot('L') },
  )

  stage = 'first link'
  await openLink(a, 'A')
  await absent('L')
  assert.equal(await note.inputValue(), '')
  await note.fill('Note-A')

  stage = 'hash change to second link'
  await openLink(b, 'B') // No pagehide first: switching itself must save A's note under A.
  await absent('A', 'L')
  assert.equal(await note.inputValue(), '')
  await note.fill('Note-B')
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))

  stage = 'delayed response'
  let delayed = holdNext(a.id)
  await page.goto(a.url)
  await delayed.held.promise
  await openLink(b, 'B')
  delayed.release.resolve()
  await delayed.done.promise
  await page.waitForTimeout(300)
  await absent('A')
  assert.equal(await note.inputValue(), 'Note-B')

  stage = 'reload'
  await page.reload()
  await id('button-sponsor-step-1').click()
  await page.getByText('Answer-B', { exact: true }).first().waitFor()
  await absent('A', 'L')

  stage = 'malformed link, with a response still in flight'
  delayed = holdNext(a.id)
  await page.goto(a.url)
  await delayed.held.promise
  await page.goto(`${base}sponsor#1.broken`)
  await page.getByText('That link is incomplete').waitFor()
  delayed.release.resolve()
  await delayed.done.promise
  await page.waitForTimeout(300)
  await page.reload()
  await page.getByText('That link is incomplete').waitFor()
  await absent('A', 'B', 'L')

  stage = 'offline on a link with no copy'
  await openLink(b, 'B')
  offline = true
  await page.goto(c.url)
  await id('button-sponsor-retry').waitFor()
  await absent('A', 'B', 'L')

  stage = '404'
  offline = false
  await id('button-sponsor-retry').click()
  await page.getByText('This link has stopped working').waitFor()
  await absent('A', 'B', 'L')
  assert.equal(await note.inputValue(), '')

  stage = 'return to first link'
  await openLink(a, 'A')
  await absent('B', 'L')
  assert.equal(await note.inputValue(), 'Note-A')

  stage = 'revoked keeps notes'
  records.delete(a.id)
  await id('button-sponsor-refresh').click()
  await page.getByText('This link has stopped working').waitFor()
  assert.equal(await note.inputValue(), 'Note-A')
  await page.reload()
  await page.getByText('No step work linked yet').waitFor()
  assert.equal(await note.inputValue(), 'Note-A')

  stage = 'encrypted backup'
  await openLink(b, 'B')
  await id('tab-sponsor-notes').click()
  await id('button-sponsor-older-backup').waitFor()
  await absent('A', 'L')
  assert.ok(await id('button-sponsor-backup').isDisabled(), 'backup without a passphrase')
  await id('input-sponsor-passphrase').fill(passphrase)
  const downloading = page.waitForEvent('download')
  await id('button-sponsor-backup').click()
  const download = await downloading
  assert.match(download.suggestedFilename(), /\.enc$/)
  const path = await download.path()
  const file = await readFile(path, 'utf8')
  assert.ok(!file.includes('Note-B') && !file.includes('sponsor-notes'), 'backup is not encrypted')
  await id('text-sponsor-notes-status').filter({ hasText: 'Backup file saved' }).waitFor()

  stage = 'encrypted restore'
  const picker = id('input-sponsor-restore-file')
  await note.fill('')
  await id('input-sponsor-passphrase').fill('not-the-passphrase')
  await picker.setInputFiles(path)
  await id('text-sponsor-notes-status').filter({ hasText: "Couldn't open" }).waitFor()
  assert.equal(await note.inputValue(), '')
  await id('input-sponsor-passphrase').fill(passphrase)
  await picker.setInputFiles(path)
  await id('text-sponsor-notes-status').filter({ hasText: 'Notes restored.' }).waitFor()
  assert.equal(await note.inputValue(), 'Note-B')

  stage = 'older unprotected restore needs a second tap'
  await note.fill('')
  const plain = { v: 1, kind: 'sponsor-notes', exportedAtISO: AT, notes: { '1:step': { text: 'Note-P', updatedAtISO: AT } } }
  await picker.setInputFiles({ name: 'old.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(plain)) })
  await id('button-sponsor-restore-plain').waitFor()
  assert.equal(await note.inputValue(), '')
  await id('button-sponsor-restore-plain').click()
  await id('text-sponsor-notes-status').filter({ hasText: 'Notes restored.' }).waitFor()
  assert.equal(await note.inputValue(), 'Note-P')

  stage = 'backup date stays with its link'
  records.set(a.id, records.get(b.id)) // Unreadable under A's key: A has no copy left, so only its notes show.
  await page.goto(a.url)
  await page.getByText("Couldn't unlock the step work").waitFor()
  await page.getByText('Last backup: never').waitFor()
  await absent('B', 'L', 'P')
  assert.equal(await note.inputValue(), 'Note-A')

  assert.deepEqual(unexpected, [])
  console.log('PASS links stay apart; notes backup is encrypted; no writes or external requests')
} catch (error) {
  // No page text, link fragments or traces in the output.
  console.error('FAIL', stage, error.name, error.stack?.match(/check-sponsor-separation[.]mjs:(\d+)/)?.[1] ?? '')
  process.exitCode = 1
} finally {
  hold?.release.resolve()
  await browser.close()
  await server.close()
}