// Meeting finder: search, filters, links and states. Synthetic BMLT and geolocation only; every other origin is blocked.
import { serveNaList } from './na-list.mjs'
import assert from 'node:assert/strict'
import {mkdirSync, readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {createServer, preview} from 'vite'
import {AA_FINDER_URL, NA_AUSTRALIA_LIST, NA_AUSTRALIA_MEETINGS} from '../src/components/meetings/meeting-utils.ts'

const req=createRequire(import.meta.url)
const {chromium}=req(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const axeSource=req.resolve('axe-core/axe.min.js')
const vercel=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'))
const headers=Object.fromEntries(vercel.headers.flatMap(entry=>entry.headers.map(header=>[header.key,header.value])))
const out=process.env.RC_SCREENSHOTS
if(out) mkdirSync(out,{recursive:true})

const LIST='https://bmlt.fixture.invalid/main_server'
const OTHER='https://other.fixture.invalid/main_server'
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
  row(210,'Joinery One',5,'19:00:00',{venue_type:'2',formats:'O,VM',location_postal_code_1:'',virtual_meeting_link:'Nil',virtual_meeting_additional_info:'Passcode: 4321',
    phone_meeting_number:'+61 (0)2 5550 0123,,123 456 7890#,,43 21#'}),
  row(211,'Joinery Two',5,'20:00:00',{venue_type:'2',formats:'O,VM',location_postal_code_1:'',virtual_meeting_link:'video.fixture.invalid/j/3'}),
]
const pick=(...ids)=>ROWS.filter(({id_bigint})=>ids.includes(Number(id_bigint)))
function answer(query){
  const words=query.get('SearchString')
  if(query.get('meeting_key')==='location_postal_code_1') return ROWS.filter(r=>r.location_postal_code_1===query.get('meeting_key_value'))
  if(words==='Brunswick') return pick(201,202,204,207) // the server matches street names too
  if(words==='Harbourside') return pick(207)
  if(words==='Slowtown') return pick(206)
  if(words==='Joinery') return pick(210,211)
  if(words==='Halfweek') return Array.from({length:300},(_,i)=>row(2000+i,`Halfweek ${i}`,(i%4)+1,'10:00:00')) // Sunday to Wednesday, then cut
  if(words==='Everywhere') return Array.from({length:300},(_,i)=>row(1000+i,`Everywhere ${i}`,(i%7)+1,'10:00:00'))
  if(words) return []
  if(query.getAll('venue_types[]').join()==='2,3') return pick(203,204,205,208)
  if(query.has('lat_val')) return Number(query.get('geo_width_km'))>=100?pick(201,202,204,206,208,209):pick(201,202,204,206,208)
  return ROWS // what a server does with names it does not know: everything
}

/** Where the saved distances say the member was: the point that fits them best, and how far it is from `from` in metres. */
function recovered(meetings,from){
  const known=meetings.filter(m=>m.distanceKm&&m.location?.lat).map(m=>({...m.location,km:m.distanceKm}))
  const apart=(a,b)=>{const r=Math.PI/180,h=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lng-a.lng)*r/2)**2;return 12742*Math.asin(Math.sqrt(h))}
  let best={lat:from.lat,lng:from.lng},step=0.05
  const miss=p=>known.reduce((sum,m)=>sum+(apart(p,m)-m.km)**2,0)
  best={lat:known.reduce((s,m)=>s+m.lat,0)/known.length,lng:known.reduce((s,m)=>s+m.lng,0)/known.length}
  while(step>1e-6){
    const next=[[step,0],[-step,0],[0,step],[0,-step],[step,step],[-step,-step],[step,-step],[-step,step]].map(([y,x])=>({lat:best.lat+y,lng:best.lng+x})).reduce((a,b)=>miss(b)<miss(a)?b:a)
    if(miss(next)<miss(best)) best=next; else step/=2
  }
  return {known:known.length,metres:Math.round(apart(best,from)*1000)}
}

