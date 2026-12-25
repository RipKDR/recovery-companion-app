// NA Australia's meeting list, which the app loads by itself. Checks answer it with invented meetings and never reach it.
export const NA_LIST = 'https://www.na.org.au/main_server/client_interface/json/'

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

/**
 * Answers the list for a browser context. Call it after the context's own catch-all route: the newest route is asked first.
 * `mode.is` can be set to 'down' to have the list not answer. Returns every request made to it.
 */
export async function serveNaList(context, rows = NA_MEETINGS, mode = { is: 'ok' }) {
  const asked = []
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
