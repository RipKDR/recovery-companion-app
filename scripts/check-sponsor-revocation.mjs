// Local only: node --experimental-test-module-mocks scripts/check-sponsor-revocation.mjs
import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { BLOB_FORMAT_VERSION, MIN_BLOB_BYTES, bytesToBase64Url, deriveLinkId } from '../src/lib/sponsor-link/format.ts'

// Simulate Blob's create-only and ETag preconditions at commit, not at request start.
const store = new Map()
let version = 0
let outage = false
let holdNext
mock.module('@vercel/blob', {
  exports: {
    async get(path, options) {
      if (outage) throw new Error('unavailable')
      assert.equal(options.access, 'private')
      assert.equal(options.useCache, false)
      const entry = store.get(path)
      if (!entry) return null
      const { body, etag } = entry
      return { statusCode: 200, blob: { size: body.length, etag }, stream: new Response(body).body }
    },
    async put(path, body, options) {
      if (outage) throw new Error('unavailable')
      assert.equal(options.access, 'private')
      assert.equal(options.addRandomSuffix, false)
      if (holdNext) {
        const hold = holdNext
        holdNext = undefined
        await hold()
      }
      const current = store.get(path)
      if (options.ifMatch ? current?.etag !== options.ifMatch : current && !options.allowOverwrite) {
        throw new Error('precondition failed')
      }
      store.set(path, { body, etag: `version-${++version}` })
    },
  },
})
const { GET, PUT, DELETE, OPTIONS } = await import('../api/sponsor-link.ts')
const token = new Uint8Array(32).fill(7)
const id = await deriveLinkId(token)
process.env.SPONSOR_LINK_IDS = id
const url = `https://fixture.invalid/api/sponsor-link?id=${id}`
const headers = { Authorization: `Bearer ${bytesToBase64Url(token)}` }
const reviewedHeaders = { ...headers, 'X-Sponsor-Consent': 'reviewed-v1' }
const makeBody = () => {
  const b = new Uint8Array(MIN_BLOB_BYTES).fill(2)
  b[0] = BLOB_FORMAT_VERSION
  return b
}
const body = makeBody()
const send = () => PUT(new Request(url, { method: 'PUT', headers, body }))
const reviewedSend = (content = makeBody()) => PUT(new Request(url, { method: 'PUT', headers: reviewedHeaders, body: content }))
const stop = () => DELETE(new Request(url, { method: 'DELETE', headers }))
const read = () => GET(new Request(url))

assert.equal((await send()).status, 204)
body[1]++
assert.equal((await send()).status, 204)
assert.deepEqual(new Uint8Array(await (await read()).arrayBuffer()), body)
assert.equal((await DELETE(new Request(url, { method: 'DELETE' }))).status, 401)
outage = true
assert.equal((await read()).status, 503)
assert.equal((await stop()).status, 503)
outage = false
assert.equal((await read()).status, 200)

async function raceStop() {
  const held = Promise.withResolvers()
  const release = Promise.withResolvers()
  holdNext = () => {
    held.resolve()
    return release.promise
  }
  const delayed = send()
  await held.promise
  assert.equal((await stop()).status, 204)
  release.resolve()
  const result = await delayed
  assert.equal((await read()).status, 404, 'delayed upload revived stopped link')
  assert.notEqual(result.status, 204, 'delayed upload reported success')
  assert.equal((await send()).status, 403, 'stale tab can still upload')
  assert.equal((await stop()).status, 204, 'lost stop acknowledgement must be retryable')
  assert.equal((await read()).status, 404)
  assert.ok([...store.values()].every(entry => entry.body.length < MIN_BLOB_BYTES), 'snapshot retained')
}

await raceStop()
store.clear() // Repeat with a PUT that saw no previous snapshot.
await raceStop()
store.clear()
{
  const first = makeBody()
  assert.equal((await reviewedSend(first)).status, 204, 'reviewed link first upload')
  const legacy = await send()
  assert.equal(legacy.status, 403, 'legacy client blocked from overwriting reviewed link')
  assert.equal((await legacy.json()).error, 'review_required')
  assert.deepEqual(new Uint8Array(await (await read()).arrayBuffer()), first)
  const revised = makeBody(); revised[1] = 9
  assert.equal((await reviewedSend(revised)).status, 204, 'explicit reviewed update allowed')
  assert.deepEqual(new Uint8Array(await (await read()).arrayBuffer()), revised)
  const options = OPTIONS(new Request(url, { method: 'OPTIONS', headers: { origin: 'https://localhost' } }))
  assert.match(options.headers.get('Access-Control-Allow-Headers') ?? '', /X-Sponsor-Consent/)
  assert.equal((await DELETE(new Request(url, { method: 'DELETE', headers }))).status, 204)
  assert.equal((await reviewedSend()).status, 403, 'policy does not revive stopped link')
  console.log('PASS reviewed-link policy blocks legacy overwrite, allows explicit update and respects Stop')
}
console.log('PASS sponsor update, outage, retry, delayed write and stale tab rejection')