// Rules that need no browser.
const dev=await createServer({server:{middlewareMode:true,watch:null},appType:'custom',logLevel:'error'})
const failed=[]
/** Runs one rule and carries on, so a run names every rule that is broken. */
const rule=async(name,check)=>{try{await check();console.log('PASS',name)}catch(error){failed.push(name);console.error('FAIL',name,'\n ',String(error.message).slice(0,500))}}
try{
  const load=path=>dev.ssrLoadModule(path)
  const utils=await load('/src/components/meetings/meeting-utils.ts')
  const client=await load('/src/components/meetings/bmlt-client.ts')
  const homeMeetings=await load('/src/components/home/meetings.ts')
  const {buildNotifications}=await load('/src/components/settings/notification-manager.ts')
  const {createDefaultSettings}=await load('/src/store/state.ts')
  const {dial}=await load('/src/lib/phone.ts')
  const {createSupportSlice}=await load('/src/store/slices/support.ts')
  const {toMeetingRecord}=await load('/src/components/meetings/types.ts')
  assert.equal(new Date(NOW).getHours(),18,'run with TZ=Australia/Melbourne')
  const at=text=>new Date(text)
  const perth=(more={})=>toMeetingRecord({id:'bmlt_1',date:'',name:'Synthetic Perth',dayOfWeek:3,time:'20:00',timeZone:'Australia/Perth',format:'online',program:'NA',reminderEnabled:true,reminderMinutesBefore:30,...more})
  const minutesTo=(meeting,now)=>homeMeetings.minutesUntilStart(homeMeetings.toMeetingView(meeting),now)

  await rule('a meeting in another zone has one next start, used by order, Starting soon and Home',()=>{
    const now=at('2026-12-23T22:30:00+11:00'), meeting=perth()
    assert.equal(utils.nextOccurrence(meeting,now).toISOString(),'2026-12-23T12:00:00.000Z')
    assert.equal(minutesTo(meeting,now),30)
    assert.deepEqual(homeMeetings.getMeetingsStartingSoon({meetings:[meeting]},[],now).map(m=>m.id),['bmlt_1'])
    assert.deepEqual(homeMeetings.getMeetingsStartingSoon({meetings:[meeting]},[],at('2026-12-23T19:30:00+11:00')),[],'8 PM here is not 8 PM there')
    assert.equal(client.applyFilters([meeting],{startsSoon:true},now).length,1)
    assert.equal(client.applyFilters([meeting],{startsSoon:true},at('2026-12-23T19:30:00+11:00')).length,0)
    assert.equal(homeMeetings.getNextReminder([meeting],now).minutesUntil,0)
    // The day and time filters mean the member's own day and time, as the headings do.
    const late=perth({time:'22:30'})
    assert.equal(client.applyFilters([late],{dayOfWeek:[4]},now).length,1)
    assert.equal(client.applyFilters([late],{dayOfWeek:[3]},now).length,0)
    assert.equal(client.applyFilters([late],{timeRange:{start:'00:00',end:'11:59'}},now).length,1)
  })
  await rule('the same two-hour window crosses midnight and excludes starts a millisecond outside it',()=>{
    const now=at('2026-12-23T23:30:00+11:00')
    const rows=['23:29','23:30','00:31','01:30','01:31'].map((time,i)=>perth({id:String(i),time,dayOfWeek:i<2?3:4,timeZone:'Australia/Melbourne'}))
    assert.deepEqual(client.applyFilters(rows,{startsSoon:true},now).map(m=>m.id),['1','2','3'])
    assert.deepEqual(homeMeetings.getMeetingsStartingSoon({meetings:rows},[],now).map(m=>m.id),['1','2','3'])
    assert.equal(utils.startsSoon(new Date(now.getTime()+7200001),now),false)
    assert.equal(utils.startsSoon(at('2026-10-04T04:15:00+11:00'),at('2026-10-04T01:15:00+10:00')),true,'two elapsed hours through spring forward')
  })
  await rule('clock changes in either zone are followed',()=>{
    // Melbourne moves to +11 on 4 October 2026; Perth never moves.
    assert.equal(utils.nextOccurrence(perth(),at('2026-09-29T12:00:00+10:00')).toISOString(),'2026-09-30T12:00:00.000Z')
    assert.deepEqual(utils.localStart(perth(),at('2026-09-29T12:00:00+10:00')),{dayOfWeek:3,time:'22:00'})
    assert.deepEqual(utils.localStart(perth(),at('2026-10-06T12:00:00+11:00')),{dayOfWeek:3,time:'23:00'})
    // Auckland's clocks go forward on 27 September 2026: 2:30 AM that Sunday does not exist there.
    const gap=utils.nextOccurrence(perth({dayOfWeek:0,time:'02:30',timeZone:'Pacific/Auckland'}),at('2026-09-25T12:00:00+10:00'))
    assert.equal(gap.toISOString(),'2026-10-03T13:30:00.000Z')
    assert.equal(utils.nextOccurrence(perth({timeZone:'Not/AZone'}),at(NOW)).getHours(),20,'an unusable zone reads as local')
  })
  await rule('the member sees their own time and the other clock, with the day when it changes',()=>{
    assert.equal(utils.zoneNote(perth(),at(NOW)),'8:00 PM Perth time')
    assert.equal(utils.zoneNote(perth({time:'22:30'}),at(NOW)),'Wednesday 10:30 PM Perth time')
    assert.equal(utils.zoneNote(perth({format:'in-person'}),at(NOW)),'8:00 PM Perth time')
    assert.equal(utils.zoneNote(perth({timeZone:'Australia/Sydney'}),at(NOW)),'')
    assert.equal(utils.zoneNote(perth({timeZone:'',location:{name:'',address:'',city:'Hobart',state:'TAS',country:''}}),at(NOW)),'Time zone not given (Hobart)')
    assert.equal(utils.zoneNote(perth({timeZone:'',location:{name:'',address:'',city:'',state:'TAS',country:''}}),at(NOW)),'Time zone not given (TAS)')
    assert.equal(utils.zoneNote(perth({timeZone:'',format:'in-person'}),at(NOW)),'')
  })
  const settings={...createDefaultSettings().notifications,enabled:false}
  await rule('missing or invalid schedules never become Sunday midnight, a plan, a reminder or an event',async()=>{
    const {sittingOf,startNow}=await load('/src/components/meetings/tonight.ts')
    const now=at('2026-12-26T23:30:00+11:00')
    const midnight={dayOfWeek:0,time:'00:00:00',timeZone:undefined}
    for(const bad of [{time:undefined},{dayOfWeek:undefined},{dayOfWeek:1.5},{dayOfWeek:7},{time:'23:20:99'},{time:'00:00oops'},{time:'25:00'}]){
      const meeting=perth({...midnight,...bad})
      assert.equal(client.isUsableMeeting(meeting),false)
      assert.equal(utils.nextOccurrence(meeting,now),null)
      assert.equal(sittingOf(meeting,now),null)
      assert.equal(startNow(meeting,now,now),undefined)
      assert.equal(utils.meetingToICS(meeting,now),null)
      assert.equal(homeMeetings.getNextReminder([meeting],now),null)
      assert.deepEqual(homeMeetings.getMeetingsStartingSoon(undefined,[meeting],now),[])
      assert.deepEqual(buildNotifications({settings,meetings:[meeting],discreet:false},now),[])
    }
    const real=perth(midnight)
    assert.equal(utils.nextOccurrence(real,now).getTime()-now.getTime(),1800000)
    assert.match(utils.meetingToICS(real,now),/BYDAY=SU/)
    assert.equal(homeMeetings.getNextReminder([real],now).minutesUntil,0)
  })
  await rule('phone reminders ring at the member\'s own time, and warn of a closed venue',()=>{
    const plan=(meeting,discreet=false)=>buildNotifications({settings,meetings:[meeting],discreet},at(NOW))[0]
    assert.deepEqual(plan(perth()).schedule.on,{weekday:4,hour:22,minute:30})
    assert.match(plan(perth()).body,/11:00 PM.*8:00 PM Perth time/)
    assert.deepEqual(plan(perth({time:'21:15'})).schedule.on,{weekday:4,hour:23,minute:45})
    assert.deepEqual(plan(perth({time:'22:30'})).schedule.on,{weekday:5,hour:1,minute:0})
    assert.match(plan(perth({formatKeys:['TC'],format:'in-person'})).body,/Venue closed for now/)
    assert.doesNotMatch(JSON.stringify(plan(perth({formatKeys:['TC']}),true)),/venue|perth|meeting /i)
  })
  const ics=(meeting,now=at(NOW))=>utils.meetingToICS(meeting,now).split('\r\n')
  await rule('a calendar file keeps the wall time in the meeting\'s zone, on the right day',()=>{
    const morning=ics(perth({time:'08:00',timeZone:'Australia/Melbourne'}))
    assert.ok(morning.includes('DTSTART;TZID=Australia/Melbourne:20261230T080000'),morning.join('\n'))
    assert.ok(morning.includes('RRULE:FREQ=WEEKLY;BYDAY=WE'))
    assert.ok(!morning.some(line=>/^DT(START|END).*Z$/.test(line)),'a UTC start drifts when clocks change')
    const zone=morning.slice(morning.indexOf('BEGIN:VTIMEZONE'),morning.indexOf('END:VTIMEZONE')).join('|')
    assert.match(zone,/TZID:Australia\/Melbourne/)
    assert.match(zone,/BEGIN:DAYLIGHT\|TZOFFSETFROM:\+1000\|TZOFFSETTO:\+1100\|DTSTART:20261004T020000\|RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=1SU\|END:DAYLIGHT/)
    assert.match(zone,/BEGIN:STANDARD\|TZOFFSETFROM:\+1100\|TZOFFSETTO:\+1000\|DTSTART:20260405T030000\|RRULE:FREQ=YEARLY;BYMONTH=4;BYDAY=1SU\|END:STANDARD/)
    const west=ics(perth())
    assert.ok(west.includes('DTSTART;TZID=Australia/Perth:20261223T200000'))
    assert.match(west.join('|'),/BEGIN:STANDARD\|TZOFFSETFROM:\+0800\|TZOFFSETTO:\+0800\|DTSTART:19700101T000000\|END:STANDARD/)
    assert.match(ics(perth({timeZone:'Europe/London'})).join('|'),/BYMONTH=3;BYDAY=-1SU.*BYMONTH=10;BYDAY=-1SU|BYMONTH=10;BYDAY=-1SU.*BYMONTH=3;BYDAY=-1SU/)
    // Windows names Melbourne's clock "Australia/Sydney", so ask rather than assume.
    assert.ok(ics(perth({timeZone:''})).includes(`DTSTART;TZID=${Intl.DateTimeFormat().resolvedOptions().timeZone}:20261223T200000`),'no zone reads as this phone')
  })
  await rule('only a recorded fellowship belongs on Home or in a calendar',()=>{
    const old=perth({program:undefined,type:'AA'})
    assert.equal(homeMeetings.toMeetingView(old).program,'AA')
    assert.ok(ics(old).some(line=>line.startsWith('DESCRIPTION:AA Meeting\\n')))
    for(const program of [undefined,'   ',false]){
      const unknown=perth({program,type:'closed'})
      assert.equal(unknown.program,'')
      assert.ok(ics(unknown).some(line=>line.startsWith('DESCRIPTION:Meeting\\n')))
    }
  })
  await rule('a calendar file has real line breaks and no LOCATION for a closed venue',()=>{
    const hall={name:'Sample Hall',address:'1 Sample Street',city:'Brunswick',country:'AU',lat:-37.7,lng:144.9}
    const text=meeting=>ics(meeting).find(line=>line.startsWith('DESCRIPTION:'))
    assert.match(text(perth({notes:'One\nTwo'})),/^DESCRIPTION:NA Meeting\\nFormat: online.*Notes: One\\nTwo$/)
    assert.doesNotMatch(text(perth({notes:'One\nTwo'})),/\\\\n/)
    assert.ok(ics(perth({format:'in-person',location:hall})).some(line=>line.startsWith('LOCATION:Sample Hall')))
    const shut=perth({format:'in-person',location:hall,formatKeys:['TC']})
    assert.ok(!ics(shut).some(line=>line.startsWith('LOCATION:')))
    assert.match(text(shut),/Venue closed for now/)
    const online=perth({format:'hybrid',location:hall,formatKeys:['TC'],onlineDetails:{platform:'other',link:'https://video.fixture.invalid/j/1'}})
    assert.ok(ics(online).includes('LOCATION:https://video.fixture.invalid/j/1'))
  })

  // The client, with fetch answered here.
  const real=globalThis.fetch, seen=[]
  const answerWith=rows=>{globalThis.fetch=async(url,init)=>{seen.push({url:new URL(url),init});return new Response(JSON.stringify(rows))}}
  const around=Array.from({length:12},(_,i)=>row(300+i,`Around ${i}`,(i%7)+1,'19:00:00',{latitude:String(-37.81+Math.sin(i)*(0.03+i*0.012)),longitude:String(144.96+Math.cos(i)*(0.03+i*0.012))}))
  const saved=async(lat,lng)=>{const search={near:{lat,lng},radiusKm:25};const found=await client.searchMeetings({apiRoot:LIST},search);return client.createMeetingCache(client.withSavedChoices(found.meetings,[],LIST),search,found)}
  try{
    await rule('the member\'s position cannot be worked out from what is saved',async()=>{
      answerWith(around)
      const from={lat:-37.8136,lng:144.9631}
      const cache=await saved(from.lat,from.lng), guess=recovered(cache.meetings,from)
      assert.equal(guess.known,12)
      assert.ok(guess.metres>300,`the saved distances give the position back to ${guess.metres} m`)
      const places=c=>JSON.stringify([c.location,c.meetings.map(m=>m.distanceKm)])
      assert.equal(places(await saved(-37.8062,144.9559)),places(cache),'two places a kilometre apart that round alike must save alike')
      assert.ok(!('distanceKm' in JSON.parse(JSON.stringify(client.withSavedChoices([],[{...cache.meetings[0],isFavorite:true}],LIST)[0]))),'a kept meeting holds a distance from an older place')
    })
    await rule('requests are not stored by the browser',async()=>{
      await client.searchMeetings({apiRoot:LIST},{words:'x'}).catch(()=>{})
      assert.equal(seen.at(-1).init.cache,'no-store')
    })
    await rule('a full reply and an inexact match are remembered with the results',async()=>{
      answerWith(Array.from({length:300},(_,i)=>row(400+i,`Everywhere ${i}`,1,'19:00:00')))
      const search={words:'Sample Nowhere'}, found=await client.searchMeetings({apiRoot:LIST},search)
      const cache=client.createMeetingCache(found.meetings,search,found)
      assert.equal(cache.more,true);assert.equal(cache.inexact,true)
      assert.doesNotMatch(JSON.stringify(cache),/Nowhere/)
    })
  }finally{globalThis.fetch=real}

  await rule('changing the list drops its results, and equal ids never share a star',()=>{
    let state={meetings:[],bmltApiRoot:'https://a.fixture.invalid'}
    const set=change=>{state={...state,...(typeof change==='function'?change(state):change)}}
    Object.assign(state,createSupportSlice(set,()=>state))
    const one=toMeetingRecord({id:'bmlt_5',sourceId:'5',date:'',name:'On list A',dayOfWeek:1,time:'19:00',isFavorite:true,reminderEnabled:true,reminderMinutesBefore:15})
    state.setMeetingCache({meetings:[one,{...one,id:'bmlt_6',name:'Unstarred',isFavorite:false,reminderEnabled:false}],expiresAtISO:NOW,cachedAtISO:NOW,location:{lat:1,lng:1}})
    state.setBMLTConfig('https://a.fixture.invalid','new-key')
    assert.equal(state.meetingCache.meetings.length,2,'a new key is not a new list')
    state.setBMLTConfig('https://b.fixture.invalid')
    assert.deepEqual(state.meetingCache.meetings.map(m=>m.name),['On list A'])
    assert.equal(client.latestMeetingCache(state.meetingCache).length,0)
    const fresh=toMeetingRecord({id:'bmlt_5',sourceId:'5',date:'',name:'On list B',dayOfWeek:2,time:'10:00'})
    const onB=client.withSavedChoices([fresh],state.meetingCache.meetings,'https://b.fixture.invalid')
    assert.deepEqual(onB.map(m=>[m.name,m.isFavorite,m.reminderEnabled]),[['On list B',false,false],['On list A',true,true]])
    assert.equal(new Set(onB.map(m=>m.id)).size,2)
    state.setMeetingCache({meetings:onB,expiresAtISO:NOW,cachedAtISO:NOW})
    state.addFavoriteMeeting('bmlt_5')
    state.setBMLTConfig('https://a.fixture.invalid')
    const back=client.withSavedChoices([{...one,isFavorite:false,reminderEnabled:false}],state.meetingCache.meetings,'https://a.fixture.invalid')
    assert.deepEqual(back.map(m=>[m.name,m.isFavorite,m.reminderMinutesBefore]),[['On list A',true,15],['On list B',true,30]],'the star comes back with its list')
    assert.equal(back[0].id,'bmlt_5')
  })
  await rule('links without a scheme open over https; words and other schemes do not',()=>{
    const link=text=>toMeetingRecord({id:'x',date:'',onlineDetails:{link:text}}).onlineDetails.link
    assert.equal(link('zoom.fixture.invalid/j/123?pwd=a'),'https://zoom.fixture.invalid/j/123?pwd=a')
    assert.equal(link(' http://zoom.fixture.invalid/j/1 '),'https://zoom.fixture.invalid/j/1')
    for(const bad of ['Nil','javascript:alert(1)','data:text/html,x','ask@fixture.invalid','See the group','']) assert.equal(link(bad),undefined,bad)
  })
  await rule('an area code written (0) after a country code is not dialled',()=>{
    assert.equal(dial('+61 (0)2 5550 0123'),'+61255500123')
    assert.equal(dial('(02) 5550 0123'),'0255500123')
  })
}finally{await dev.close()}

