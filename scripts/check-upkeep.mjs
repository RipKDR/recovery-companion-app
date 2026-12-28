// Manual only: node scripts/check-upkeep.mjs [--self-test]. No app, member store or configured lists.
import assert from 'node:assert/strict'
import { lookup } from 'node:dns'
import { readFileSync } from 'node:fs'
import { request } from 'node:https'
import { BlockList } from 'node:net'
import { Readable } from 'node:stream'
import { gunzipSync, gzipSync } from 'node:zlib'
import { countries, meetingLine } from '../src/components/emergency/support-lines.ts'
import { AA_FINDER_URL, NA_AUSTRALIA_LIST, NA_AUSTRALIA_MEETINGS, NA_WORLD_MEETINGS, UKNA_MEETINGS } from '../src/components/meetings/meeting-utils.ts'
import world from '../src/components/meetings/world/places.json' with { type: 'json' }

const REVIEW_DAYS = 90
const reviewDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Melbourne' })
const MAX_BYTES = 8 * 1024 * 1024
const lines = [...countries.flatMap(({ name, lines }) => lines.map(line => ({ ...line, name: `${name}: ${line.name}` }))), meetingLine]

function dateCheck({ name, checked }, today) {
  const stamp = Date.parse(checked)
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== checked || checked > today)
    return `FAIL ${name}: invalid or future checked date; compare with official source`
  const age = (Date.parse(today) - stamp) / 86_400_000
  return age >= REVIEW_DAYS ? `FAIL ${name}: checked ${checked}, ${age} days old; manual comparison due` : `OK ${name}: checked date ${checked}`
}

// Read only named static literals from modules that need the bundler. Never import page or store code.
const source = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')
function literals(path, pattern) {
  const values = Array.from(source(path).matchAll(pattern), match => match[1])
  assert.ok(values.length, `Missing static links in ${path}`)
  return values
}

function targets() {
  const [naloxone] = literals('pages/ComingBack.tsx', /const NALOXONE_URL\s*=\s*['"]([^'"]+)['"]/g)
  const resources = literals('pages/Resources.tsx', /^\s*url:\s*['"]([^'"]+)['"]/gm)
  const daily = literals('components/home/JftCard.tsx', /export const \w+_URL\s*=\s*['"]([^'"]+)['"]/g)
  const reflection = literals('pages/TodayReflection.tsx', /href=['"](https?:\/\/[^'"]+)['"]/g)
  assert.ok(daily.length >= 2 && resources.length >= 7 && lines.length >= 8, 'Incomplete public source inventory')
  const links = new Set([...lines.map(line => line.source), ...resources, ...daily, ...reflection, naloxone,
    AA_FINDER_URL, NA_AUSTRALIA_MEETINGS.url, NA_WORLD_MEETINGS.url, UKNA_MEETINGS.url])

  const [virtual] = literals('components/meetings/na-list.ts', /const VIRTUAL_NA_LIST\s*=\s*['"]([^'"]+)['"]/g)
  const [cdn] = literals('components/meetings/world.ts', /const EXPORT\s*=\s*['"]([^'"]+)['"]/g)
  assert.ok(NA_AUSTRALIA_LIST === 'https://www.na.org.au/main_server' && virtual === 'https://bmlt.virtual-na.org/main_server', 'Review changed public BMLT roots')
  assert.ok(cdn === 'https://cdn.aws.bmlt.app/aggregator/', 'Review changed daily export root')
  // Only the daily files used by world.ts, never the live aggregator. Select two regions locally.
  const exportFor = area => {
    const ids = world.places[area].lists
    assert.ok(ids.length === 1 && Number.isSafeInteger(ids[0]), `Review changed ${area} region mapping`)
    return `${cdn}meetings/root-${ids[0]}.ndjson.gz`
  }
  const query = '/client_interface/json/?switcher=GetSearchResults&data_field_key=id_bigint,weekday_tinyint,start_time,venue_type,formats'
  return [
    ...Array.from(links, url => ({ url })),
    { name: 'NA Australia (Melbourne)', url: NA_AUSTRALIA_LIST + query + ',latitude,longitude', city: [-37.81, 144.96] },
    { name: 'Virtual NA', url: virtual + query, online: true },
    { name: 'BMLT daily formats', url: cdn + 'formats.json.gz', formats: true },
    { name: 'BMLT daily NZ (Auckland)', url: exportFor('NZ'), daily: true, city: [-36.85, 174.76] },
    { name: 'BMLT daily US (Phoenix)', url: exportFor('US-AZ'), daily: true, city: [33.45, -112.07] },
  ]
}

// Only checked-in public page hosts. No credentials, arbitrary ports, queries or protocol downgrades.
const hosts = new Set(['na.org.au', 'health.gov.au', '1737.org.nz', 'nzna.org', 'talktofrank.com', 'ukna.org',
  'samhsa.gov', 'na.org', 'jft.na.org', 'spad.na.org', 'aa.org', 'meetings.ukna.org'])
