// Local only: node --experimental-strip-types --experimental-test-module-mocks scripts/voice-link-self-check.ts
import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { bytesToBase64Url, deriveLinkId } from '../src/lib/sponsor-link/format.ts'
import {
  MAX_AUDIO_BYTES,
  MAX_NOTE_BYTES,
  MAX_WAITING,
  NOTE_TTL_MS,
  boxPath,
  buildLeaveUrl,
  deriveWriteToken,
  hashToken,
  notePath,
  openNote,
  parseLeaveFragment,
  sealNote,
} from '../src/lib/voice-link/format.ts'

// A Blob store in memory, with create-only and ETag preconditions checked at commit, not at request start.
const store = new Map<string, { body: Uint8Array; etag: string; uploadedAt: Date }>()
let version = 0
let outage = false
let hold: { match: (path: string) => boolean; run: () => Promise<void> } | undefined
mock.module('@vercel/blob', {
  exports: {
    async get(path: string, options: { access: string; useCache: boolean }) {
      if (outage) throw new Error('unavailable')
      assert.equal(options.access, 'private')
      assert.equal(options.useCache, false)
      const entry = store.get(path)
      if (!entry) return null
      return { statusCode: 200, blob: { size: entry.body.length, etag: entry.etag }, stream: new Response(new Uint8Array(entry.body)).body }
    },
    async put(path: string, body: string | Uint8Array, options: { access: string; addRandomSuffix: boolean; ifMatch?: string; allowOverwrite?: boolean }) {
      if (outage) throw new Error('unavailable')
      assert.equal(options.access, 'private')
      assert.equal(options.addRandomSuffix, false)
      if (hold?.match(path)) {
        const { run } = hold
        hold = undefined
        await run()
      }
      const current = store.get(path)
      if (options.ifMatch ? current?.etag !== options.ifMatch : current && !options.allowOverwrite) throw new Error('Precondition failed')
      const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : new Uint8Array(body)
      store.set(path, { body: bytes, etag: `version-${++version}`, uploadedAt: new Date(Date.now()) })
    },
    async del(paths: string | string[]) {
      if (outage) throw new Error('unavailable')
      for (const path of [paths].flat()) store.delete(path)
    },
    async list({ prefix, limit, cursor }: { prefix: string; limit: number; cursor?: string }) {
      if (outage) throw new Error('unavailable')
      const all = [...store].filter(([path]) => path.startsWith(prefix) && path > (cursor ?? '')).sort(([a], [b]) => (a < b ? -1 : 1))
      const blobs = all.slice(0, limit)
      return { blobs: blobs.map(([pathname, { uploadedAt }]) => ({ pathname, uploadedAt })), hasMore: all.length > limit, cursor: blobs.at(-1)?.[0] }
    },
  },
})
const { GET, POST, PUT, DELETE, OPTIONS } = await import('../api/voice-link.ts')

// Sealing: a round trip, and nothing that was tampered with or addressed elsewhere.
const random = () => crypto.getRandomValues(new Uint8Array(32))
const key = random()
const token = random()
const readToken = bytesToBase64Url(token)
const id = await deriveLinkId(token)
const writeToken = await deriveWriteToken(key)
assert.notEqual(writeToken, readToken)
assert.equal(writeToken, await deriveWriteToken(key))

const note = { audio: new Uint8Array(40_000).fill(5), type: 'audio/webm;codecs=opus', duration: 12.5 }
const sealed = await sealNote(key, id, note)
assert.equal((sealed.length - 29) % 16_384, 0, 'padded, so the length says little')
assert.ok(!Buffer.from(sealed).includes('audio/webm'), 'nothing readable outside')
const opened = await openNote(key, id, sealed)
assert.deepEqual(opened, note)
assert.equal(await openNote(random(), id, sealed), null, 'wrong key')
assert.equal(await openNote(key, await deriveLinkId(random()), sealed), null, 'wrong id')
const tampered = new Uint8Array(sealed)
tampered[tampered.length - 1] ^= 1
assert.equal(await openNote(key, id, tampered), null)
assert.equal(await openNote(key, id, await sealNote(key, id, { ...note, type: 'text/html' })), null, 'audio only')
assert.equal(await openNote(key, id, await sealNote(key, id, { ...note, duration: 10_000 })), null)
assert.equal(await openNote(key, id, await sealNote(key, id, { ...note, audio: new Uint8Array(0) })), null)
assert.ok((await sealNote(key, id, { ...note, audio: new Uint8Array(MAX_AUDIO_BYTES) })).length <= MAX_NOTE_BYTES)