const browser=await chromium.launch({channel:process.env.RC_BROWSER||'chrome',args:['--disable-background-networking']})
const server=await preview({preview:{host:'127.0.0.1',port:0,headers}})
const base=server.resolvedUrls.local[0]
assert.equal(new URL(base).hostname,'127.0.0.1')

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
    window.__geo=0;window.__csp=[];window.__puts=0
    // Counts whole-store writes, which is what every store change costs.
    const put=IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put=function(...args){window.__puts++;return put.apply(this,args)}
    document.addEventListener('securitypolicyviolation',event=>window.__csp.push(event.violatedDirective))
    // No test may dial, whatever it clicks.
    document.addEventListener('click',event=>{if(event.target.closest?.('a[href^="tel:"],a[href^="sms:"]'))event.preventDefault()},true)
    navigator.geolocation.getCurrentPosition=(ok,fail,options)=>{
      window.__geo++
      // A phone with no recent position: only the precise request ever gets an answer.
      if(geo==='cold'&&!options?.enableHighAccuracy){
        const late=()=>fail({code:3,PERMISSION_DENIED:1,TIMEOUT:3})
        if(window.__hold) window.__locate=late
        else setTimeout(late,15)
        return
      }
      const {latitude,longitude}=window.__at??{latitude:-37.8136,longitude:144.9631}
      const reply=()=>geo!=='denied'?ok({coords:{latitude,longitude,accuracy:40},timestamp:Date.now()}):fail({code:1,PERMISSION_DENIED:1,TIMEOUT:3})
      if(window.__hold) window.__locate=reply
      else setTimeout(reply,15)
    }
  },{geo})
  await context.route('**/*',async route=>{
    const r=route.request(), url=new URL(r.url())
    if(url.origin===new URL(base).origin && !url.pathname.startsWith('/api/')) return route.continue()
    if(r.url().startsWith(`${OTHER}/client_interface/json/`)){
      return route.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*','Content-Type':'application/json'},body:JSON.stringify([row(201,'Same Number, Other List',2,'12:00:00')])})
    }
    if(r.url().startsWith(`${list}/client_interface/json/`)){
      const cors={'Access-Control-Allow-Origin':'*','Content-Type':'application/json'}
      requests.push(url.searchParams)
      if(mode==='drop'||mode==='drop once'){if(mode==='drop once')mode='ok';return route.abort('connectionreset')}
      if(mode==='503') return route.fulfill({status:503,headers:cors,body:'{}'})
      if(mode==='404') return route.fulfill({status:404,headers:cors,body:'{}'})
      if(mode==='malformed') return route.fulfill({status:200,headers:cors,body:'<html>not a list</html>'})
      if(url.searchParams.get('SearchString')==='Slowtown') await new Promise(done=>{release=done})
      return route.fulfill({status:200,headers:cors,body:JSON.stringify(answer(url.searchParams))}).catch(()=>{})
    }
    external.push(r.url())
    return route.abort()
  })
  await serveNaList(context)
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

