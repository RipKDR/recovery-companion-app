// Read-only production smoke: verify the deployed HTML carries every header configured in vercel.json.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const base = (process.env.RC_LIVE_URL || 'https://recovery-companion-app-omega.vercel.app').replace(/\/$/, '')
assert.ok(base.startsWith('https://'), 'RC_LIVE_URL must be https')
const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
const expected = Object.fromEntries(
  (vercel.headers ?? []).flatMap((entry) => entry.headers.map((header) => [header.key.toLowerCase(), header.value])),
)
assert.ok(expected['content-security-policy'], 'vercel.json has no Content-Security-Policy')
const response = await fetch(base + '/', { redirect: 'follow', headers: { 'Cache-Control': 'no-cache' } })
assert.equal(response.status, 200)
for (const [key, value] of Object.entries(expected)) {
  assert.equal(response.headers.get(key), value, `live response is missing or has a different ${key}`)
}
console.log('PASS live headers:', Object.keys(expected).join(', '))
