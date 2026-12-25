import zoneAt from '@photostructure/tz-lookup'
import { readRow } from './bmlt-client'
import { STATE_WORDS, countryOfZone, isArea, plainText, stateNamed, type RegionId } from './places'
import type { MeetingRecord } from './types'
import index from './world/cells.json'

/*
 * NA meetings outside Australia. The BMLT aggregator gathers the lists of NA regions around the world and publishes one
 * file for each region every day, for apps to copy. Only the member's region is fetched, so its server learns no more
 * than that. Its terms ask for the source to be named, the facts left alone, and the live API left to NA's own service
 * bodies: https://cdn.aws.bmlt.app/aggregator/responsible-use.html
 *
 * Loaded only when a member's meetings are outside Australia: the map squares and time zones here are no use inside it.
 */
const EXPORT = 'https://cdn.aws.bmlt.app/aggregator/'
const TIMEOUT_MS = 45_000

const NATIONS: Record<string, string> = index.nations
const REGION_COUNTRY: Record<string, string> = index.roots
/** By whole degrees of latitude and longitude: the place most meetings there are in, then the regions that list them. */
const CELLS = index.cells as unknown as Record<string, [string, ...RegionId[]]>

/** Points near a time border where the small lookup slips. */
const FIXES: Record<string, string> = index.fixes

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** The name every region's formats share, against the letters NA Australia uses, which the rest of the app reads. */
const WORLD_KEYS: Record<string, string> = {
  W: 'W', M: 'M', Y: 'YP', GL: 'LGBTQI', BEG: 'B', CLOSED: 'C', OPEN: 'O', STEP: 'St', SWG: 'St', TRAD: 'Tr', BT: 'BT',
  LC: 'LC', JFT: 'JT', SPK: 'S', 'S-D': 'SD', DISC: 'D', WCHR: 'WC', TC: 'TC', VM: 'VM', HYBR: 'HY',
}

/** The files are gzip on disk. A server or proxy may have opened one already, so look before opening it here. */
async function fetchText(path: string): Promise<string> {
  const response = await fetch(EXPORT + path, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`The meeting list answered ${response.status}.`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return new TextDecoder().decode(bytes)
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
}

function parse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

const cellAt = (lat: number, lng: number) => CELLS[String((Math.floor(lat) + 90) * 360 + Math.floor(lng) + 180)]

/** The regions with meetings within reach of a point. */
export function regionsNear({ lat, lng }: { lat: number; lng: number }, km: number): RegionId[] {
  const up = km / 111
  const across = Math.min(180, up / Math.max(0.05, Math.cos((lat * Math.PI) / 180)))
  const found = new Set<RegionId>()
  for (let row = Math.floor(lat - up); row <= Math.floor(lat + up); row++) {
    for (let column = Math.floor(lng - across); column <= Math.floor(lng + across); column++) {
      const [, ...regions] = cellAt(row, ((column + 540) % 360) - 180) ?? ['']
      for (const region of regions) found.add(region)
    }
  }
  return [...found].sort((a, b) => a - b)
}

/** The country and state a row is in, as typed by hand on the list, or else from the map. "ON" is only Ontario in Canada. */
function areaOf(row: Record<string, unknown>, region: RegionId, at: readonly [number, number] | null): string | undefined {
  const cell = at ? cellAt(...at)?.[0] : undefined
  const home = REGION_COUNTRY[region]
  const typed = NATIONS[plainText(row.location_nation)]
  const named = home && stateNamed(home, row.location_province) ? home : undefined
  const country = typed ?? named ?? (cell?.split('-')[0] || home)
  if (!country || !Object.hasOwn(STATE_WORDS, country)) return country
  return stateNamed(country, row.location_province) ?? (cell?.startsWith(country) ? cell : undefined)
}

/**
 * The clock a room keeps. Many regions give none, being all in one zone, and a few rows name one from the wrong side of
 * the world; those are read from the map.
 */
function zoneOf(given: string | undefined, area: string | undefined, at: readonly [number, number] | null): string | undefined {
  if (given && (!area || countryOfZone(given) === area.split('-')[0])) return given
  if (at) return FIXES[`${at[0].toFixed(2)},${at[1].toFixed(2)}`] ?? zoneAt(...at)
  return isArea(area)?.zone ?? given
}

async function loadRegion(region: RegionId, kinds: ReadonlyMap<string, string>): Promise<MeetingRecord[]> {
  const lines = (await fetchText(`meetings/root-${region}.ndjson.gz`)).split('\n')
  return lines.flatMap((line) => {
    const row = line ? parse(line) : null
    if (!isRecord(row)) return []
    const own = String(row.source_id ?? row.id_bigint ?? '')
    const read = readRow({ ...row, id_bigint: `r${region}-${own}` })
    if (!own || !read) return []
    const lat = Number(row.latitude), lng = Number(row.longitude)
    const at = lat && lng && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? ([lat, lng] as const) : null
    const area = areaOf(row, region, at)
    // Letters mean different things from one country to the next, so only the shared names say what kind it is.
    const formatKeys = String(row.format_shared_id_list ?? '').split(',').flatMap((id) => kinds.get(id.trim()) ?? [])
    const timeZone = read.format === 'online' ? read.timeZone : zoneOf(read.timeZone, area, at)
    const listedBy = typeof row.service_body_name === 'string' ? row.service_body_name.trim() || undefined : undefined
    return [{ ...read, area, timeZone, listedBy, formatKeys: [...new Set(formatKeys)] }]
  })
}

/** Every meeting the regions list. One missing region fails the load: half a list would look like a whole one. */
export async function loadRegions(regions: readonly RegionId[]): Promise<MeetingRecord[]> {
  const formats = fetchText('formats.json.gz').then((text) => {
    const rows = parse(text)
    if (!Array.isArray(rows)) throw new Error('The meeting formats came back unreadable.')
    return new Map(rows.filter(isRecord).flatMap((row) => {
      const key = WORLD_KEYS[String(row.world_id ?? '')]
      return key ? [[String(row.id), key] as const] : []
    }))
  })
  const lists = await Promise.all(regions.map(async (region) => loadRegion(region, await formats)))
  return lists.flat()
}
