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

// A missing file must say so. Answered with the home page, the offline worker would keep that page as the app's code.
for (const path of ['/assets/missing.js', '/assets/missing.css']) assert.equal((await fetch(base + path)).status, 404, `${path} should be missing`)
for (const path of ['/meetings', '/today-reflection', '/sponsor', '/leave', '/privacy.html']) assert.equal((await fetch(base + path)).status, 200, `${path} should open`)
console.log('PASS missing files are missing, and every page opens by its address')