function publicPage(url) {
  return url.protocol === 'https:' && !url.username && !url.password && !url.port && !url.search &&
    hosts.has(url.hostname.replace(/^www\./, '')) && !/^\/api(?:\/|$)/i.test(url.pathname)
}

// Check the address passed to the socket, not a separate preflight DNS answer. IPv4 only; otherwise review.
const reserved = new BlockList()
for (const range of ['0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16',
  '172.16.0.0/12', '192.0.0.0/24', '192.0.2.0/24', '192.88.99.0/24', '192.168.0.0/16',
  '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24', '224.0.0.0/3']) {
  const [address, bits] = range.split('/')
  reserved.addSubnet(address, Number(bits))
}
function publicLookup(host, options, done) {
  lookup(host, 4, (error, address) => {
    if (error) return done(error)
    if (reserved.check(address)) return done(new Error('Non-public DNS answer'))
    done(null, address, 4)
  })
}
function open(url, method, signal) {
  return new Promise((resolve, reject) => {
    request(url, { method, signal, agent: false, family: 4, lookup: publicLookup,
      headers: { 'User-Agent': 'RecoveryCompanion-public-link-check/1.0' } }, resolve).on('error', reject).end()
  })
}

async function boundedBody(response) {
  const chunks = []
  let size = 0
  for await (const chunk of response) {
    size += chunk.length
    if (size > MAX_BYTES) throw new RangeError('Oversized feed')
    chunks.push(chunk)
  }
  const bytes = Buffer.concat(chunks)
  return bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes, { maxOutputLength: MAX_BYTES }) : bytes
}

function validFeed(target, bytes) {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes).trim()
  const rows = target.daily ? text.split('\n').map(line => JSON.parse(line)) : JSON.parse(text)
  if (!Array.isArray(rows) || !rows.length) return false
  const hasId = id => (typeof id === 'string' && !!id.trim()) || Number.isSafeInteger(id)
  if (target.formats) return rows.some(row => hasId(row?.id) && ['OPEN', 'STEP', 'VM', 'W'].includes(row.world_id))
  // Same minimum fields as readRow. Check the city locally; no location, search terms or names sent.
  return rows.some(row => {
    const id = target.daily ? row?.source_id ?? row?.id_bigint : row?.id_bigint
    if (!hasId(id) || !hasId(row.weekday_tinyint) || !/^[1-7]$/.test(row.weekday_tinyint)) return false
    if (typeof row.start_time !== 'string' || !/^(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(row.start_time)) return false
    if (target.online) return [2, 3, '2', '3'].includes(row.venue_type) || (!row.venue_type && /\b(VM|HY)\b/.test(row.formats))
    const [lat, lng] = target.city
    return Math.abs(row.latitude - lat) < 0.3 && Math.abs(row.longitude - lng) < 0.3
  })
}

async function probe(target, send) {
  const feed = Boolean(target.name)
  let url = URL.parse(target.url)
  if (!url || (!feed && !publicPage(url))) return 'FAIL invalid or unapproved public URL (check source files)'
  const label = target.name ?? url.href
  const signal = AbortSignal.timeout(15_000)
  try {
    for (let hop = 0; hop <= 4; hop++) {
      // Headers only for links, especially licensed daily readings. Never follow feed redirects.
      const response = await send(url, feed ? 'GET' : 'HEAD', signal)
      const status = response.statusCode
      if (!feed || status !== 200) response.destroy()
      if (!feed && [301, 302, 303, 307, 308].includes(status)) {
        const next = response.headers.location && URL.parse(response.headers.location, url)
        if (!next || !publicPage(next)) return `REVIEW ${label}: redirect outside approved pages`
        url = next
        continue
      }
      if (status === 404 || status === 410) return `FAIL ${label}: broken (HTTP ${status})`
      if (status !== 200) return feed ? `FAIL ${label}: HTTP ${status}` : `REVIEW ${label}: HTTP ${status}; check manually`
      if (feed) {
        try {
          if (!validFeed(target, await boundedBody(response))) return `FAIL ${label}: empty or no usable matching rows`
        } catch (error) {
          if (signal.aborted || error.code === 'ECONNRESET') throw error
          return `FAIL ${label}: unreadable or oversized feed`
        }
      }
      return `OK ${label}: ${feed ? 'usable data' : 'HTTP 200'}`
    }
    return `REVIEW ${label}: redirect limit`
  } catch {
    const reason = signal.aborted ? 'timeout' : 'network, TLS or DNS failure'
    return `${feed ? 'FAIL' : 'REVIEW'} ${label}: ${reason}`
  }
}

// A blocked check isn't proof of a broken link, but neither is it a green run.
function exitCode(results) {
  if (results.some(result => result.startsWith('FAIL '))) return 1
  return results.some(result => result.startsWith('REVIEW ')) ? 2 : 0
}