// A look travels inside the seal, and never costs the voice its place.
const look = Object.fromEntries(Array.from({ length: 32 }, (_, i) => [`part${'abcdefghijklmnopqrstuvwxyzabcdef'[i]}`, 'longestname']))
const dressed = await sealNote(key, id, { ...note, look })
assert.ok(!Buffer.from(dressed).includes('longestname'), 'the look is not readable outside')
assert.equal(dressed.length, sealed.length, 'and does not show in the length')
assert.deepEqual(await openNote(key, id, dressed), { ...note, look })
assert.ok((await sealNote(key, id, { ...note, look, audio: new Uint8Array(MAX_AUDIO_BYTES) })).length <= MAX_NOTE_BYTES, 'the longest voice still fits with one')
for (const junk of [{ hair: '<svg onload=alert(1)>' }, { hair: 5 }, { hair: 'x'.repeat(200) }, 'crop', ['crop'], Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`p${i}`, 'a']))]) {
  assert.deepEqual(await openNote(key, id, await sealNote(key, id, { ...note, look: junk as Record<string, string> })), note, 'a junk look is dropped and the voice arrives')
}
assert.deepEqual(await openNote(key, id, await sealNote(key, id, { ...note, look: { hair: 'x'.repeat(2000) } })), note, 'one too long is left behind')

const keyText = bytesToBase64Url(key)
assert.deepEqual(parseLeaveFragment(new URL(buildLeaveUrl('https://x.invalid', id, keyText)).hash), { id, key: keyText })
assert.equal(parseLeaveFragment(`#1.${id}.${keyText}.extra`), null)
assert.equal(parseLeaveFragment('#1.../..'), null)
assert.throws(() => notePath(id, '../box.json'))
assert.throws(() => notePath('../../ops', 'a'.repeat(22)))

// The server.
let caller = 0
interface Ask { token?: string; note?: string; body?: string | Uint8Array<ArrayBuffer>; mailbox?: string }
const request = (method: string, { token: auth, note: name, body, mailbox = id }: Ask = {}) =>
  new Request(`https://fixture.invalid/api/voice-link?id=${mailbox}${name === undefined ? '' : `&note=${encodeURIComponent(name)}`}`, {
    method,
    // A new address each time: the rate limit is checked on its own below.
    headers: { 'x-forwarded-for': `10.0.${caller >> 8}.${caller++ & 255}`, ...(auth ? { Authorization: `Bearer ${auth}` } : {}) },
    body,
  })
const open = (ask: Ask = {}) => POST(request('POST', { token: readToken, body: writeHash, ...ask }))
const leave = (ask: Ask = {}) => PUT(request('PUT', { token: writeToken, body: sealed, ...ask }))
const list = () => GET(request('GET', { token: readToken }))
const waiting = async () => ((await (await list()).json()) as { notes: string[] }).notes
const close = () => DELETE(request('DELETE', { token: readToken }))
const notes = () => [...store.keys()].filter((path) => path.startsWith('voice-link/') && path.endsWith('.bin'))
const writeHash = await hashToken(writeToken)

assert.equal((await leave()).status, 404, 'no mailbox yet')
assert.equal((await open({ token: writeToken })).status, 401, 'only the read token opens')
assert.equal((await open({ body: 'short' })).status, 400)
assert.equal((await open()).status, 204)
assert.equal((await open()).status, 204, 'opening again is harmless')
assert.equal((await open({ body: await hashToken('another') })).status, 403, 'the write token cannot be swapped')
assert.ok(!new TextDecoder().decode(store.get(boxPath(id))?.body).includes(writeToken), 'only the hash is kept')

assert.equal((await leave({ token: readToken })).status, 401)
assert.equal((await leave({ token: bytesToBase64Url(random()) })).status, 401)
assert.equal((await leave({ token: undefined })).status, 401)
assert.equal((await leave({ body: new Uint8Array(10) })).status, 400)
assert.equal((await leave({ body: new Uint8Array(MAX_NOTE_BYTES + 1) })).status, 413)
assert.equal(notes().length, 0)

assert.equal((await leave()).status, 204)
const [first] = await waiting()
assert.ok(first)
assert.equal((await GET(request('GET', { token: writeToken }))).status, 401, 'leaving a note does not let you hear one')
assert.equal((await GET(request('GET', { token: bytesToBase64Url(random()), note: first }))).status, 401)
const got = await GET(request('GET', { token: readToken, note: first }))
assert.equal(got.headers.get('cache-control'), 'no-store')
assert.deepEqual(new Uint8Array(await got.arrayBuffer()), sealed)
for (const escape of ['../box.json', '..%2Fbox', 'box.json', 'a'.repeat(23), '']) {
  assert.equal((await GET(request('GET', { token: readToken, note: escape }))).status, 400, `name ${escape}`)
  assert.equal((await DELETE(request('DELETE', { token: readToken, note: escape }))).status, 400)
}
assert.equal((await GET(request('GET', { token: readToken, mailbox: '../../ops' }))).status, 400)

