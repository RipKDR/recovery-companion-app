// Writes src/components/meetings/world/{places,cells}.json: which of the BMLT aggregator's regional files hold the
// meetings of each country and state, worked out from where the meetings are. Run it when regions join the aggregator:
//
//   npm i --prefix /tmp/geo world-atlas us-atlas topojson-client d3-geo geo-tz
//   node scripts/make-places.mjs /tmp/geo
//
// It reads the time zone table in /usr/share/zoneinfo, and the aggregator's daily export, never its live API:
// https://cdn.aws.bmlt.app/aggregator/responsible-use.html
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'
import quickZoneAt from '@photostructure/tz-lookup'

const CDN = 'https://cdn.aws.bmlt.app/aggregator/'
const geo = process.argv[2]
assert.ok(geo, 'Give the folder holding the geography packages. See the top of this file.')
const require = createRequire(pathToFileURL(join(geo, 'x.js')))
const { feature } = await import(pathToFileURL(require.resolve('topojson-client')))
const { find } = require('geo-tz')
const { geoBounds, geoContains } = await import(pathToFileURL(require.resolve('d3-geo')))

/** Countries whose own regions publish there. The rest only have a few meetings run from next door, so they are left out. */
const COUNTRIES = {
  'Austria': 'AT', 'Bahamas': 'BS', 'Bahrain': 'BH', 'Bangladesh': 'BD', 'Bermuda': 'BM', 'Czechia': 'CZ', 'Denmark': 'DK', 'Finland': 'FI',
  'France': 'FR', 'Germany': 'DE', 'Greece': 'GR', 'Guam': 'GU', 'Hong Kong': 'HK', 'India': 'IN', 'Indonesia': 'ID', 'Iran': 'IR',
  'Ireland': 'IE', 'Italy': 'IT', 'Kuwait': 'KW', 'Malaysia': 'MY', 'Nepal': 'NP', 'New Zealand': 'NZ', 'Oman': 'OM', 'Pakistan': 'PK',
  'Paraguay': 'PY', 'Philippines': 'PH', 'Poland': 'PL', 'Qatar': 'QA', 'Saudi Arabia': 'SA', 'Singapore': 'SG', 'Slovakia': 'SK',
  'Switzerland': 'CH', 'Thailand': 'TH', 'Trinidad and Tobago': 'TT', 'Vietnam': 'VN',
  'Australia': 'AU', 'United States of America': 'US', 'Canada': 'CA', 'Brazil': 'BR',
}
const split = (text) => Object.fromEntries(text.split(';').map((pair) => pair.trim().split(':')))
const STATES = {
  US: split('AL:Alabama;AK:Alaska;AZ:Arizona;AR:Arkansas;CA:California;CO:Colorado;CT:Connecticut;DE:Delaware;DC:District of Columbia;FL:Florida;GA:Georgia;HI:Hawaii;ID:Idaho;IL:Illinois;IN:Indiana;IA:Iowa;KS:Kansas;KY:Kentucky;LA:Louisiana;ME:Maine;MD:Maryland;MA:Massachusetts;MI:Michigan;MN:Minnesota;MS:Mississippi;MO:Missouri;MT:Montana;NE:Nebraska;NV:Nevada;NH:New Hampshire;NJ:New Jersey;NM:New Mexico;NY:New York;NC:North Carolina;ND:North Dakota;OH:Ohio;OK:Oklahoma;OR:Oregon;PA:Pennsylvania;RI:Rhode Island;SC:South Carolina;SD:South Dakota;TN:Tennessee;TX:Texas;UT:Utah;VT:Vermont;VA:Virginia;WA:Washington;WV:West Virginia;WI:Wisconsin;WY:Wyoming'),
  CA: split('AB:Alberta;BC:British Columbia;MB:Manitoba;NB:New Brunswick;NL:Newfoundland and Labrador;NS:Nova Scotia;ON:Ontario;PE:Prince Edward Island;QC:Quebec;SK:Saskatchewan;YT:Yukon;NT:Northwest Territories;NU:Nunavut'),
  BR: split('AC:Acre;AL:Alagoas;AP:Amapá;AM:Amazonas;BA:Bahia;CE:Ceará;DF:Distrito Federal;ES:Espírito Santo;GO:Goiás;MA:Maranhão;MT:Mato Grosso;MS:Mato Grosso do Sul;MG:Minas Gerais;PA:Pará;PB:Paraíba;PR:Paraná;PE:Pernambuco;PI:Piauí;RJ:Rio de Janeiro;RN:Rio Grande do Norte;RS:Rio Grande do Sul;RO:Rondônia;RR:Roraima;SC:Santa Catarina;SP:São Paulo;SE:Sergipe;TO:Tocantins'),
}
/** The meeting server's own default map centre. A row there was never placed on the map. */
const unplaced = (lat, lng) => !lat || !lng || (Math.abs(lat - 34.235918) < 0.001 && Math.abs(lng + 118.563659) < 0.001)
const plain = (text) => String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L} ]/gu, '').trim().toLowerCase()

