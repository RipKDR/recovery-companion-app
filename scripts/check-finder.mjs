// Meeting finder: search, filters, links and states. Synthetic BMLT and geolocation only; every other origin is blocked.
import assert from 'node:assert/strict'
import {mkdirSync, readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {preview} from 'vite'
import {AA_FINDER_URL, NA_AUSTRALIA_LIST, NA_AUSTRALIA_MEETINGS} from '../src/components/meetings/meeting-utils.ts'

const req=createRequire(import.meta.url)
const {chromium}=req(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const axeSource=req.resolve('axe-core/axe.min.js')
const vercel=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'))
const headers=Object.fromEntries(vercel.headers.flatMap(entry=>entry.headers.map(header=>[header.key,header.value])))
const out=process.env.RC_SCREENSHOTS
if(out) mkdirSync(out,{recursive:true})

const browser=await chromium.launch({channel:process.env.RC_BROWSER||'chrome',args:['--disable-background-networking']})
const server=await preview({preview:{host:'127.0.0.1',port:0,headers}})
const base=server.resolvedUrls.local[0]
assert.equal(new URL(base).hostname,'127.0.0.1')
const LIST='https://bmlt.fixture.invalid/main_server'
const NOW='2026-12-23T18:45:00+11:00' // Wednesday
const requests=[], external=[]
let mode='ok', release=()=>{}

// Format ids 7 and 8 sit on in-person rows on purpose: on real lists they mean something else on every server.
const row=(id,name,weekday,start,more={})=>({
  id_bigint:String(id),meeting_name:name,weekday_tinyint:String(weekday),start_time:start,time_zone:'',venue_type:'1',formats:'O',
  format_shared_id_list:'7,8',latitude:'-37.767',longitude:'144.96',location_text:'Sample Hall',location_info:'',location_street:'1 Sample Street',
  location_municipality:'Brunswick',location_province:'VIC',location_postal_code_1:'3056',location_nation:'AU',
  virtual_meeting_link:'',phone_meeting_number:'',virtual_meeting_additional_info:'',comments:'',...more,
})
const PHONE=['+61 2 5550 0123','1234567890#','#','00000# Australia'].join(',,')
const ROWS=[
  row(201,'Wednesday Steps',4,'19:30:00',{formats:'O,St,WC,CS',location_info:'Side door, up the stairs',virtual_meeting_link:'https://video.fixture.invalid/old'}),
  row(202,'Thursday Morning Women of the Inner North Sharing Together',5,'10:00:00',{formats:'W,C,BT',location_municipality:'Brunswick East',location_postal_code_1:'3057',latitude:'-37.775',longitude:'144.975'}),
  row(203,'Late Night Online',4,'20:00:00',{venue_type:'2',formats:'O,D,VM',time_zone:'Australia/Perth',location_municipality:'Perth',location_province:'WA',location_postal_code_1:'6000',latitude:'-31.95',longitude:'115.86',
    virtual_meeting_link:'https://video.fixture.invalid/j/1',phone_meeting_number:PHONE,virtual_meeting_additional_info:'Meeting ID: 123 456 7890'}),
  row(204,'Lunch in the Room or Online',5,'13:00:00',{venue_type:'3',formats:'O,D,HY',virtual_meeting_link:'javascript:alert(document.domain)',phone_meeting_number:'Nil'}),
  row(205,'Friday Early Online',6,'09:00:00',{venue_type:undefined,formats:'C,VM,JT',location_municipality:'Hobart',location_province:'TAS',location_postal_code_1:'7000',virtual_meeting_link:'data:text/html,<b>x</b>'}),
  row(206,'Saturday Breakfast',7,'08:00:00',{formats:'O,TC,ZZ',location_municipality:'Craigieburn',location_postal_code_1:'3064',latitude:'-37.6',longitude:'144.94'}),
  row(207,'Riverside Friday',6,'19:00:00',{formats:'O,Sp',location_street:'967 Brunswick Street',location_municipality:'New Farm',location_province:'QLD',location_postal_code_1:'4005',latitude:'-27.46',longitude:'153.04'}),
  row(208,'Sunday Night Online',1,'21:00:00',{venue_type:'2',formats:'O,D,VM',time_zone:'Australia/Melbourne',location_municipality:'Melbourne',location_postal_code_1:'3000',virtual_meeting_link:'http://video.fixture.invalid/j/2'}),
  row(209,'Bayside Monday',2,'18:00:00',{formats:'O,D',location_municipality:'Geelong',location_postal_code_1:'3220',latitude:'-38.15',longitude:'144.36'}),
]
const pick=(...ids)=>ROWS.filter(({id_bigint})=>ids.includes(Number(id_bigint)))
function answer(query){
  const words=query.get('SearchString')
  if(query.get('meeting_key')==='location_postal_code_1') return ROWS.filter(r=>r.location_postal_code_1===query.get('meeting_key_value'))
  if(words==='Brunswick') return pick(201,202,204,207) // the server matches street names too
  if(words==='Harbourside') return pick(207)
  if(words==='Slowtown') return pick(206)
  if(words==='Everywhere') return Array.from({length:300},(_,i)=>row(1000+i,`Everywhere ${i}`,(i%7)+1,'10:00:00'))
  if(words) return []
  if(query.getAll('venue_types[]').join()==='2,3') return pick(203,204,205,208)
  if(query.has('lat_val')) return Number(query.get('geo_width_km'))>=100?pick(201,202,204,206,208,209):pick(201,202,204,206,208)
  return ROWS // what a server does with names it does not know: everything
}

/** Reads what the app saved, or puts it back changed. Runs in the page. */
const store=async value=>{
  const db=await new Promise((ok,no)=>{const r=indexedDB.open('keyval-store');r.onsuccess=()=>ok(r.result);r.onerror=no})
  try{return await new Promise((ok,no)=>{
    const tx=db.transaction('keyval','readwrite'), saved=tx.objectStore('keyval'), key='recovery-companion-storage'
    if(value) saved.put(JSON.stringify(value),key)
    const get=saved.get(key)
    tx.oncomplete=()=>ok(JSON.parse(get.result));tx.onerror=no
  })}finally{db.close()}
}

async function open({onboard=true,list=LIST,path='meetings?tab=finder',ready='meetings-find',geo='grant',colorScheme='dark'}={}){
  const context=await browser.newContext({viewport:{width:360,height:740},timezoneId:'Australia/Melbourne',reducedMotion:'reduce',isMobile:true,hasTouch:true,colorScheme,serviceWorkers:'block'})
  context.setDefaultTimeout(9000)
  await context.addInitScript({path:axeSource})
  await context.addInitScript(({geo})=>{
    window.__geo=0;window.__csp=[]
    document.addEventListener('securitypolicyviolation',event=>window.__csp.push(event.violatedDirective))
    // No test may dial, whatever it clicks.
    document.addEventListener('click',event=>{if(event.target.closest?.('a[href^="tel:"],a[href^="sms:"]'))event.preventDefault()},true)
    navigator.geolocation.getCurrentPosition=(ok,fail)=>{
      window.__geo++
      setTimeout(()=>geo==='grant'?ok({coords:{latitude:-37.8136,longitude:144.9631,accuracy:40},timestamp:Date.now()}):fail({code:1,PERMISSION_DENIED:1,TIMEOUT:3}),15)
    }
  },{geo})
  await context.route('**/*',async route=>{
    const r=route.request(), url=new URL(r.url())
    if(url.origin===new URL(base).origin && !url.pathname.startsWith('/api/')) return route.continue()
    if(r.url().startsWith(`${list}/client_interface/json/`)){
      const cors={'Access-Control-Allow-Origin':'*','Content-Type':'application/json'}
      requests.push(url.searchParams)
      if(mode==='503') return route.fulfill({status:503,headers:cors,body:'{}'})
      if(mode==='404') return route.fulfill({status:404,headers:cors,body:'{}'})
      if(mode==='malformed') return route.fulfill({status:200,headers:cors,body:'<html>not a list</html>'})
      if(url.searchParams.get('SearchString')==='Slowtown') await new Promise(done=>{release=done})
      return route.fulfill({status:200,headers:cors,body:JSON.stringify(answer(url.searchParams))}).catch(()=>{})
    }
    external.push(r.url())
    return route.abort()
  })
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.clock.install({time:new Date(NOW)})
  const id=key=>page.getByTestId(key)
  const db=async change=>{
    const value=await page.evaluate(store,null)
    if(change){change(value.state);await page.evaluate(store,value)}
    return value.state
  }
  const until=async(check,what)=>{
    for(let i=0;i<80;i++){if(await check())return;await new Promise(done=>setTimeout(done,100))}
    assert.fail(what)
  }
  const shown=()=>page.locator('[data-testid^="meeting-result-"]').evaluateAll(all=>all.map(el=>Number(el.dataset.testid.replace('meeting-result-bmlt_',''))).sort())
  const expect=async(ids,what)=>{await until(async()=>JSON.stringify(await shown())===JSON.stringify(ids),`${what}: expected ${ids}`).catch(async error=>{error.message+=` but saw ${await shown()}`;throw error})}
  const search=async words=>{await id('input-meeting-search').fill(words);await id('input-meeting-search').press('Enter')}
  const geoCalls=()=>page.evaluate(()=>window.__geo)
  await page.goto(base+(onboard?'':path))
  if(onboard){
    await id('input-name').fill('Test')
    await id('input-clean-date').fill('2024-01-01')
    for(const key of ['button-continue-step-1','button-continue-step-2','button-finish-onboarding']) await id(key).click()
    await id('nav-home').waitFor()
    await until(async()=>(await db('')).onboardingComplete,'onboarding saved')
    if(list===LIST){
      // Written while no page holds the store, so nothing saves over it.
      await page.goto(base+'privacy.html')
      await db(state=>{state.bmltApiRoot=LIST})
    }
    await page.goto(base+path)
  }
  await id(ready).waitFor()
  return {context,page,id,db,until,shown,expect,search,geoCalls,errors}
}
const close=async({context,errors,page})=>{assert.deepEqual(errors,[]);assert.deepEqual(await page.evaluate(()=>window.__csp),[]);await context.close()}

try{
  // Text search, without a position.
  const a=await open()
  const {id,page,expect,search}=a
  assert.equal(requests.length,0,'opening the finder asks the list for nothing')
  await id('input-meeting-search').fill('Brun')
  await page.waitForTimeout(200)
  assert.equal(requests.length,0,'typing sends nothing')
  await search('Brunswick')
  await expect([201,202,204],'text search')
  assert.equal(requests.length,1)
  assert.equal(requests[0].get('SearchString'),'Brunswick')
  assert.equal(requests[0].get('page_size'),'300')
  assert.match(requests[0].get('data_field_key'),/venue_type,formats/)
  for(const key of ['lat_val','long_val','geo_width_km','geo_lat','geo_lng','geo_width','formats[]']) assert.equal(requests[0].get(key),null,`${key} sent with a text search`)
  assert.equal(await a.geoCalls(),0)
  assert.equal((await a.db()).meetingCache.location,undefined)
  assert.doesNotMatch(JSON.stringify((await a.db()).meetingCache),/"SearchString"|"words"/,'the words searched are not kept')
  assert.match(await id('meeting-result-bmlt_201').innerText(),/Brunswick · Open meeting · Steps/)
  assert.match(await id('meeting-result-bmlt_202').innerText(),/Brunswick East · Women · Closed meeting$/,'at most two kinds')
  assert.match(await id('meeting-result-bmlt_204').innerText(),/Brunswick or online/)
  console.log('PASS text search sends SearchString once, no coordinates, no location prompt; a street in another state gives way to the suburb')
  await search('Harbourside')
  await expect([207],'what the server matched is kept when no name or suburb does')
  await search('3056')
  await expect([201,204],'postcode')
  assert.equal(requests.at(-1).get('meeting_key_value'),'3056')
  assert.equal(requests.at(-1).get('SearchString'),null)
  console.log('PASS postcode is asked for by field; other server matches are kept')

  // A slow reply to an earlier search never lands on a later one.
  await search('Slowtown')
  await a.until(()=>requests.at(-1).get('SearchString')==='Slowtown','slow search sent')
  await search('Brunswick')
  await expect([201,202,204],'newer search')
  release()
  await page.waitForTimeout(300)
  assert.deepEqual(await a.shown(),[201,202,204],'stale reply replaced a newer one')
  console.log('PASS an older reply is dropped when a newer search starts')

  // Favourite and reminder survive a search that does not return them.
  await id('button-star-bmlt_202').click()
  await search('Harbourside')
  await expect([207],'next search')
  await a.until(async()=>(await a.db()).meetingCache.meetings.some(m=>m.id==='bmlt_202'&&m.isFavorite),'favourite kept')
  await id('saved-meeting-bmlt_202').waitFor()
  console.log('PASS a starred meeting survives a new search')

  // No match keeps the saved list; a widening is offered.
  await search('Nowhereville')
  await id('finder-empty').filter({hasText:/No meetings match “Nowhereville”.*nearby suburb/}).waitFor()
  assert.deepEqual(await a.shown(),[])
  await id('button-clear-search').click()
  await expect([207],'saved list after a search with no match')
  console.log('PASS a search with no match says what was searched and keeps the saved list')

  // Near me: one tap, one position, the right parameters.
  let before=requests.length
  await id('button-use-location').click()
  await expect([201,202,204,206,208],'near me')
  assert.equal(await a.geoCalls(),1)
  assert.equal(requests.length,before+1)
  const near=requests.at(-1)
  assert.deepEqual([near.get('lat_val'),near.get('long_val'),near.get('geo_width_km')],['-37.8136','144.9631','25'])
  for(const key of ['geo_lat','geo_lng','geo_width','SearchString']) assert.equal(near.get(key),null)
  await a.until(async()=>(await a.db()).meetingCache.location?.lat===-37.81,'position rounded in the cache')
  assert.doesNotMatch(JSON.stringify(await a.db()),/-37\.8136|144\.9631/,'exact position saved')
  assert.match(await id('meeting-result-bmlt_201').innerText(),/Brunswick · 5\.2 km/)
  console.log('PASS near me sends lat_val, long_val and geo_width_km once per tap; only a rounded point is saved')

  // Venue type decides how a meeting is held; format ids 7 and 8 are on every row and mean nothing.
  before=requests.length
  await id('button-search-online').click()
  await expect([203,204,205,208],'online list')
  assert.deepEqual(requests.at(-1).getAll('venue_types[]'),['2','3'])
  assert.equal(requests.at(-1).get('lat_val'),null)
  const formats=Object.fromEntries((await a.db()).meetingCache.meetings.map(m=>[m.id.slice(5),m.format]))
  assert.deepEqual(formats,{202:'in-person',203:'online',204:'hybrid',205:'online',208:'online'})
  assert.match(await id('meeting-result-bmlt_203').innerText(),/Online · Perth time · Open meeting · Discussion/)
  assert.doesNotMatch(await id('meeting-result-bmlt_208').innerText(),/time/,'same clock needs no note')
  console.log('PASS venue_type, then VM and HY keys, set in person, online or hybrid; another clock is named')

  // Links and dialling.
  const sheet=id('meeting-sheet')
  const openRow=async key=>{await id(`meeting-result-bmlt_${key}`).click();await sheet.waitFor()}
  const shut=async()=>{await page.keyboard.press('Escape');await sheet.waitFor({state:'hidden'})}
  await openRow(203)
  assert.equal(await id('meeting-join-online').getAttribute('href'),'https://video.fixture.invalid/j/1')
  assert.equal(await id('meeting-join-online').getAttribute('rel'),'noopener noreferrer')
  assert.equal(await id('meeting-dial-in').getAttribute('href'),'tel:'+PHONE.split(',')[0].replaceAll(' ',''))
  assert.ok((await id('meeting-dial-in').innerText()).includes(`${PHONE.split(',')[0]}, then key in 1234567890# and 00000#`))
  assert.equal(await id('meeting-directions').count(),0,'directions to an online meeting')
  assert.match(await sheet.innerText(),/Today at 8:00 PM Perth time/)
  await shut()
  for(const key of [204,205]){
    await openRow(key)
    assert.equal(await id('meeting-join-online').count(),0,`unsafe link on ${key}`)
    assert.equal(await id('meeting-dial-in').count(),0)
    await shut()
  }
  await openRow(208)
  assert.equal(await id('meeting-join-online').getAttribute('href'),'https://video.fixture.invalid/j/2')
  await shut()
  assert.equal(await page.locator('a[href^="javascript:"],a[href^="data:"]').count(),0)
  await id('button-use-location').or(id('button-search-meetings')).click()
  await expect([201,202,204,206,208],'near me again')
  assert.equal(await a.geoCalls(),1,'searching again asked for location again')
  await openRow(201)
  assert.equal(await id('meeting-join-online').count(),0,'an old video link on an in-person meeting')
  assert.match(await sheet.innerText(),/NA · In person · Open meeting · Steps · Wheelchair access/)
  assert.match(await sheet.innerText(),/Side door, up the stairs/)
  assert.match(await id('meeting-directions').getAttribute('href'),/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=-37\.767,144\.96$/)
  await shut()
  assert.match(await id('meeting-result-bmlt_206').innerText(),/Venue closed for now · Craigieburn/)
  await openRow(206)
  await id('meeting-closed-note').waitFor()
  assert.doesNotMatch(await sheet.innerText(),/ZZ/)
  await shut()
  console.log('PASS only https links open, dial-in rings the number alone, in-person and closed venues say so')

  // Every filter, local and instant.
  before=requests.length
  await id('button-filters').click()
  const filter=async(key,ids,words)=>{
    await id(key).click();await expect(ids,key)
    assert.match(await id('text-active-filters').innerText(),words)
  }
  await filter('filter-day-3',[201],/^Showing only Wednesday$/)
  await filter('filter-day-4',[201,202,204],/Wednesday or Thursday/)
  await id('filter-day-any').click();await expect([201,202,204,206,208],'any day')
  assert.equal(await id('text-active-filters').count(),0)
  await filter('filter-time-morning',[202,206],/morning/)
  await filter('filter-time-afternoon',[204],/afternoon/)
  await filter('filter-time-evening',[201,208],/evening/)
  await filter('filter-format-online',[208],/evening, online/)
  await id('button-clear-filters').click();await expect([201,202,204,206,208],'cleared')
  await filter('filter-format-in-person',[201,202,206],/in person/)
  await filter('filter-format-hybrid',[201,202,204,206],/in person or hybrid/)
  await id('button-clear-filters').click()
  assert.equal(await id('filter-kind-speaker').count(),0,'a kind nobody here has')
  await filter('filter-kind-women',[202],/Women/)
  await filter('filter-kind-steps',[201,202],/Women or Steps/)
  await id('button-clear-filters').click()
  await filter('filter-starts-soon',[201],/starting soon/)
  await id('button-clear-filters').click()
  await filter('radius-5',[202,208],/within 5 km/)
  await id('button-clear-filters').click();await expect([201,202,204,206,208],'all back')
  assert.equal(requests.length,before,'a filter asked the server')
  await id('radius-100').click();await expect([201,202,204,206,208,209],'wider')
  assert.equal(requests.at(-1).get('geo_width_km'),'100')
  assert.equal(requests.length,before+1)
  assert.equal(await a.geoCalls(),1)
  await id('filter-time-morning').click();await id('filter-day-1').click()
  await id('finder-empty').filter({hasText:/No meetings here match Monday, morning\. Clear the filters/}).waitFor()
  await a.until(async()=>(await a.db()).meetingSearchFilters.dayOfWeek?.[0]===1,'filters saved')
  await page.goto(base+'meetings')
  await id('text-active-filters').filter({hasText:'Monday, morning'}).waitFor()
  await id('button-clear-filters').click();await expect([201,202,204,206,208,209],'cleared after a reload')
  console.log('PASS day, time, how, kind, distance and starting soon filter locally, are named in words, persist and clear')

  before=requests.length
  await id('button-filters').click()
  await id('filter-program-AA').click()
  await id('finder-empty').filter({hasText:/holds NA meetings only/}).waitFor()
  assert.deepEqual(await a.shown(),[])
  assert.equal(await id('button-aa-meeting-guide').getAttribute('href'),AA_FINDER_URL)
  assert.ok(await id('button-search-online').isDisabled())
  await search('Brunswick')
  await page.waitForTimeout(200)
  assert.equal(requests.length,before,'AA must not search an NA list')
  await id('button-clear-filters').click()
  await id('button-clear-search').click()
  console.log('PASS choosing AA says the list is NA only, offers the AA finder and sends nothing')

  await search('Everywhere')
  await id('meeting-cache-age').filter({hasText:/part of it is missing/}).waitFor()
  await search('Brunswick');await expect([201,202,204],'back to Brunswick')
  assert.doesNotMatch(await id('meeting-cache-age').innerText(),/missing/)
  console.log('PASS a reply cut at 300 rows says so')

  // Server trouble keeps saved results and asks no more than it should.
  for(const [bad,text,ids] of [['503',/Couldn't refresh the meeting list\. Showing your last saved results/,[201,202,204]],['404',/Couldn't refresh/,[201,202,204]],['malformed',/Couldn't refresh/,[201,202,204]]]){
    mode=bad;before=requests.length
    await id('button-clear-search').click()
    await id('button-search-online').click()
    await id('finder-error').filter({hasText:text}).waitFor()
    await expect(ids,bad)
    assert.equal(requests.length,before+1,`${bad} was retried`)
    assert.equal(await id('link-finder-na-map').getAttribute('href'),NA_AUSTRALIA_MEETINGS.url)
    assert.equal(await id('button-aa-meeting-guide').count(),1)
    await id('input-meeting-search').fill('x')
  }
  mode='ok'
  console.log('PASS 503, 404 and malformed replies keep saved results, are not retried, and leave the map and AA finder')

  // Offline: the saved list still searches and filters, with its age.
  await id('button-clear-search').click()
  before=requests.length
  await page.clock.fastForward('02:00:00')
  await a.context.setOffline(true)
  await id('meeting-cache-age').filter({hasText:/Offline\. Checked 2 h ago\. Check times before you travel/}).waitFor()
  await id('input-meeting-search').fill('brunswick east');await expect([202],'offline typing')
  await id('input-meeting-search').fill('women');await expect([202],'offline name')
  await id('input-meeting-search').press('Enter')
  await id('finder-error').filter({hasText:/You're offline/}).waitFor()
  await expect([202],'offline submit')
  await id('input-meeting-search').fill('zzz')
  await id('finder-empty').filter({hasText:/Nothing saved on this phone matches “zzz”\. Your meeting list needs a connection/}).waitFor()
  await id('button-clear-search').click()
  if(!await id('finder-filters').count()) await id('button-filters').click()
  await id('filter-format-hybrid').click();await expect([204],'offline filter')
  await id('button-clear-filters').click()
  assert.equal(requests.length,before)
  await a.context.setOffline(false)
  console.log('PASS offline, the saved list searches and filters with its age, and nothing is sent')

  // Results saved by the last version: no formatKeys, no timeZone, seconds in the time.
  await page.goto(base+'privacy.html')
  await a.db(state=>{for(const m of state.meetingCache.meetings){delete m.formatKeys;delete m.timeZone;m.type='other';m.time+=':00'}})
  await page.goto(base+'meetings?tab=finder')
  await expect([201,202,204],'an older cache')
  assert.match(await id('meeting-result-bmlt_201').innerText(),/Brunswick/)
  await id('meeting-result-bmlt_201').click();await sheet.waitFor()
  console.log('PASS results saved by the last version still show and open')
  await close(a)

  // Location refused still leaves a search.
  const denied=await open({geo:'denied'})
  await denied.id('button-use-location').click()
  await denied.id('finder-error').filter({hasText:/Location was not shared.*suburb or postcode/}).waitFor()
  await denied.search('Brunswick');await denied.expect([201,202,204],'search after a refusal')
  assert.equal(await denied.geoCalls(),1)
  await close(denied)
  console.log('PASS a refused location points to the search field, which still works')

  // NA Australia's list: one tap to choose, nothing sent until a search.
  const preset=await open({list:NA_AUSTRALIA_LIST})
  requests.length=0
  assert.equal(await preset.id('input-meeting-search').count(),0)
  assert.equal(await preset.id('link-finder-na-map').count(),1)
  assert.equal(await preset.id('button-setup-meeting-search').count(),1)
  assert.equal((await preset.db()).bmltApiRoot,undefined,'a list was set without being chosen')
  assert.match(await preset.id('button-use-na-australia').innerText(),/www\.na\.org\.au.*Nothing is sent until you search/)
  await preset.id('button-use-na-australia').click()
  await preset.id('input-meeting-search').waitFor()
  assert.equal(await preset.page.evaluate(()=>document.activeElement?.dataset.testid),'input-meeting-search')
  await preset.until(async()=>(await preset.db()).bmltApiRoot===NA_AUSTRALIA_LIST,'preset saved')
  await preset.page.waitForTimeout(300)
  assert.equal(requests.length,0,'choosing a list sent something')
  assert.equal(await preset.geoCalls(),0)
  await preset.search('Brunswick');await preset.expect([201,202,204],'preset search')
  assert.equal(requests.length,1)
  await close(preset)
  requests.length=0
  const settings=await open({list:NA_AUSTRALIA_LIST,path:'settings?section=meeting-search',ready:'settings-meeting-search'})
  await settings.id('button-use-na-australia').click()
  await settings.until(async()=>(await settings.db()).bmltApiRoot===NA_AUSTRALIA_LIST,'preset saved from Settings')
  assert.equal(await settings.id('button-use-na-australia').count(),0)
  assert.equal(await settings.id('input-bmlt-api-root').inputValue(),NA_AUSTRALIA_LIST)
  assert.equal(requests.length,0)
  await close(settings)
  console.log('PASS the NA Australia choice saves the list and sends nothing until a search')

  // Home leads to the finder, even with saved meetings above it.
  const home=await open({path:'',ready:'home-find-meeting'})
  await home.page.goto(base+'privacy.html')
  await home.db(state=>{state.meetings=[1,2,3,4,5,6].map(n=>({id:`kept${n}`,date:'',name:`Kept ${n}`,dayOfWeek:1,time:'10:00',format:'in-person',program:'NA',isFavorite:true}))})
  await home.page.goto(base)
  for(const visit of [1,2]){
    await home.id('home-find-meeting').click()
    await home.id('meetings-find').waitFor()
    await home.until(()=>home.id('meetings-find').evaluate(el=>Math.abs(el.getBoundingClientRect().top)<60),`visit ${visit}: the finder is not at the top`)
    await home.id('nav-home').click()
    await home.id('home-find-meeting').waitFor()
  }
  await close(home)
  console.log('PASS Home opens at the finder')

  requests.length=0
  const guest=await open({onboard:false,path:'meetings',ready:'guest-meetings'})
  assert.equal(await guest.geoCalls(),0)
  assert.equal(await guest.id('input-meeting-search').count(),0)
  await close(guest)
  assert.equal(requests.length,0)
  console.log('PASS guest meetings ask no list and no location')

  // How it looks: both themes, three phones and one on its side, then text at twice the size.
  let looks=0
  for(const theme of ['dark','light']){
    const v=await open({colorScheme:theme}), bare=await open({list:NA_AUSTRALIA_LIST,colorScheme:theme})
    for(const [width,height] of [[320,680],[360,740],[390,844],[740,360]]){
      const look=async(c,name)=>{
        await c.page.evaluate(light=>document.documentElement.classList.toggle('light',light),theme==='light')
        await c.page.waitForTimeout(150)
        const report=await c.page.evaluate(async()=>{
          const audit=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
          const low=[...document.querySelectorAll('[data-testid=meetings-find] :is(a,button,input),[data-testid=meeting-sheet] :is(a,button,input)')]
            .filter(el=>el.getClientRects().length).map(el=>[el.dataset.testid,Math.round(el.getBoundingClientRect().height*10)/10]).filter(([,tall])=>tall<44)
          return {overflow:document.documentElement.scrollWidth-innerWidth,low,axe:audit.violations.map(({id,nodes})=>[id,nodes.map(n=>n.html.slice(0,160))])}
        })
        assert.deepEqual(report,{overflow:0,low:[],axe:[]},`${theme} ${width} ${name}`)
        looks++
        if(out) await c.page.screenshot({path:resolve(out,`${theme}-${width}-${name}.png`),animations:'disabled',fullPage:name==='filters'})
      }
      const top=c=>c.id('meetings-find').evaluate(el=>el.scrollIntoView())
      await bare.page.setViewportSize({width,height});await top(bare);await look(bare,'unconfigured')
      await v.page.setViewportSize({width,height});await v.page.goto(base+'meetings?tab=finder')
      await v.id('meetings-find').waitFor()
      if(width===320) await look(v,'configured')
      await v.id('button-use-location').click();await v.expect([201,202,204,206,208],'near me');await top(v);await look(v,'results')
      await v.id('meeting-result-bmlt_201').evaluate(el=>el.scrollIntoView());await look(v,'results-list')
      await v.id('button-filters').click();await v.id('filter-day-3').click();await v.id('filter-day-4').click();await v.id('filter-time-evening').click();await top(v);await look(v,'filters')
      await v.id('filter-time-morning').click();await v.id('filter-format-online').click();await v.id('button-filters').click();await top(v);await look(v,'filtered-empty')
      await v.id('button-clear-filters').click();await v.search('Nowhereville');await v.id('finder-empty').waitFor();await top(v);await look(v,'no-match')
      await v.id('button-search-online').click();await v.expect([203,204,205,208],'online')
      await v.id('meeting-result-bmlt_203').click();await v.id('meeting-sheet').waitFor();await look(v,'sheet-online')
      await v.page.keyboard.press('Escape');await v.id('meeting-sheet').waitFor({state:'hidden'})
      if(width!==740){
        await v.page.evaluate(()=>{document.documentElement.style.fontSize='200%'})
        await v.id('button-filters').click();await top(v);await look(v,'large-text')
      }
    }
    await close(v);await close(bare)
  }
  console.log(`PASS ${looks} views: axe WCAG A/AA zero, no sideways scroll, every finder control at least 44px, text at 200%`)
  assert.deepEqual(external,[])
  console.log('PASS no request left for anywhere but the chosen meeting list')
}finally{await browser.close();server.httpServer.close()}