for (let i = 1; i < MAX_WAITING; i++) assert.equal((await leave()).status, 204)
assert.equal((await leave()).status, 409, 'five waiting at most')
assert.equal(notes().length, MAX_WAITING)
assert.equal((await DELETE(request('DELETE', { token: readToken, note: first }))).status, 204)
assert.equal((await DELETE(request('DELETE', { token: readToken, note: first }))).status, 204, 'removing twice is fine')
assert.equal((await waiting()).length, MAX_WAITING - 1)
assert.equal((await leave()).status, 204)

// Nobody collected them: gone after thirty days, from this mailbox and from others.
const realNow = Date.now
const stray = `voice-link/${await deriveLinkId(random())}/${'s'.repeat(22)}.bin`
store.set(stray, { body: sealed, etag: 'stray', uploadedAt: new Date(realNow()) })
// More than a page of other mailboxes sorts ahead of it, and nobody ever polls it.
for (let i = 0; i < 1_100; i++) store.set(`voice-link/--${i}/box.json`, { body: new Uint8Array(), etag: 'filler', uploadedAt: new Date(realNow()) })
Date.now = () => realNow() + NOTE_TTL_MS + 1_000
assert.deepEqual(await waiting(), [])
assert.equal(notes().filter((path) => path !== stray).length, 0)
const other = random()
assert.equal((await open({ token: bytesToBase64Url(other), mailbox: await deriveLinkId(other) })).status, 204)
assert.equal(store.has(stray), false, 'a mailbox nobody polls is swept too')
Date.now = realNow

// Stop beats a note that is half way in, wherever it has got to.
for (const match of [(path: string) => path.endsWith('.bin'), (path: string) => path.endsWith('box.json')]) {
  store.clear()
  assert.equal((await open()).status, 204)
  const reached = Promise.withResolvers<void>()
  const release = Promise.withResolvers<void>()
  hold = { match, run: async () => { reached.resolve(); await release.promise } }
  const inFlight = leave()
  await reached.promise
  assert.equal((await close()).status, 204)
  release.resolve()
  assert.equal((await inFlight).status, 403)
  assert.deepEqual(notes(), [], 'nothing left behind')
  assert.equal((await leave()).status, 403)
  assert.equal((await list()).status, 404)
  assert.equal((await open()).status, 403, 'a stopped mailbox stays stopped')
}
assert.equal((await DELETE(request('DELETE', { mailbox: id }))).status, 401)
store.clear()
assert.equal((await close()).status, 204)
assert.equal(store.size, 0, 'closing what was never opened writes nothing')

// One daily ceiling for opens and notes; failing to count stores nothing.
process.env.VOICE_LINK_DAILY_LIMIT = '2'
assert.equal((await open()).status, 204)
assert.equal((await leave()).status, 204)
assert.equal((await leave()).status, 429)
assert.equal(notes().length, 1)
assert.ok([...store.keys()].some((path) => path.startsWith('ops/voice-budget/')))
assert.ok(![...store.keys()].some((path) => path.startsWith('ops/ai-budget/')), 'its own budget')
process.env.VOICE_LINK_DAILY_LIMIT = '0'
store.clear()
assert.equal((await open()).status, 429, '0 disables')
assert.equal(store.size, 0)
delete process.env.VOICE_LINK_DAILY_LIMIT
store.set(`ops/voice-budget/${new Date().toISOString().slice(0, 10)}.json`, { body: new TextEncoder().encode('nonsense'), etag: 'bad', uploadedAt: new Date() })
assert.equal((await open()).status, 503, 'fail closed')
assert.equal(store.has(boxPath(id)), false)
store.clear()
outage = true
assert.equal((await open()).status, 503)
assert.equal((await close()).status, 503)
outage = false

assert.equal(OPTIONS(new Request('https://fixture.invalid', { headers: { origin: 'https://evil.invalid' } })).headers.get('access-control-allow-origin'), null)
let limited = 0
for (let i = 0; i < 40; i++) {
  const res = await GET(new Request(`https://fixture.invalid/api/voice-link?id=${id}`, { headers: { 'x-forwarded-for': '10.9.9.9' } }))
  if (res.status === 429) limited++
}
assert.equal(limited, 10, 'thirty a minute')

console.log('voice-link self-check ok')