const world = feature(...(({ topo }) => [topo, topo.objects.countries])({ topo: require('world-atlas/countries-50m.json') })).features
const usa = feature(...(({ topo }) => [topo, topo.objects.states])({ topo: require('us-atlas/states-10m.json') })).features
const shapes = (features) => features.map((shape) => ({ shape, name: shape.properties.name, box: geoBounds(shape) }))
const layers = { world: shapes(world), usa: shapes(usa) }
const seen = new Map()
function lookUp(layer, lng, lat) {
  const key = `${layer}${lng.toFixed(2)},${lat.toFixed(2)}`
  if (!seen.has(key)) {
    const inside = layers[layer].find(({ shape, box: [[west, south], [east, north]] }) =>
      lat >= south && lat <= north && (west > east || (lng >= west && lng <= east)) && geoContains(shape, [lng, lat]))
    seen.set(key, inside?.name)
  }
  return seen.get(key)
}
const stateNamed = (country, text) => Object.entries(STATES[country]).find(([code, name]) => plain(text) === code.toLowerCase() || plain(text) === plain(name))?.[0]

const file = process.argv[3] ? await readFile(process.argv[3]) : Buffer.from(await (await fetch(`${CDN}meetings.ndjson.gz`)).arrayBuffer())
const rows = gunzipSync(file).toString().trim().split('\n').map((line) => JSON.parse(line))
assert.ok(rows.length > 30_000, 'the export looks complete')

const tally = (map, ...keys) => {
  const last = keys.pop()
  const at = keys.reduce((level, key) => (level.has(key) ? level.get(key) : level.set(key, new Map()).get(key)), map)
  at.set(last, (at.get(last) ?? 0) + 1)
}
const most = (counts) => [...counts].sort((a, b) => b[1] - a[1])[0]
const total = (counts) => [...counts.values()].reduce((sum, count) => sum + count, 0)
const placeRoots = new Map(), placeZones = new Map(), zonePlaces = new Map(), cellPlaces = new Map(), cellRoots = new Map(), nations = new Map(), rootCountries = new Map()
const known = []
const zonesSeen = new Map(), fixes = {}

