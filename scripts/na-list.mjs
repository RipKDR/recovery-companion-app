// NA's public meeting lists, which the app loads by itself. Checks answer them with invented meetings and never reach them.
import { gzipSync } from 'node:zlib'

export const NA_LIST = 'https://www.na.org.au/main_server/client_interface/json/'

const ONLINE_LIST = 'https://bmlt.virtual-na.org/main_server/client_interface/json/'
const EXPORT = 'https://cdn.aws.bmlt.app/aggregator/'

const HALLS = [
  ['Brunswick', '3056', -37.767, 144.96, 'VIC'], ['Footscray', '3011', -37.8, 144.9, 'VIC'], ['Geelong', '3220', -38.15, 144.36, 'Victoria'],
  ['Preston', '3072', -37.745, 145.0, 'VIC'], ['St Kilda', '3182', -37.864, 144.982, 'VIC'], ['Newtown', '2042', -33.898, 151.178, 'NSW'],
  ['New Farm', '4005', -27.468, 153.046, 'QLD'], ['Fremantle', '6160', -32.056, 115.747, 'WA'],
]
const NAMES = ['Back Room', 'Keep It Simple', 'Second Cup', 'Side Door', 'Late Bus', 'Clean Slate', 'Broken Biscuits', 'Early Kettle']
const STARTS = ['07:00:00', '10:00:00', '12:30:00', '18:00:00', '19:00:00', '19:30:00', '20:00:00', '20:30:00']

export const naRow = (id, name, weekday, start, more = {}) => ({
  id_bigint: String(id), meeting_name: name, weekday_tinyint: String(weekday), start_time: start, duration_time: '01:30:00', time_zone: '',
  venue_type: '1', formats: 'O', format_shared_id_list: '', latitude: '-37.767', longitude: '144.96', location_text: 'Sample Hall',
  location_info: '', location_street: '1 Sample Street', location_municipality: 'Brunswick', location_province: 'VIC',
  location_postal_code_1: '3056', location_nation: 'AU', virtual_meeting_link: '', phone_meeting_number: '',
  virtual_meeting_additional_info: '', comments: '', ...more,
})

/** Every hall, every day, at a different time each day, and one online meeting a night. */
export const NA_MEETINGS = [1, 2, 3, 4, 5, 6, 7].flatMap((weekday) => [
  ...HALLS.map(([town, postcode, latitude, longitude, province], index) =>
    naRow(5000 + weekday * 100 + index, `${NAMES[index]} ${town}`, weekday, STARTS[(index + weekday) % STARTS.length], {
      location_municipality: town, location_postal_code_1: postcode, latitude: String(latitude), longitude: String(longitude),
      location_province: province, formats: index % 3 === 0 ? 'O,BT' : index % 3 === 1 ? 'C,St' : 'O,W',
    })),
  naRow(5000 + weekday * 100 + 50, 'Anywhere Online', weekday, '21:00:00', {
    venue_type: '2', formats: 'O,VM', time_zone: 'Australia/Melbourne', virtual_meeting_link: 'https://video.fixture.invalid/j/9',
  }),
])

/** The aggregator's formats, by the number each region's rows use, and the name every region shares. */
const FORMATS = [['11', 'STEP'], ['12', 'OPEN'], ['13', 'W'], ['14', 'TC'], ['15', 'LANG']].map(([id, world_id]) => ({ id, world_id, key_string: 'X', lang: 'en' }))

let source = 0
const abroad = (region, name, weekday, start, town, province, latitude, longitude, more = {}) => naRow(++source, name, weekday, start, {
  source_id: source, root_server_id: region, service_body_name: `Sample Area ${region}`, formats: 'O,St,ZZ', format_shared_id_list: '11,12,15',
  location_municipality: town, location_province: province, location_postal_code_1: '00001', location_nation: '',
  latitude: String(latitude), longitude: String(longitude), ...more,
})
const everyDay = (row) => [1, 2, 3, 4, 5, 6, 7].map(row)

