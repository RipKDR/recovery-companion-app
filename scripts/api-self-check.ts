// Exercise the actual Vercel handlers. Only the private Blob store and upstream provider are fixtures.
import assert from 'node:assert/strict'
import { mock } from 'node:test'

let record: string | undefined
let writes = 0
let outage = false
mock.module('@vercel/blob', {
  exports: {
    BlobPreconditionFailedError: class extends Error {},
    async get(path: string, options: { access: string; useCache: boolean }) {
      if (outage) throw new Error('Synthetic outage')
      assert.match(path, /^ops\/ai-budget\//)
      assert.equal(options.access, 'private')
      assert.equal(options.useCache, false)
      if (!record) return null
      return { statusCode: 200, stream: new Response(record).body, blob: { etag: String(writes) } }
    },
    async put(path: string, content: string, options: { access: string; ifMatch?: string; allowOverwrite?: boolean }) {
      assert.match(path, /^ops\/ai-budget\//)
      assert.equal(options.access, 'private')
      if (record) assert.equal(options.ifMatch, String(writes))
      else assert.equal(options.allowOverwrite, false)
      record = content
      writes++
    },
    del: () => assert.fail('No delete expected'),
    list: () => assert.fail('No list expected'),
  },
})

// Never use the developer's provider credentials or network, even if this file is run outside the gate.
delete process.env.OPENCODE_API_KEY
process.env.AI_MODELS = 'first-fixture,second-fixture'
process.env.AI_DAILY_REQUEST_LIMIT = '2'
const sent: { model: string; messages: { role: string; content: string }[] }[] = []
globalThis.fetch = async (url, init) => {
  assert.equal(new URL(String(url)).origin, 'https://opencode.ai')
  assert.equal(init?.method, 'POST')
  assert.ok(init?.signal)
  sent.push(JSON.parse(String(init?.body)))
  if (sent.length === 1) return new Response(null, { status: 429 })
  return Response.json({ choices: [{ message: { content: ' Synthetic reply ' } }] })
}
const chat = await import('../api/ai-sponsor/chat.ts')
const sponsor = await import('../api/sponsor-link.ts')
const voice = await import('../api/voice-link.ts')
const base = 'https://fixture.invalid/api/'
const clients = ['https://localhost', 'capacitor://localhost']
for (const [handler, path, methods, headers] of [
  [sponsor, 'sponsor-link', ['GET', 'PUT', 'DELETE'], ['authorization', 'content-type', 'x-sponsor-consent']],
  [voice, 'voice-link', ['GET', 'POST', 'PUT', 'DELETE'], ['authorization', 'content-type']],
  [chat, 'ai-sponsor/chat', ['POST'], ['content-type']],
] as const) {
  for (const origin of clients) {
    const reply = handler.OPTIONS(new Request(base + path, { method: 'OPTIONS', headers: { origin } }))
    assert.equal(reply.status, 204)
    assert.equal(reply.headers.get('access-control-allow-origin'), origin)
    const allowed = (name: string) => reply.headers.get(`access-control-allow-${name}`)?.toLowerCase().split(/,\s*/)
    for (const verb of methods) assert.ok(allowed('methods')?.includes(verb.toLowerCase()), `${path} ${verb}`)
    for (const header of headers) assert.ok(allowed('headers')?.includes(header), `${path} ${header}`)
  }
  const outside = handler.OPTIONS(new Request(base + path, { method: 'OPTIONS', headers: { origin: 'https://unrelated.invalid' } }))
  assert.equal(outside.headers.get('access-control-allow-origin'), null)
}
for (const [path, handler] of [['voice-link', voice], ['sponsor-link', sponsor]] as const) {
  const reply = await handler.GET(new Request(base + path))
  assert.equal(reply.status, 400)
  assert.equal(reply.headers.get('cache-control'), 'no-store')
}
const post = async (message: string, status: number) => {
  const reply = await chat.POST(new Request(base + 'ai-sponsor/chat', {
    method: 'POST', headers: { origin: clients[1], 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, conversationHistory: ['private-fixture'], context: 'private-fixture' }),
  }))
  assert.equal(reply.status, status)
  assert.equal(reply.headers.get('cache-control'), 'no-store')
  assert.equal(reply.headers.get('access-control-allow-origin'), clients[1])
  const body = await reply.json()
  assert.equal(typeof body.response, 'string')
  if (status === 200) assert.equal(body.response, 'Synthetic reply')
}
await post(' ', 400)
await post('x'.repeat(20_001), 400)
await post('Missing configuration', 503)
assert.equal(writes, 0)
process.env.OPENCODE_API_KEY = 'fixture-only'
outage = true
await post('Unavailable storage', 503)
outage = false
assert.equal(sent.length, 0)
await post('Only this message', 200)
assert.deepEqual(sent.map(item => item.model), ['first-fixture', 'second-fixture'])
for (const { messages } of sent) {
  assert.deepEqual(messages.map(m => m.role), ['system', 'user'])
  assert.equal(messages[1].content, 'Only this message')
  assert.ok(!JSON.stringify(messages).includes('private-fixture'))
}
await post('Second message', 200)
await post('Over limit', 429)
assert.equal(sent.length, 3)
assert.equal(writes, 2)
assert.deepEqual(JSON.parse(record ?? '{}'), { used: 2 })
console.log('PASS native CORS for sponsor, voice and Writing Helper; validation, configuration, provider fallback, history exclusion and shared budget; no live requests')