async function selfTest(inventory) {
  assert.equal(reviewDay.format(new Date('2026-12-25T22:00:00Z')), '2026-12-26')
  assert.equal(reviewDay.format(new Date('2026-06-25T15:00:00Z')), '2026-06-26')
  const today = '2026-04-01'
  const checkDate = checked => exitCode([dateCheck({ name: 'fixture', checked }, today)])
  assert.equal(checkDate('2026-01-02'), 0)
  for (const date of ['2026-01-01', '2026-02-30', '2026-04-02', '2026-2-1', undefined]) assert.equal(checkDate(date), 1)
  console.log('PASS dates: day 89 accepted; day 90, impossible, future, malformed and missing fail (1)')

  const reply = (statusCode, body = '', location) => Object.assign(Readable.from([Buffer.from(body)]), { statusCode, headers: { location } })
  const page = { url: 'https://na.org/' }
  for (const [status, code] of [[200, 0], [404, 1], [410, 1], [403, 2], [429, 2], [503, 2]])
    assert.equal(exitCode([await probe(page, () => reply(status))]), code)
  for (const location of ['http://na.org/', 'https://127.0.0.1/', 'https://[::1]/', 'https://user@na.org/', 'https://na.org.evil.invalid/']) {
    let calls = 0
    const result = await probe(page, () => { calls++; return reply(302, '', location) })
    assert.equal(calls, 1)
    assert.equal(exitCode([result]), 2)
  }
  assert.ok(reserved.check('169.254.169.254') && reserved.check('10.0.0.1') && !reserved.check('8.8.8.8'))
  const loop = await probe(page, () => reply(301, '', '/loop'))
  assert.equal(exitCode([loop]), 2)
  console.log('PASS links: 404/410 fail (1); blocked, throttled, unavailable and unsafe redirects require review (2)')
  const feed = { name: 'fixture feed', url: 'https://na.org/daily.json', formats: true }
  for (const code of [403, 429, 500, 503]) assert.equal(exitCode([await probe(feed, () => reply(code))]), 1)
  assert.match(await probe(feed, () => { throw new Error('network down') }), /^FAIL fixture feed: network, TLS or DNS failure/)
  assert.equal(exitCode([await probe(feed, () => reply(200, '[]'))]), 1)
  console.log('PASS feeds: any non-200, unusable body or network failure fails (1); a feed outage cannot pass as review')

  for (const target of inventory) {
    if (!target.name) {
      assert.ok(publicPage(new URL(target.url)), 'Unexpected checked-in link: review public hosts')
      continue
    }
    const test = async body => exitCode([await probe(target, () => reply(200, body))])
    const [latitude, longitude] = target.city ?? []
    const row = { id_bigint: '1', weekday_tinyint: 2, start_time: '09:00:00', venue_type: '2', latitude, longitude }
    const sample = target.formats ? { id: 1, world_id: 'OPEN' } : row
    const encode = value => JSON.stringify(target.daily ? value : [value])
    assert.equal(await test(gzipSync(encode(sample))), 0)
    assert.equal(await test(encode(sample)), 0)
    for (const body of ['', '[]', '[{}]', 'not JSON', encode({ ...row, start_time: '25:60' }), encode({ ...row, weekday_tinyint: 8 })])
      assert.equal(await test(body), 1)
    if (!target.formats) assert.equal(await test(encode({ ...row, venue_type: '1', latitude: 0 })), 1)
  }
  const oversized = Buffer.alloc(MAX_BYTES + 1)
  for (const bytes of [oversized, gzipSync(oversized)]) await assert.rejects(boundedBody(Readable.from([bytes])), RangeError)
  console.log('PASS feeds: plain and gzip accepted; invalid, empty and nonmatching data fail (1); byte limits enforced')
  console.log(`PASS offline: ${lines.length} dated entries, ${inventory.filter(t => !t.name).length} unique pages, ${inventory.filter(t => t.name).length} feed checks`)
}

const args = process.argv.slice(2)
if (args.length === 1 && args[0] === '--self-test') await selfTest(targets())
else if (args.length) {
  console.error('Usage: node scripts/check-upkeep.mjs [--self-test]')
  process.exitCode = 2
} else {
  const today = reviewDay.format(new Date())
  console.log(`${today} Melbourne: manual comparison due at ${REVIEW_DAYS} days. Page reachability does not verify phone numbers.`)
  const results = lines.map(line => dateCheck(line, today))
  for (const result of results) console.log(result)
  for (const target of targets()) {
    const result = await probe(target, open)
    console.log(result)
    results.push(result)
  }
  process.exitCode = exitCode(results)
  console.log(['OK', 'FAIL', 'REVIEW'].map(kind => `${kind}: ${results.filter(result => result.startsWith(kind)).length}`).join(' | '))
}