const clockOf = (zone) => [0, 6].map((month) => new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' }).format(Date.UTC(2026, month, 10, 12))).join()
/** The exact zone. The app's own lookup is small and slips near some borders; where it would, the answer is shipped. */
function zoneAt(lat, lng) {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`
  if (!zonesSeen.has(key)) {
    const exact = find(lat, lng)[0], quick = quickZoneAt(lat, lng)
    zonesSeen.set(key, exact ?? quick)
    if (exact && exact !== quick && clockOf(exact) !== clockOf(quick)) fixes[key] = exact
  }
  return zonesSeen.get(key)
}

for (const row of rows) {
  if (row.venue_type === '2') continue
  const lat = Number(row.latitude), lng = Number(row.longitude)
  if (unplaced(lat, lng)) continue
  const country = COUNTRIES[lookUp('world', lng, lat)]
  if (!country) continue
  const root = Number(row.root_server_id)
  let state = ''
  if (country === 'US') state = stateNamed('US', lookUp('usa', lng, lat)) ?? stateNamed('US', row.location_province)
  else if (STATES[country]) state = stateNamed(country, row.location_province)
  const place = STATES[country] ? state && `${country}-${state}` : country
  tally(rootCountries, root, country)
  if (row.location_nation?.trim()) tally(nations, plain(row.location_nation), country)
  const cell = (Math.floor(lat) + 90) * 360 + Math.floor(lng) + 180
  tally(cellRoots, cell, root)
  if (!place) continue
  known.push({ row, place, country, cell, root })
  const zone = zoneAt(lat, lng)
  tally(placeRoots, place, root)
  tally(placeZones, place, zone)
  tally(zonePlaces, zone, place)
  tally(cellPlaces, cell, place)
}

const nameOf = (place) => {
  const [country, state] = place.split('-')
  if (state) return STATES[country][state]
  return Object.entries(COUNTRIES).find(([, code]) => code === country)[0]
}
// A file is worth fetching for a place when it has more than a stray row there.
const rootsOf = (place) => {
  const counts = [...placeRoots.get(place)].sort((a, b) => b[1] - a[1])
  const all = total(placeRoots.get(place))
  return counts.filter(([, count], index) => index === 0 || (count >= 2 && count / all >= 0.004)).map(([root]) => root)
}
const places = Object.fromEntries([...placeRoots.keys()].filter((place) => place !== 'AU').sort((a, b) => a.localeCompare(b))
  .map((place) => {
    const [zone, count] = most(placeZones.get(place))
    // Only a place that keeps one time can stand in for a meeting's missing map point.
    return [place, { name: nameOf(place), ...(count / total(placeZones.get(place)) >= 0.995 && { zone }), lists: rootsOf(place) }]
  }))
// Which country every time zone is in, and the state too when nearly all of the zone's meetings there are in one.
const table = (await readFile('/usr/share/zoneinfo/zone.tab', 'utf8')).split('\n').filter((line) => line && !line.startsWith('#')).map((line) => line.split('\t'))
const zoneAreas = new Map(table.map(([country, , zone]) => {
  const inside = new Map([...(zonePlaces.get(zone) ?? [])].filter(([place]) => place.startsWith(`${country}-`)))
  const [place, count] = inside.size > 0 ? most(inside) : [country, 0]
  return [zone, inside.size > 0 && count / total(inside) >= 0.8 ? place : country]
}))
// Browsers still answer with old names, such as Asia/Calcutta.
for (const line of (await readFile('/usr/share/zoneinfo/tzdata.zi', 'utf8')).split('\n')) {
  const [, zone, old] = /^L (\S+) (\S+)$/.exec(line) ?? []
  if (old && !zoneAreas.has(old) && zoneAreas.has(zone)) zoneAreas.set(old, zoneAreas.get(zone))
}
const zones = {}
for (const [zone, area] of [...zoneAreas].sort()) if (area !== 'AU') zones[area] = zones[area] ? `${zones[area]} ${zone}` : zone
const spelt = Object.fromEntries([...nations].filter(([text, counts]) => text && most(counts)[1] / total(counts) >= 0.8 && total(counts) >= 2).map(([text, counts]) => [text, most(counts)[0]]).sort())
const roots = Object.fromEntries([...rootCountries].map(([root, counts]) => [root, most(counts)[0]]))
const cells = Object.fromEntries([...cellRoots].map(([cell, counts]) => [cell, [cellPlaces.has(cell) ? most(cellPlaces.get(cell))[0] : '', ...[...counts].sort((a, b) => b[1] - a[1]).map(([root]) => root)]]))

// How often the phone's rule (country and state as typed, then the map square) agrees with the real borders.
const guess = ({ row, cell, root }) => {
  const named = STATES[roots[root]] && stateNamed(roots[root], row.location_province) && roots[root]
  const country = spelt[plain(row.location_nation)] || named || cells[cell]?.[0].split('-')[0] || roots[root]
  if (!STATES[country]) return country
  const state = stateNamed(country, row.location_province)
  return state ? `${country}-${state}` : cells[cell]?.[0]
}
const wrong = known.filter((each) => guess(each) !== each.place)
console.log(`${known.length} placed meetings, ${wrong.length} put somewhere else (${(100 * wrong.length / known.length).toFixed(2)}%)`)
const pairs = new Map()
for (const each of wrong) tally(pairs, `${each.place} read as ${guess(each)}`)
console.log([...pairs].sort((a, b) => b[1] - a[1]).slice(0, 15).map((pair) => pair.join(': ')).join('\n'))

const folder = new URL('../src/components/meetings/world/', import.meta.url)
await mkdir(folder, { recursive: true })
await writeFile(new URL('places.json', folder), `${JSON.stringify({ places, zones })}\n`)
await writeFile(new URL('cells.json', folder), `${JSON.stringify({ nations: spelt, roots, fixes, cells })}\n`)
console.log(`${Object.keys(places).length} places, ${zoneAreas.size} time zones, ${Object.keys(cells).length} map squares, ${Object.keys(fixes).length} points near a time border`)