/** The aggregator's daily file for each region, by number. A region not here answers with an empty file. */
export const REGIONS = {
  38: everyDay((day) => [
    abroad(38, 'Desert Kettle', day, '19:00:00', 'Phoenix', 'AZ', 33.45, -112.07),
    abroad(38, 'River Bend', day, '19:30:00', 'Bullhead City', 'AZ', 35.09, -114.62),
    abroad(38, 'Wrong Clock', day, '20:00:00', 'Tucson', 'Arizona', 32.22, -110.97, { time_zone: 'Africa/El_Aaiun', format_shared_id_list: '13' }),
    abroad(38, 'Harbour Steps', day, '18:30:00', 'San Diego', 'CA', 32.72, -117.16),
    abroad(38, 'Shut Hall', day, '21:00:00', 'Phoenix', 'AZ', 33.45, -112.07, { format_shared_id_list: '14' }),
  ]).flat(),
  1: everyDay((day) => abroad(1, 'Lone Kettle', day, '20:00:00', 'Houston', 'TX', 29.76, -95.37)),
  30: everyDay((day) => abroad(30, 'Far West', day, '20:00:00', 'El Paso', 'Texas', 31.76, -106.48)),
  48: everyDay((day) => [
    abroad(48, 'Grupo Amostra', day, '19:00:00', 'São Paulo', 'São Paulo', -23.55, -46.63),
    abroad(48, 'Grupo Longe', day, '19:00:00', 'Goiânia', 'Goias', -16.68, -49.25),
  ]).flat(),
}

export const ONLINE_MEETINGS = everyDay((day) => [
  naRow(day * 10, 'Round the Clock', day, '19:15:00', { venue_type: '2', time_zone: 'America/New_York', virtual_meeting_link: 'https://video.fixture.invalid/j/1', location_nation: 'US', location_municipality: 'Virtual' }),
  // The same meeting NA Australia lists: shown once.
  naRow(day * 10 + 1, 'Anywhere Online', day, '21:00:00', { venue_type: '2', time_zone: 'Australia/Melbourne', virtual_meeting_link: 'https://video.fixture.invalid/j/9?pwd=1' }),
]).flat()

/**
 * Answers the lists for a browser context. Call it after the context's own catch-all route: the newest route is asked first.
 * `mode.is` can be set to 'down' to have the lists not answer. Returns every request made to NA Australia's, and under
 * `elsewhere` the address of every other list asked for.
 */
export async function serveNaList(context, rows = NA_MEETINGS, mode = { is: 'ok' }) {
  const asked = Object.assign([], { elsewhere: [] })
  const headers = { 'Access-Control-Allow-Origin': '*' }
  await context.route((url) => url.href.startsWith(ONLINE_LIST) || url.href.startsWith(EXPORT), (route) => {
    const target = route.request().url()
    asked.elsewhere.push(target)
    if (mode.is === 'down') return route.abort('connectionreset')
    if (target.startsWith(ONLINE_LIST)) return route.fulfill({ status: 200, headers, contentType: 'application/json', body: JSON.stringify(ONLINE_MEETINGS) })
    const region = /root-(\d+)\.ndjson\.gz$/.exec(target)?.[1]
    const body = region ? (REGIONS[region] ?? []).map((row) => JSON.stringify(row)).join('\n') : JSON.stringify(FORMATS)
    return route.fulfill({ status: 200, headers, contentType: 'application/gzip', body: gzipSync(body) })
  })
  await context.route((url) => url.href.startsWith(NA_LIST), (route) => {
    asked.push(new URL(route.request().url()).searchParams)
    if (mode.is === 'down') return route.abort('connectionreset')
    return route.fulfill({
      status: 200,
      headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' },
      body: JSON.stringify(rows),
    })
  })
  return asked
}
