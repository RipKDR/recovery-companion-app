// Synthetic BMLT and geolocation fixtures only; all network routes stay local/loopback.
import { serveNaList } from './na-list.mjs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {preview} from 'vite'
import {nextWeeklyStart, nextOccurrence, weeklyMinutes, dayLabel, AA_FINDER_URL, NA_AUSTRALIA_MEETINGS} from '../src/components/meetings/meeting-utils.ts'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const outNow=new Date(2026,11,23,23,30,0,0) // Wednesday 23:30 local
const thursday=4
assert.equal(nextWeeklyStart(thursday,'00:15',outNow)?.getDate(),24)
assert.equal(weeklyMinutes(thursday,'00:15',outNow),45)
assert.equal(nextOccurrence({id:'x',dayOfWeek:thursday,time:'00:15',name:'',program:'',format:'',isFavorite:false,reminderEnabled:false,reminderMinutesBefore:0},outNow).getDate(),24)
assert.equal(dayLabel(new Date(2026,11,24,0,15),outNow),'Tomorrow')
assert.equal(dayLabel(new Date(2026,11,23,23,59),outNow),'Today')
const dstNow=new Date(2026,9,3,23,0,0,0) // Saturday before Melbourne spring forward (Sun 4 Oct)
const dstNext=nextWeeklyStart(0,'02:30',dstNow)
assert.equal(dstNext?.getDate(),11) // nonexistent 02:30 is skipped, not shifted to 03:30
assert.equal(dstNext?.getHours(),2)
assert.equal(weeklyMinutes(999,'19:30',outNow),null)
console.log('PASS local weekly clock crosses midnight and skips the spring gap')