/** Moves inside the app, so the page is left rather than reloaded. */
const visit=(v,path)=>v.page.evaluate(to=>history.pushState(null,'',to),path)
const seed=async(v,change,path)=>{await v.page.goto(base+'privacy.html');await v.db(change);await v.page.goto(base+path)}
const pressed=(v,key)=>v.id(key).getAttribute('aria-pressed')

try{
  await rule('an old saved group stays usable without claiming a time',async()=>{
    const v=await open()
    try{
      await seed(v,state=>{
        state.meetings=[{id:'old',date:'',isFavorite:true,name:'Riverside',reminderEnabled:true,reminderMinutesBefore:30}]
      },'meetings?tab=mine')
      const saved=v.id('saved-meeting-old')
      assert.match(await saved.innerText(),/Time not listed/)
      assert.doesNotMatch(await saved.innerText(),/Sunday|12:00|\bNA\b/)
      await v.id('button-open-saved-old').tap()
      await v.id('meeting-sheet').waitFor()
      assert.equal(await v.id('button-export-calendar').count(),0)
      assert.equal(await v.id('reminder-30').count(),0)
      await v.id('button-ask-if-on').tap()
      assert.match(await v.id('ask-if-on-text').innerText(),/Riverside is still on/)
      await v.id('reminder-off').tap()
      await v.until(async()=>!(await v.db()).meetings[0].reminderEnabled,'paused reminder turned off')
      assert.equal(await v.id('button-log-attendance').count(),1)
      await v.id('button-log-attendance').tap()
      await v.id('select-meeting-type').waitFor()
      assert.equal(await v.id('select-meeting-type').locator('[aria-pressed=true]').count(),0)
      await v.id('meeting-type-AA').tap()
      assert.equal(await pressed(v,'meeting-type-AA'),'true')
      await v.id('meeting-type-AA').tap()
      await v.id('button-save-meeting').tap()
      await v.until(async()=>(await v.db()).meetings.some(m=>m.id!=='old'&&m.name==='Riverside'&&!m.program),'logged without a fellowship')
    }finally{await close(v)}
  })
  await rule('nothing found or located after leaving the finder is saved, least of all after deleting everything',async()=>{
    for(const wait of ['reply','position']){
      const v=await open(), sent=requests.length
      if(wait==='reply'){await v.search('Slowtown');await v.until(()=>requests.length>sent,'slow search sent')}
      else{await v.page.evaluate(()=>{window.__hold=true});await v.id('button-use-location').click();await v.until(()=>v.page.evaluate(()=>!!window.__locate),'position asked for')}
      await visit(v,'/settings')
      await v.id('button-reset-data').click();await v.id('button-reset-confirm').click()
      await v.id('input-name').waitFor()
      const before=requests.length
      if(wait==='reply') release(); else await v.page.evaluate(()=>window.__locate())
      await v.page.waitForTimeout(600)
      assert.equal(requests.length,before,`${wait}: a search was sent after everything was deleted`)
      assert.equal((await v.db()).meetingCache,undefined,`${wait}: meetings came back`)
      await close(v)
    }
  })
  await rule('distances an earlier version measured from the exact position are dropped when the app opens',async()=>{
    const v=await open()
    await v.id('button-use-location').click();await v.expect([201,202,204,206,208],'near me')
    assert.ok((await v.db()).meetingCache.meetings.every(m=>m.distanceKm===undefined||Number.isInteger(m.distanceKm)),'a distance finer than the saved point')
    await seed(v,state=>{for(const m of state.meetingCache.meetings) if(m.distanceKm) m.distanceKm+=0.3},'meetings?tab=finder')
    await v.expect([201,202,204,206,208],'an older cache')
    await v.id('button-star-bmlt_201').click()
    await v.until(async()=>(await v.db()).meetingCache.meetings.some(m=>m.isFavorite),'saved')
    assert.ok((await v.db()).meetingCache.meetings.every(m=>m.distanceKm===undefined))
    await close(v)
  })
  await rule('another meeting list shows none of the old results, and its equal ids take no star',async()=>{
    const v=await open()
    await v.search('Brunswick');await v.expect([201,202,204],'first list')
    await v.id('button-star-bmlt_201').click()
    await visit(v,'/settings?section=meeting-search')
    await v.id('input-bmlt-api-root').fill(OTHER);await v.id('button-save-bmlt-config').click()
    await v.until(async()=>(await v.db()).bmltApiRoot===OTHER,'other list saved')
    await visit(v,'/meetings?tab=finder');await v.id('meetings-find').waitFor()
    assert.deepEqual(await v.shown(),[],'results of the first list under the second')
    assert.match(await v.id('meetings-mine').innerText(),/Wednesday Steps/,'the starred meeting stays')
    await v.search('Same');await v.expect([201],'second list')
    assert.match(await v.id('meeting-result-bmlt_201').innerText(),/Same Number, Other List/)
    assert.equal(await pressed(v,'button-star-bmlt_201'),'false','a star moved to another meeting')
    assert.match(await v.id('meetings-mine').innerText(),/Wednesday Steps/)
    assert.doesNotMatch(await v.id('meetings-mine').innerText(),/Same Number/)
    await close(v)
  })
  const kept=(id,name,more)=>({id:`bmlt_${id}`,sourceId:String(id),date:'',name,dayOfWeek:3,time:'19:15',format:'in-person',program:'NA',source:'bmlt',isFavorite:true,reminderEnabled:true,reminderMinutesBefore:15,formatKeys:['O'],
    location:{name:'Sample Hall',address:'1 Sample Street',city:'Brunswick',state:'VIC',country:'AU',lat:-37.767,lng:144.96},...more})
  const soon=state=>{state.meetingCache={cachedAtISO:NOW,expiresAtISO:NOW,meetings:[
    kept(301,'Shut Hall',{formatKeys:['O','TC']}),
    kept(302,'Over West',{time:'16:20',timeZone:'Australia/Perth',format:'online'}),
    kept(303,'No Zone',{time:'19:25',format:'online'}),
  ]}}
  await rule('Home, saved meetings and the sheet use the member\'s clock and warn of a closed venue',async()=>{
    const v=await open({path:'',ready:'home-find-meeting'})
    await seed(v,soon,'')
    const row=async key=>(await v.id(key).innerText()).replace(/\s+/g,' ')
    assert.match(await row('home-meeting-bmlt_301'),/7:15 PM.*In (29|30) min.*Venue closed for now/)
    assert.match(await row('home-meeting-bmlt_302'),/7:20 PM.*In (34|35) min.*4:20 PM Perth time/)
    assert.match(await row('home-meeting-bmlt_303'),/Time zone not given \(Brunswick\)/)
    assert.match(await row('home-next-reminder'),/Shut Hall.*Venue closed for now/)
    await visit(v,'/meetings?tab=mine')
    assert.match(await row('saved-meeting-bmlt_301'),/7:15 PM.*Venue closed for now/)
    assert.match(await row('saved-meeting-bmlt_302'),/7:20 PM.*4:20 PM Perth time/)
    await v.id('button-open-saved-bmlt_301').click();await v.id('meeting-closed-note').waitFor()
    assert.equal(await v.id('meeting-directions').count(),0,'directions to a closed hall')
    await close(v)
  })
  await rule('a list cut short says so beside empty filters, after a reload too',async()=>{
    const v=await open()
    await v.search('Halfweek');await v.id('meeting-cache-age').filter({hasText:/part of it is missing/}).waitFor()
    // Results show before the phone has finished saving them; reloading in between would test an empty store.
    await v.until(async()=>(await v.db()).meetingCache?.meetings.length===300,'results saved')
    await v.page.goto(base+'meetings?tab=finder');await v.id('meeting-cache-age').filter({hasText:/part of it is missing/}).waitFor()
    await v.id('button-filters').click();await v.id('filter-day-6').click()
    await v.id('finder-empty').filter({hasText:/match Saturday\..*part of it is missing/}).waitFor()
    await close(v)
  })
  await rule('AA never sends a position, even when chosen while one is on its way',async()=>{
    const v=await open()
    await v.id('button-use-location').click();await v.expect([201,202,204,206,208],'near me')
    await v.id('button-filters').click();await v.id('radius-100').waitFor()
    await v.page.evaluate(()=>{window.__hold=true})
    await v.id('button-search-meetings').click();await v.until(()=>v.page.evaluate(()=>!!window.__locate),'position asked for')
    const before=requests.length
    await v.id('filter-program-AA').click()
    await v.page.evaluate(()=>window.__locate())
    await v.page.waitForTimeout(300)
    assert.equal(await v.id('radius-100').count(),0,'a distance to choose for AA')
    for(const key of ['button-search-meetings','button-search-online','button-search-words']){
      assert.equal(await v.id(key).getAttribute('aria-disabled'),'true');await v.id(key).dispatchEvent('click')
    }
    await v.page.waitForTimeout(300)
    assert.equal(requests.length,before)
    await close(v)
  })
  await rule('each Near me tap asks where the member is now',async()=>{
    const v=await open()
    await v.id('button-use-location').click();await v.expect([201,202,204,206,208],'near me')
    await v.page.evaluate(()=>{window.__at={latitude:-38.15,longitude:144.36}})
    const before=requests.length
    await v.id('button-search-meetings').click();await v.until(()=>requests.length>before,'searched again')
    assert.equal(await v.geoCalls(),2);assert.equal(requests.at(-1).get('lat_val'),'-38.15')
    await close(v)
  })
  await rule('a distance is shown as chosen only once it has been searched, and choosing it again writes nothing',async()=>{
    const v=await open()
    await v.id('button-use-location').click();await v.expect([201,202,204,206,208],'near me')
    await v.id('button-filters').click()
    assert.equal(await pressed(v,'radius-25'),'true')
    mode='503'
    await v.id('radius-100').click();await v.id('finder-error').waitFor()
    mode='ok'
    assert.deepEqual([await pressed(v,'radius-25'),await pressed(v,'radius-100')],['true','false'])
    await v.page.waitForTimeout(300)
    const writes=await v.page.evaluate(()=>window.__puts), sent=requests.length
    for(const key of ['radius-25','filter-day-any','filter-program-NA']) await v.id(key).click()
    await v.page.waitForTimeout(400)
    assert.equal(await v.page.evaluate(()=>window.__puts),writes,'a choice already made was written again')
    assert.equal(requests.length,sent)
    await close(v)
  })
  await rule('joining details show without a link, spaced codes stay whole, and links need no scheme',async()=>{
    const v=await open(), sheet=v.id('meeting-sheet')
    await v.search('Joinery');await v.expect([210,211],'joining')
    await v.id('meeting-result-bmlt_210').click()
    assert.match(await v.id('meeting-join-details').innerText(),/Passcode: 4321/)
    assert.match(await v.id('meeting-dial-in').innerText(),/\+61 2 5550 0123, then key in 1234567890# and 4321#/)
    assert.equal(await v.id('meeting-dial-in').getAttribute('href'),'tel:'+PHONE.split(',')[0].replaceAll(' ',''))
    await v.page.keyboard.press('Escape');await sheet.waitFor({state:'hidden'})
    await v.id('meeting-result-bmlt_211').click()
    assert.equal(await v.id('meeting-join-online').getAttribute('href'),'https://video.fixture.invalid/j/3')
    await close(v)
  })
  await rule('one status is always there to say searching and how many, and focus stays put',async()=>{
    const v=await open()
    const status=v.id('meetings-find').getByRole('status')
    assert.equal(await status.count(),1)
    await status.evaluate(el=>{el.__same=true})
    await v.search('Slowtown');await status.filter({hasText:'Searching for meetings.'}).waitFor()
    assert.equal(await v.page.evaluate(()=>document.activeElement?.dataset.testid),'button-search-words')
    release();await status.filter({hasText:'No exact match. 1 meeting found.'}).waitFor()
    await v.id('finder-inexact').filter({hasText:'No exact match'}).waitFor()
    await v.search('Brunswick');await status.filter({hasText:/^3 meetings found\.$/}).waitFor()
    assert.equal(await v.id('finder-inexact').count(),0)
    await v.id('button-search-online').focus();await v.page.keyboard.press('Enter')
    await status.filter({hasText:'4 meetings found.'}).waitFor()
    assert.equal(await v.page.evaluate(()=>document.activeElement?.dataset.testid),'button-search-online')
    await v.search('Nowhereville');await status.filter({hasText:/No meetings match/}).waitFor()
    assert.equal(await status.count(),1);assert.ok(await status.evaluate(el=>el.__same))
    await close(v)
  })
  await rule('a dropped connection is tried once more, and only once',async()=>{
    const v=await open()
    let before=requests.length
    mode='drop once';await v.search('Brunswick');await v.expect([201,202,204],'after one drop')
    assert.equal(requests.length,before+2)
    before=requests.length;mode='drop';await v.search('Harbourside')
    await v.id('finder-error').waitFor();await v.page.waitForTimeout(1500);mode='ok'
    assert.equal(requests.length,before+2)
    await close(v)
  })
  assert.deepEqual(failed,[])
  mode='ok';requests.length=0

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
  assert.deepEqual([near.get('lat_val'),near.get('long_val'),near.get('geo_width_km')],['-37.81','144.96','25'])
  for(const key of ['geo_lat','geo_lng','geo_width','SearchString']) assert.equal(near.get(key),null)
  await a.until(async()=>(await a.db()).meetingCache.location?.lat===-37.81,'position rounded in the cache')
  assert.doesNotMatch(JSON.stringify(await a.db()),/-37\.8136|144\.9631/,'exact position saved')
  // Everything saved must follow from the rounded point, or it says more than that point does.
  const measured=(await a.db()).meetingCache.meetings.filter(m=>m.distanceKm)
  assert.equal(measured.length,4)
  const {calculateDistance}=await import('../src/lib/location.ts')
  for(const m of measured) assert.equal(m.distanceKm,calculateDistance({lat:-37.81,lng:144.96},m.location),m.name)
  assert.match(await id('meeting-result-bmlt_201').innerText(),/Brunswick · 5 km/)
  console.log('PASS near me sends lat_val, long_val and geo_width_km once per tap; only a rounded point is sent or saved')

  // Venue type decides how a meeting is held; format ids 7 and 8 are on every row and mean nothing.
  before=requests.length
  await id('button-search-online').click()
  await expect([203,204,205,208],'online list')
  assert.deepEqual(requests.at(-1).getAll('venue_types[]'),['2','3'])
  assert.equal(requests.at(-1).get('lat_val'),null)
  const formats=Object.fromEntries((await a.db()).meetingCache.meetings.map(m=>[m.id.slice(5),m.format]))
  assert.deepEqual(formats,{202:'in-person',203:'online',204:'hybrid',205:'online',208:'online'})
  assert.match(await id('meeting-result-bmlt_203').innerText(),/11:00\s+PM[^]*Online · 8:00 PM Perth time · Open meeting · Discussion/)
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
  assert.match(await sheet.innerText(),/Today at 11:00 PM your time · 8:00 PM Perth time · every Wednesday/)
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
  assert.equal(await a.geoCalls(),2,'a second tap must ask where the member is now')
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
  await filter('radius-5',[201,202,204,208],/within 5 km/)
  await id('button-clear-filters').click();await expect([201,202,204,206,208],'all back')
  assert.equal(requests.length,before,'a filter asked the server')
  await id('radius-100').click();await expect([201,202,204,206,208,209],'wider')
  assert.equal(requests.at(-1).get('geo_width_km'),'100')
  assert.equal(requests.length,before+1)
  assert.equal(await a.geoCalls(),2)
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
  assert.equal(await id('button-search-online').getAttribute('aria-disabled'),'true')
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
  // Reading waits its turn behind a save under way. Leaving the page sooner can lose it.
  await a.db()
  await page.goto(base+'privacy.html')
  await a.db(state=>{for(const m of state.meetingCache.meetings){delete m.formatKeys;delete m.timeZone;m.type='other';m.time+=':00'}})
  await page.goto(base+'meetings?tab=finder')
  await expect([201,202,204],'an older cache')
  assert.match(await id('meeting-result-bmlt_201').innerText(),/Brunswick/)
  await id('meeting-result-bmlt_201').click();await sheet.waitFor()
  console.log('PASS results saved by the last version still show and open')
  await close(a)

  // Location refused still leaves a search.
  const cold=await open({geo:'cold'})
  await cold.id('button-use-location').click()
  await cold.page.getByText(/\d+ km/).first().waitFor()
  assert.equal(await cold.geoCalls(),2,'one quick request, then one precise one')
  // A search by words ends the wait, so the phone is not asked again.
  await cold.page.evaluate(()=>{window.__hold=true;window.__locate=null})
  await cold.id('button-search-meetings').click()
  await cold.until(()=>cold.page.evaluate(()=>!!window.__locate),'position asked for')
  await cold.search('brunswick')
  await cold.page.evaluate(()=>window.__locate())
  await cold.page.waitForTimeout(200)
  assert.equal(await cold.geoCalls(),3,'asked again after the member moved on')
  await close(cold)
  console.log('PASS a phone with no recent position is asked once more, precisely, unless the member has moved on')

  const denied=await open({geo:'denied'})
  await denied.id('button-use-location').click()
  await denied.id('finder-error').filter({hasText:/Location was not shared.*suburb or postcode/}).waitFor()
  await denied.search('Brunswick');await denied.expect([201,202,204],'search after a refusal')
  assert.equal(await denied.geoCalls(),1)
  await close(denied)
  console.log('PASS a refused location points to the search field, which still works')

  // NA Australia's list needs no choosing. Going back to it from another region's list is one tap in Settings.
  const settings=await open({path:'settings?section=meeting-search',ready:'settings-meeting-search'})
  requests.length=0
  await settings.id('button-use-na-australia').click()
  await settings.until(async()=>[undefined,NA_AUSTRALIA_LIST].includes((await settings.db()).bmltApiRoot),'back to the built-in list')
  assert.equal(await settings.id('button-use-na-australia').count(),0)
  await settings.page.goto(base+'meetings')
  await settings.id('meetings-sentence').waitFor()
  await settings.page.locator('[data-testid^="meeting-result-bmlt_5"]').first().waitFor()
  assert.equal(requests.length,0,'the old list was still asked')
  assert.equal(await settings.geoCalls(),0)
  await close(settings)
  console.log('PASS going back to NA Australia in Settings brings its meetings up with nothing more to do')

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
  await guest.page.locator('[data-testid^="meeting-result-"]').first().waitFor()
  assert.equal(await guest.page.locator('[data-testid^="button-star-"]').count(),0,'nowhere to keep a star before setup')
  assert.equal(await guest.geoCalls(),0)
  await close(guest)
  assert.equal(requests.length,0)
  console.log('PASS guest meetings show the list and ask for no location')

  // How it looks: both themes, three phones and one on its side, then text at twice the size.
  let looks=0
  for(const theme of ['dark','light']){
    const v=await open({colorScheme:theme}), bare=await open({list:NA_AUSTRALIA_LIST,colorScheme:theme}), s=await open({colorScheme:theme})
    for(const [width,height] of [[320,680],[360,740],[390,844],[740,360]]){
      const look=async(c,name)=>{
        await c.page.evaluate(light=>document.documentElement.classList.toggle('light',light),theme==='light')
        await c.page.waitForTimeout(150)
        // Colours fade when the theme or a button changes. Half way through, they are nobody's colours to measure.
        await c.page.waitForFunction(()=>!document.getAnimations().some(a=>a instanceof CSSTransition&&a.playState==='running'))
        const report=await c.page.evaluate(async()=>{
          const audit=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
          const low=[...document.querySelectorAll('[data-testid=meetings-find] :is(a,button,input),[data-testid=meeting-sheet] :is(a,button,input)')]
            .filter(el=>el.getClientRects().length).map(el=>{const box=el.getBoundingClientRect();return [el.dataset.testid,Math.round(box.width*10)/10,Math.round(box.height*10)/10]}).filter(([,wide,tall])=>wide<44||tall<44)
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
      if(width===320||width===390){
        const sheet=s.id('meeting-sheet'), shut=async()=>{await s.page.keyboard.press('Escape');await sheet.waitFor({state:'hidden'})}
        await s.page.setViewportSize({width,height});await seed(s,soon,'')
        await s.id('home-meetings').evaluate(el=>el.scrollIntoView());await look(s,'home-soon')
        await s.page.goto(base+'meetings?tab=mine');await s.id('meetings-mine').waitFor();await look(s,'saved')
        await s.id('button-open-saved-bmlt_301').click();await sheet.waitFor();await look(s,'sheet-closed');await shut()
        await s.search('Joinery');await s.expect([210,211],'joining');await s.id('meeting-result-bmlt_210').click();await sheet.waitFor();await look(s,'sheet-no-link');await shut()
        await s.search('Harbourside');await s.expect([207],'inexact');await top(s);await look(s,'inexact')
        await s.search('Halfweek');await s.id('meeting-cache-age').filter({hasText:/missing/}).waitFor()
        await s.id('button-filters').click();await s.id('filter-day-6').click();await s.id('button-filters').click();await top(s);await look(s,'cut-short')
        await s.id('button-clear-filters').click()
      }
      if(width!==740){
        await v.page.evaluate(()=>{document.documentElement.style.fontSize='200%'})
        await v.id('button-filters').click();await top(v);await look(v,'large-text')
      }
    }
    await close(v);await close(bare);await close(s)
  }
  console.log(`PASS ${looks} views: axe WCAG A/AA zero, no sideways scroll, every finder control at least 44px, text at 200%`)
  assert.deepEqual(external,[])
  console.log('PASS no request left for anywhere but the chosen meeting list')
}finally{await browser.close();server.httpServer.close()}