const browser=await chromium.launch({channel:process.env.RC_BROWSER||'chrome',args:['--disable-background-networking']})
const server=await preview({preview:{host:'127.0.0.1',port:0}})
const base=server.resolvedUrls.local[0]
assert.equal(new URL(base).hostname,'127.0.0.1')
const BMLT='https://bmlt.fixture.invalid/main_server/client_interface/json/'
const key='fixture-key-only'
let mode='ok'
const requests=[]
const external=[]
const templateRows=()=>{
  const day=Number(new Intl.DateTimeFormat('en-US',{weekday:'short',timeZone:'Australia/Melbourne'}).format(new Date()))
  const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
  const idx=days.indexOf(day)
  // In 'soon' mode the first meeting starts in 30 minutes, Melbourne time.
  const soon=new Date(Date.now()+30*60_000), melbourne=(options)=>new Intl.DateTimeFormat('en-US',{timeZone:'Australia/Melbourne',...options}).format(soon)
  const soonRow={weekday_tinyint:String(days.indexOf(melbourne({weekday:'short'}))+1),start_time:melbourne({hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}
  return [1,2,3].map((offset)=>({
    id_bigint:String(100+offset),meeting_name:`Synthetic Group ${offset}`,
    weekday_tinyint:String(((idx+offset)%7)+1),start_time:offset===1?'20:00:00':offset===2?'10:00':'09:00:00',
    latitude:'-37.81',longitude:'144.96',location_text:'Sample Hall',location_street:'1 Sample Street',
    location_municipality:'Sampletown',location_province:'VIC',location_postal_code_1:'3000',location_nation:'AU',
    venue_type:'1',formats:'O,D',format_shared_id_list:'7,8',comments:'Synthetic test fixture only',
    ...(mode==='soon'&&offset===1?soonRow:{})
  }))
}
async function runContext({geo='grant',onboard=true,path=''}={}){
  const context=await browser.newContext({viewport:{width:360,height:740},timezoneId:'Australia/Melbourne',reducedMotion:'reduce',isMobile:true,hasTouch:true})
  context.setDefaultTimeout(9000)
  await context.addInitScript(({geo})=>{
    document.addEventListener('click',event=>{if(event.target.closest?.('a[href^="tel:"],a[href^="sms:"]'))event.preventDefault()},true)
    window.__geo={calls:0,geo}
    navigator.geolocation.getCurrentPosition=(ok,fail,_opts)=>{
      window.__geo.calls++
      if(window.__geo.geo==='denied') return setTimeout(()=>fail({code:1,PERMISSION_DENIED:1,POSITION_UNAVAILABLE:2,TIMEOUT:3,message:''}),15)
      if(window.__geo.geo==='fail') return setTimeout(()=>fail({code:2,PERMISSION_DENIED:1,POSITION_UNAVAILABLE:2,TIMEOUT:3,message:''}),15)
      return setTimeout(()=>ok({coords:{latitude:-37.8136,longitude:144.9631,accuracy:40,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp:Date.now()}),15)
    }
  },{geo})
  await context.route('**/*', async route=>{
    const req=route.request(), u=new URL(req.url())
    if(u.origin===new URL(base).origin && !u.pathname.startsWith('/api/')) return route.continue()
    if(u.origin==='https://bmlt.fixture.invalid' && u.pathname.startsWith('/main_server/client_interface/json/')){
      if(req.method()==='OPTIONS') return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, OPTIONS'}})
      requests.push({url:req.url(),method:req.method(),headers:req.headers()})
      const headers={'Access-Control-Allow-Origin':'*','Content-Type':'application/json'}
      if(mode==='fail') return route.fulfill({status:503,headers:headers,body:'{}'})
      if(mode==='malformed') return route.fulfill({status:200,headers:headers,body:JSON.stringify({not:'an array'})})
      if(mode==='invalid-rows') return route.fulfill({status:200,headers:headers,body:JSON.stringify([{id_bigint:'',weekday_tinyint:'99',start_time:'bad'}])})
      if(mode==='empty') return route.fulfill({status:200,headers:headers,body:'[]'})
      return route.fulfill({status:200,headers:headers,body:JSON.stringify(templateRows())})
    }
    external.push(req.url())
    return route.abort()
  })
  await serveNaList(context)
  const page=await context.newPage()
  const pageErrors=[]
  page.on('pageerror',()=>pageErrors.push('page error'))
  const id=k=>page.getByTestId(k)
  await page.goto(base+path)
  if(onboard){
    await id('input-name').fill('Test')
    await id('input-clean-date').fill('2024-01-01')
    for(const k of ['button-continue-step-1','button-continue-step-2','button-finish-onboarding']) await id(k).click()
    await id('nav-home').waitFor()
  }
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:12000}).catch(()=>{})
  const state=async()=>page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('keyval-store');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(new Error('fixture database'))})
    try{return await new Promise((resolve,reject)=>{const r=db.transaction('keyval').objectStore('keyval').get('recovery-companion-storage');r.onsuccess=()=>resolve(JSON.parse(r.result).state);r.onerror=()=>reject(new Error('fixture state'))})}finally{db.close()}
  })
  const until = async (check, what) => {
    for (let i = 0; i < 100; i++) { if (await check()) return; await new Promise((resolve) => setTimeout(resolve, 100)) }
    assert.fail(what)
  }
  return {context,page,id,pageErrors,state,until}
}
async function finishSetup(page,id){
  await id('input-name').fill('Test')
  await id('input-clean-date').fill('2024-01-01')
  for(const k of ['button-continue-step-1','button-continue-step-2','button-finish-onboarding']) await id(k).click()
}
try {
  const a=await runContext({geo:'grant'})
  const {page,id,context}=a
  await page.goto(base+'meetings')
  await id('meetings-find').waitFor()
  assert.equal(await page.evaluate(()=>window.__geo.calls),0,'geolocation must not run on page load')
  assert.equal(await id('link-finder-na-map').getAttribute('href'),NA_AUSTRALIA_MEETINGS.url)
  assert.equal(await id('link-finder-na-map').getAttribute('target'),'_blank')
  assert.equal(await id('button-setup-meeting-search').count(),1)
  assert.equal(await id('button-finder-text').count(),1)
  console.log('PASS no configuration or location prompt before tapping; public NA map and text path available')
  await page.goto(base+'settings?section=meeting-search')
  await id('input-bmlt-api-root').fill('http://bmlt.fixture.invalid/main_server')
  await id('input-bmlt-api-key').fill(key)
  await id('button-save-bmlt-config').click()
  await id('text-bmlt-error').filter({hasText:/HTTPS/}).waitFor()
  assert.equal((await a.state()).bmltApiRoot,undefined)
  await id('input-bmlt-api-root').fill(BMLT.replace('/client_interface/json/',''))
  await id('button-save-bmlt-config').click()
  await id('button-save-bmlt-config').filter({hasText:'Saved'}).waitFor()
  await a.until(async()=> ((await a.state()).bmltApiRoot || '').startsWith('https://bmlt.fixture.invalid'), 'BMLT config persisted')
  console.log('PASS insecure list address refused; HTTPS address saved')
  await page.goto(base+'meetings')
  await id('button-use-location').waitFor()
  assert.equal(await page.evaluate(()=>window.__geo.calls),0)
  await id('button-use-location').click()
  await id('meeting-result-bmlt_101').waitFor()
  assert.equal(await page.evaluate(()=>window.__geo.calls),1)
  assert.equal(await page.locator('[data-testid^="meeting-result-"]').count(),3)
  assert.ok(await id('meeting-cache-age').innerText().then(t=>/Checked just now/.test(t)&&/Check times before you travel/.test(t)))
  const request=requests.at(-1)
  const query=new URL(request.url).searchParams
  assert.equal(query.get('lat_val'),'-37.81');assert.equal(query.get('long_val'),'144.96');assert.equal(query.get('geo_width_km'),'25');assert.equal(query.get('geo_lat'),null);assert.equal(query.get('geo_width'),null);assert.equal(query.get('key'),null);assert.equal(request.headers.authorization,`Bearer ${key}`)
  assert.ok(requests.every(r=>!r.url.includes(key)&&r.headers.authorization===`Bearer ${key}`))
  console.log('PASS one tap makes one location request; HTTPS header carries key, URL never does')
  const beforeFilter=requests.length
  await id('filter-starts-soon').click()
  await id('finder-empty').waitFor()
  assert.match(await id('finder-empty').innerText(),/starting soon/)
  assert.equal(requests.length,beforeFilter,'local annual filter should not call server')
  await id('filter-starts-soon').click()
  await id('meeting-result-bmlt_101').waitFor()
  await id('button-star-bmlt_101').click()
  assert.equal((await a.state()).meetingCache.meetings.find(m=>m.id==='bmlt_101').isFavorite,true)
  console.log('PASS starting-soon filters local results without search; star saved')
  await id('filter-starts-soon').click()
  await id('finder-empty').waitFor()
  mode='soon'
  await id('button-search-meetings').click()
  await id('meeting-result-bmlt_101').waitFor()
  assert.equal(await page.locator('[data-testid^="meeting-result-"]').count(),1)
  mode='ok'
  await page.waitForTimeout(500)
  await id('filter-starts-soon').click()
  await page.waitForTimeout(500)
  assert.equal(await page.locator('[data-testid^="meeting-result-"]').count(),3,'searching with starting-soon on dropped later meetings')
  console.log('PASS searching with starting-soon on keeps later meetings for when it is turned off')
  await page.goto(base+'privacy.html')
  await page.evaluate(async()=>{
    const db=await new Promise(resolve=>{const r=indexedDB.open('keyval-store');r.onsuccess=()=>resolve(r.result)})
    try{await new Promise((resolve,reject)=>{const tx=db.transaction('keyval','readwrite');const s=tx.objectStore('keyval');const r=s.get('recovery-companion-storage');r.onsuccess=()=>{const v=JSON.parse(r.result);for(const m of v.state.meetingCache.meetings)m.time+=':00';s.put(JSON.stringify(v),'recovery-companion-storage')};tx.oncomplete=resolve;tx.onerror=()=>reject(new Error('old times'))})}finally{db.close()}
  })
  await page.goto(base+'meetings')
  await id('button-use-location').or(id('button-search-meetings')).first().waitFor()
  await page.waitForTimeout(500)
  assert.equal(await page.locator('[data-testid^="meeting-result-"]').count(),3,'results saved with seconds in the time disappeared')
  console.log('PASS results saved by earlier versions with HH:mm:ss times still show')
  await id('button-use-location').or(id('button-search-meetings')).first().click()
  await id('button-search-meetings').waitFor()
  await id('meeting-result-bmlt_101').waitFor()
  for (const [bad, text] of [['fail','Showing your last saved results'],['malformed','Showing your last saved results'],['invalid-rows','Showing your last saved results']]) {
    mode=bad
    await id('button-search-meetings').click()
    await id('finder-error').filter({hasText:new RegExp(text)}).waitFor()
    assert.equal(await page.locator('[data-testid^="meeting-result-"]').count(),3)
    if (bad==='invalid-rows') assert.match(await id('finder-error').innerText(),/unusable data/)
  }
  console.log('PASS failed, malformed and unusable replies show errors while retaining earlier results')
  mode='empty'
  await id('button-search-meetings').click()
  await id('finder-empty').waitFor()
  assert.equal(await page.locator('[data-testid^="meeting-result-"]').count(),0)
  mode='ok'
  // The saved results come back as soon as a search starts, so wait for its reply, not for a row.
  const reply=page.waitForResponse(r=>r.url().startsWith(BMLT))
  await id('button-search-meetings').click()
  await reply
  await page.waitForTimeout(500)
  await id('meeting-result-bmlt_101').waitFor()
  console.log('PASS empty reply says no meetings, not an error; next good search restores results')
  await id('button-star-bmlt_102').click()
  await id('saved-meeting-bmlt_102').waitFor()
  const saved=page.locator('[data-testid^="saved-meeting-"]')
  const [first,later]=await saved.evaluateAll(rows=>rows.map(row=>row.dataset.testid.slice('saved-meeting-'.length)))
  const homeIds=async()=>(await a.state()).meetingCache.meetings.filter(m=>m.isHomeGroup).map(m=>m.id)
  const changeHome=async(meeting,clear=false)=>{
    await id(`button-open-saved-${meeting}`).click()
    await id('meeting-sheet').waitFor()
    assert.equal(await id('meeting-correction').count(),0,'a custom list is not NA Australia')
    await page.getByRole('button',{name:clear?/Clear home group/:/Make this my home group/}).click()
    await a.until(async()=>{
      const ids=await homeIds()
      return clear?ids.length===0:ids.length===1&&ids[0]===meeting
    },'one home group, saved on this phone')
    await page.keyboard.press('Escape');await id('meeting-sheet').waitFor({state:'hidden'})
  }
  await changeHome(first)
  await changeHome(later)
  await page.evaluate(async()=>{
    const db=await new Promise(resolve=>{const r=indexedDB.open('keyval-store');r.onsuccess=()=>resolve(r.result)})
    try{await new Promise((resolve,reject)=>{const tx=db.transaction('keyval','readwrite');const s=tx.objectStore('keyval');const r=s.get('recovery-companion-storage');r.onsuccess=()=>{const v=JSON.parse(r.result),old=new Date(Date.now()-48*3600e3).toISOString();v.state.meetingCache.cachedAtISO=old;v.state.meetingCache.expiresAtISO=old;s.put(JSON.stringify(v),'recovery-companion-storage')};tx.oncomplete=resolve;tx.onerror=()=>reject(new Error('cache stamp'))})}finally{db.close()}
  })
  const calls=requests.length
  await page.evaluate(()=>{window.__geo.calls=0})
  await context.setOffline(true)
  await id('meeting-result-bmlt_101').waitFor()
  await id('button-finder-text').waitFor()
  await id('button-finder-saved').waitFor()
  assert.equal(await id('button-finder-text').count(),1)
  assert.equal(await id('button-finder-saved').count(),1)
  assert.equal(await page.evaluate(()=>window.__geo.calls),0,'going offline must not request location')
  await page.goto(base+'meetings')
  await id('meeting-result-bmlt_101').waitFor()
  assert.equal(requests.length,calls)
  assert.equal(await page.evaluate(()=>window.__geo.calls),0,'offline relaunch must not request location')
  assert.match(await id('meeting-cache-age').innerText(),/Offline\. Checked .* Check times before you travel/)
  assert.equal(await id('button-finder-saved').count(),1,'starred meeting shortcut remains')
  await id('button-use-location').click()
  await id('finder-error').filter({hasText:/offline/i}).waitFor()
  assert.equal(await page.evaluate(()=>window.__geo.calls),0)
  console.log('PASS offline relaunch keeps expired starred result, shows its age, and does not request location')
  assert.equal(await saved.first().getAttribute('data-testid'),`saved-meeting-${later}`)
  assert.match(await saved.first().innerText(),/Home group/)
  await changeHome(later,true)
  assert.equal(await saved.count(),2)
  assert.equal(await saved.first().getAttribute('data-testid'),`saved-meeting-${first}`)
  await changeHome(later)
  await id(`button-star-${later}`).click()
  await a.until(async()=>!(await homeIds()).length,'removing a star clears the home group')
  assert.equal(requests.length,calls)
  console.log('PASS one saved home group leads offline, can change or clear, and goes with its star')
  assert.deepEqual(a.pageErrors,[])
  await context.setOffline(false);await context.close()

  mode='ok';requests.length=0
  const b=await runContext({geo:'denied'})
  const bp=b.page, bid=b.id
  await bp.goto(base+'meetings')
  await bid('button-setup-meeting-search').waitFor()
  assert.equal(await bid('button-finder-text').count(),1)
  assert.equal(await bp.evaluate(()=>window.__geo.calls),0)
  await bp.goto(base+'settings?section=meeting-search')
  await bid('input-bmlt-api-root').fill(BMLT.replace('/client_interface/json/',''))
  await bid('button-save-bmlt-config').click()
  await bid('button-save-bmlt-config').filter({hasText:'Saved'}).waitFor()
  await b.until(async()=> ((await b.state()).bmltApiRoot || '').startsWith('https://bmlt.fixture.invalid'), 'BMLT config persisted for denied-location context')
  await bp.goto(base+'meetings')
  await bid('button-use-location').click()
  await bid('finder-error').filter({hasText:/Location was not shared/}).waitFor()
  assert.equal(await bp.evaluate(()=>window.__geo.calls),1)
  assert.equal(await bid('button-finder-text').count(),1)
  assert.equal(await bid('button-aa-meeting-guide').getAttribute('href'),AA_FINDER_URL)
  assert.equal(await bid('button-aa-meeting-guide').getAttribute('target'),'_blank')
  assert.equal(await bp.context().pages().length,1)
  console.log('PASS denied location gives a text/saved route and explicit AA link, no automatic app switch')

  await bid('link-share-timer').waitFor()
  assert.equal(await bid('meetings-timer').count(),0,'timer is not shown on the main meetings page')
  assert.equal(await bid('link-share-timer').getAttribute('href'),'/meetings?tab=timer')
  await bid('link-share-timer').click()
  await bid('meetings-timer').waitFor()
  assert.equal(new URL(bp.url()).search,'?tab=timer')
  assert.equal(await bp.getByRole('radiogroup',{name:'Share length'}).count(),1)
  const length180=bid('button-timer-length-180')
  assert.equal(await length180.getAttribute('role'),'radio')
  assert.equal(await length180.getAttribute('aria-checked'),'true')
  assert.equal(await length180.getAttribute('tabindex'),'0')
  await length180.focus()
  await bp.keyboard.press('ArrowRight')
  await bp.waitForFunction(()=>document.querySelector('[data-testid="button-timer-length-300"]')?.getAttribute('aria-checked')==='true')
  assert.equal(await bp.evaluate(()=>document.activeElement?.getAttribute('data-testid')),'button-timer-length-300')
  await bp.keyboard.press('End')
  await bp.waitForFunction(()=>document.querySelector('[data-testid="button-timer-length-600"]')?.getAttribute('aria-checked')==='true')
  assert.equal(await bp.evaluate(()=>document.activeElement?.getAttribute('data-testid')),'button-timer-length-600')
  await bp.keyboard.press('Home')
  await bp.waitForFunction(()=>document.querySelector('[data-testid="button-timer-length-120"]')?.getAttribute('aria-checked')==='true')
  assert.equal(await bp.evaluate(()=>document.activeElement?.getAttribute('data-testid')),'button-timer-length-120')
  assert.equal(await bid('buzzer-desk-bell').getAttribute('role'),'radio')
  assert.equal(await bid('buzzer-desk-bell').getAttribute('aria-checked'),'true')
  assert.equal(await bid('buzzer-desk-bell').getAttribute('tabindex'),'0')
  assert.equal(await bid('buzzer-kitchen-timer').getAttribute('aria-disabled'),'true')
  assert.equal(await bid('buzzer-kitchen-timer').getAttribute('tabindex'),'-1')
  await bid('buzzer-desk-bell').focus()
  await bp.keyboard.press('ArrowDown')
  assert.equal(await bp.evaluate(()=>document.activeElement?.getAttribute('data-testid')),'buzzer-desk-bell','keyboard skips a locked buzzer')
  console.log('PASS ShareTimer is opt-in behind ?tab=timer with keyboard radio groups')

  await bp.goto(base+'resources')
  await bid('resources-call').waitFor()
  assert.equal(await bid('link-find-meetings').getAttribute('href'),NA_AUSTRALIA_MEETINGS.url)
  assert.equal(await bid('link-find-meetings').getAttribute('aria-label'),null)
  assert.equal(await bp.getByRole('link',{name:/NA meeting map.*Every NA meeting in Australia, by place/}).count(),1)
  assert.equal(await bid('link-helpline').getAttribute('aria-label'),null)
  assert.equal(await bp.getByRole('link',{name:/NA Helpline.*Someone in recovery, any hour.*1300 652 820/}).count(),1)
  assert.equal(await bid('link-meeting-info').getAttribute('aria-label'),null)
  assert.equal(await bp.getByRole('link',{name:/Meeting info line.*Call for meetings near you.*0488 811 247/}).count(),1)
  console.log('PASS Resources accessible names include their visible titles, details and numbers')
  assert.deepEqual(b.pageErrors,[])
  await b.context.close()

  const guest=await runContext({onboard:false,path:'meetings'})
  const gp=guest.page, gid=guest.id
  await gid('guest-meetings').waitFor()
  assert.equal(await gid('text-guest-meetings-title').innerText(),'Meetings')
  assert.equal(await gp.evaluate(()=>window.__geo.calls),0,'guest meetings must not request location')
  assert.equal(await gid('link-guest-na-map').getAttribute('href'),NA_AUSTRALIA_MEETINGS.url)
  assert.equal(await gid('link-guest-na-map').getAttribute('target'),'_blank')
  assert.equal(await gid('link-guest-aa-finder').getAttribute('href'),AA_FINDER_URL)
  assert.equal(await gid('link-guest-aa-finder').getAttribute('target'),'_blank')
  assert.equal(await gid('link-guest-setup').getAttribute('href'),'/onboarding?next=meetings')
  await gid('input-meeting-search').fill('Brunswick') // Search the whole week, even after tonight’s last meeting.
  await gp.locator('[data-testid^="meeting-result-bmlt_5"]').first().click()
  const correction=gid('meeting-correction')
  assert.equal(await correction.getAttribute('href'),'https://www.na.org.au/multi/contact-na/')
  assert.equal(await correction.getAttribute('target'),'_blank')
  assert.match(await correction.getAttribute('rel'),/noreferrer/)
  assert.equal(await gid('button-home-group').count(),0)
  await gp.keyboard.press('Escape');await gid('meeting-sheet').waitFor({state:'hidden'})
  console.log('PASS the correction route is a plain link to NA Australia, without a report or referrer')
  await gid('button-sms-lookup-toggle').click()
  await gid('input-postcode').fill('3000')
  await gid('state-VIC').click()
  assert.match(await gid('button-sms-lookup').getAttribute('href'),/^sms:0488811247\?body=3000%20VIC$/)
  assert.equal(await gp.evaluate(()=>window.__geo.calls),0)
  await guest.context.setOffline(true)
  await gp.goto(base+'meetings')
  await gid('guest-meetings').waitFor()
  assert.equal(await gp.evaluate(()=>window.__geo.calls),0,'offline guest meetings must not request location')
  assert.equal(await gid('link-guest-na-map').getAttribute('href'),NA_AUSTRALIA_MEETINGS.url)
  await gid('button-sms-lookup-toggle').click()
  await gid('input-postcode').fill('3000')
  await gid('state-VIC').click()
  assert.match(await gid('button-sms-lookup').getAttribute('href'),/^sms:0488811247\?body=3000%20VIC$/)
  console.log('PASS guest meetings offer public NA map, SMS draft, AA finder and setup offline with no location prompt')
  assert.deepEqual(guest.pageErrors,[])
  await guest.context.setOffline(false);await guest.context.close()

  const setup=await runContext({onboard:false,path:'meetings'})
  const sp=setup.page, sid=setup.id
  await sid('guest-meetings').waitFor()
  await sid('link-guest-setup').click()
  await sid('onboarding').waitFor()
  assert.equal(await sid('link-guest-meetings').getAttribute('href'),'/meetings')
  assert.equal(await sp.getByRole('link',{name:/Find a meeting first.*See NA meetings near you without setting up/}).count(),1)
  assert.equal(await sp.evaluate(()=>window.__geo.calls),0)
  await finishSetup(sp,sid)
  await sid('meetings-find').waitFor()
  assert.equal(new URL(sp.url()).pathname,'/meetings')
  assert.equal(await sid('guest-meetings').count(),0)
  assert.equal(await sid('meetings-timer').count(),0)
  assert.equal(await sid('link-share-timer').count(),1)
  assert.equal(await sp.evaluate(()=>window.__geo.calls),0)
  const profileBefore=(await setup.state()).profile
  await sp.goBack(); await sp.waitForTimeout(400)
  assert.equal(new URL(sp.url()).pathname,'/meetings')
  assert.equal(await sid('onboarding').count(),0,'Back after setup must not reopen onboarding')
  assert.equal((await setup.state()).profile.id,profileBefore.id)
  await sp.goto(base+'onboarding?next=meetings')
  await sp.waitForFunction(()=>location.pathname==='/')
  assert.equal(await sid('onboarding').count(),0,'onboarding route must redirect a member')
  assert.equal((await setup.state()).profile.id,profileBefore.id,'replayed onboarding must not overwrite profile')
  console.log('PASS guest setup preserves destination, Back and old onboarding route cannot overwrite the profile')
  assert.deepEqual(setup.pageErrors,[])
  await setup.context.close()

  for(const [target,expectedPath] of [['/resources','/resources'],['/settings','/'],['/sponsor-connection','/'],['/ai-sponsor','/']]){
    const c=await runContext({onboard:false,path:`onboarding?next=${encodeURIComponent(target)}`})
    const cp=c.page, cid=c.id
    await cid('onboarding').waitFor()
    await finishSetup(cp,cid)
    await cp.waitForFunction((expected)=>location.pathname===expected,expectedPath)
    assert.equal(new URL(cp.url()).pathname,expectedPath,`${target} must stay on an allowlisted destination`)
    assert.equal(await cp.evaluate(()=>window.__geo.calls),0)
    assert.deepEqual(c.pageErrors,[])
    await c.context.close()
  }
  console.log('PASS onboarding keeps safe member deep links and rejects settings, sponsor sharing and Writing Helper')
  assert.deepEqual(external,[])
  console.log('PASS no external requests; synthetic clean-time, drafts and privacy tests untouched')
} finally {await browser.close();await server.close()}