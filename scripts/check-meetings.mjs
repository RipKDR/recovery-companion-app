// Synthetic BMLT and geolocation fixtures only; all network routes stay local/loopback.
import { NA_MEETINGS, serveNaList } from './na-list.mjs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {preview} from 'vite'
import {askIfOn, nextWeeklyStart, nextOccurrence, weeklyMinutes, dayLabel, AA_FINDER_URL, NA_AUSTRALIA_MEETINGS} from '../src/components/meetings/meeting-utils.ts'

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
{
  const hall={name:'Sample Hall'}
  const ask=(day,time,now,more={},options={})=>askIfOn({id:'x',dayOfWeek:day,time,name:'Side Door',program:'NA',format:'in-person',location:hall,...more},{now,...options})
  const evening=new Date(2026,11,23,18,45) // Wednesday
  assert.deepEqual(ask(3,'19:00',evening,{},{from:'Test'}),{title:'Is it on tonight?',text:'Hi, it’s Test. Do you know if Side Door is on tonight at 7:00 PM?'})
  assert.equal(ask(3,'12:30',new Date(2026,11,23,9)).title,'Is it on today?')
  assert.match(ask(4,'19:00',evening).text,/on tomorrow at 7:00 PM\?$/)
  assert.deepEqual(ask(5,'10:00',evening),{title:'Is it still on?',text:'Hi. Do you know if Side Door is still on for Friday 25 December at 10:00 AM?'})
  assert.match(ask(4,'00:15',evening).text,/is still on for Thursday 24 December at 12:15 AM/,'just after midnight is never "tonight" or "tomorrow"')
  assert.match(ask(3,'18:30',evening,{},{start:new Date(2026,11,23,18,30)}).text,/is on right now\?$/)
  assert.match(ask(3,'19:00',evening,{timeZone:'Australia/Perth'}).text,/tonight at 10:00 PM \(7:00 PM Perth time\)\?$/)
  const privateWords='Hi. Do you know if the 7:00 PM one is on tonight?'
  assert.equal(ask(3,'19:00',evening,{},{discreet:true,from:'Test'}).text,privateWords)
  assert.equal(ask(3,'19:00',evening,{format:'online'},{discreet:true}).text,'Hi. Do you know if the 7:00 PM online one is on tonight?')
  assert.equal(ask(5,'10:00',evening,{},{discreet:true}).text,'Hi. Do you know if the 10:00 AM one is still on for Friday 25 December?')
  for(const location of [{name:'',address:'1 Sample Street'},undefined,'Sample Hall, Brunswick']){
    assert.equal(ask(3,'19:00',evening,{format:'hybrid',location},{discreet:true,from:'Test'}).text,privateWords)
  }
  assert.equal(ask(3,'19:00',evening,{timeZone:'Australia/Perth'},{discreet:true,from:'Test'}).text,'Hi. Do you know if the 10:00 PM (my time) one is on tonight?')
  assert.deepEqual(ask(9,'19:00',evening),{title:'Is it still on?',text:'Hi. Do you know if Side Door is still on?'},'no real day, so none is made up')
  assert.equal(ask(3,'7pm',evening,{},{discreet:true,from:'Test'}).text,'Hi. Do you know if it is still on?')
  assert.equal(ask(3,'Room 4',evening,{},{start:new Date(2026,11,23,19),discreet:true,from:'Test'}).text,privateWords)
  assert.match(ask(3,'19:00',evening,{name:''}).text,/if the meeting is on tonight/)
  console.log('PASS ordinary dates and zones; discreet drafts omit names, addresses, venues and zone cities')
}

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
  const day=new Intl.DateTimeFormat('en-US',{weekday:'short',timeZone:'Australia/Melbourne'}).format(new Date())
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
async function runContext({geo='grant',onboard=true,path='',viewport={width:360,height:740},colorScheme='dark'}={}){
  const context=await browser.newContext({viewport,colorScheme,timezoneId:'Australia/Melbourne',reducedMotion:'reduce',isMobile:true,hasTouch:true})
  context.setDefaultTimeout(9000)
  await context.addInitScript(({geo})=>{
    window.__phoneAttempts=0
    document.addEventListener('click',event=>{if(event.target.closest?.('a[href^="tel:"],a[href^="sms:"]')){window.__phoneAttempts++;event.preventDefault()}},true)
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
// Exercise the file a member actually downloads, not a store fixture with stars in the wrong collection.
async function checkTransfer(from, home, other){
  await from.id(`button-reminder-${home}`).tap()
  await from.until(async()=> (await from.state()).meetingCache.meetings.some(m=>m.id===home&&m.reminderEnabled),'source has a reminder')
  const source=await from.state()
  assert.equal(source.meetings.length,0,'these stars live only in the finder')
  const suffix=source.bmltApiRoot ? `@${source.bmltApiRoot}` : ''
  await from.page.goto(base+'settings')
  await from.id('button-backup').tap()
  await from.id('input-passphrase').fill('synthetic-passphrase')
  await from.id('input-confirm-passphrase').fill('synthetic-passphrase')
  const [file]=await Promise.all([from.page.waitForEvent('download'),from.id('button-create-backup').tap()])
  const chunks=[]
  for await(const part of await file.createReadStream()) chunks.push(part)
  const to=await runContext({geo:'denied'})
  await to.page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await to.context.setOffline(true)
  const restore=async(expected)=>{
    await to.page.goto(base+'settings')
    await to.id('button-import').tap()
    await to.id('input-file').setInputFiles({name:'synthetic.enc',mimeType:'application/octet-stream',buffer:Buffer.concat(chunks)})
    await to.id('input-import-passphrase').fill('synthetic-passphrase')
    await to.id('button-import-confirm').tap()
    await to.id('button-import-confirm').waitFor({state:'hidden'})
    await to.page.goto(base+'meetings')
    await to.id('meetings-find').waitFor()
    const rows=to.page.locator('[data-testid^="saved-meeting-"]')
    assert.equal(await rows.count(),2,'both finder stars must survive encrypted transfer offline')
    assert.equal(await rows.first().getAttribute('data-testid'),`saved-meeting-${expected}${suffix}`)
    assert.equal(await rows.getByText('Home group',{exact:true}).count(),1)
    assert.match(await rows.first().innerText(),/Home group/)
    assert.equal(await rows.locator('[aria-pressed="true"]').count(),0)
    const s=await to.state()
    assert.equal(s.bmltApiRoot,undefined);assert.equal(s.bmltApiKey,undefined)
    assert.equal(s.meetingCache?.location,undefined)
    assert.equal(s.settings.meetingPlace,undefined)
    assert.equal(s.settings.meetingPlan,undefined)
    assert.deepEqual(s.meetingSearchFilters,{})
    assert.equal(await to.page.evaluate(()=>window.__geo.calls),0)
    const kept=[...s.meetings,...(s.meetingCache?.meetings??[])]
    assert.equal(kept.length,2,'no duplicate or unstarred search results')
    assert.ok(kept.every(m=>m.isFavorite&&!m.reminderEnabled&&m.distanceKm===undefined))
    assert.deepEqual(kept.filter(m=>m.isHomeGroup).map(m=>m.id),[expected+suffix])
  }
  await restore(home)
  await restore(home)
  await to.id(`button-open-saved-${other}${suffix}`).tap()
  await to.page.getByRole('button',{name:/Make this my home group/}).tap()
  await to.until(async()=>{
    const s=await to.state()
    return [...s.meetings,...(s.meetingCache?.meetings??[])].some(m=>m.isHomeGroup&&m.id===other+suffix)
  },'local choice saved')
  await restore(other)
  assert.deepEqual(to.pageErrors,[])
  await to.context.setOffline(false);await to.context.close()
  console.log('PASS offline encrypted transfer: two stars, one home, repeat restore, local choice wins, no reminder or search data')
}
// The visible viewport ends at the navigation bar, not at innerHeight. Playwright tap alone scrolls into view.
async function checkToday(width,height,colorScheme){
  const phone=await runContext({viewport:{width,height},colorScheme})
  const {context,page,id,until,state}=phone
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await page.clock.setFixedTime(new Date('2026-12-23T18:45:00+11:00'))
  await page.goto(base+'privacy.html')
  await page.evaluate(()=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('keyval-store')
    request.onerror=reject
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction('keyval','readwrite'),table=tx.objectStore('keyval'),key='recovery-companion-storage',read=table.get(key)
      read.onsuccess=()=>{
        const record=JSON.parse(read.result),s=record.state,stamp='2026-12-20T09:00:00Z'
        s.profile.cleanDate='2026-05-23T00:00:00+10:00'
        s.fellowshipContacts={sam:{id:'sam',name:'Sam Example',phone:'0491570006',relationshipType:'sponsor',createdAtISO:stamp,updatedAtISO:stamp}}
        for(let i=1;i<=40;i++)s.stepAnswers[`1:q${i}`]={stepNumber:1,questionId:`q${i}`,answer:`Synthetic line ${i}`,updatedAtISO:stamp}
        table.put(JSON.stringify(record),key)
      }
      tx.oncomplete=()=>{db.close();resolve()};tx.onerror=reject
    }
  }))
  await page.goto(base)
  const row=id('home-meeting-bmlt_5400'), go=id('home-going')
  await row.waitFor()
  await page.evaluate(()=>document.fonts.ready)
  assert.match(await page.locator('#sobriety-heading').innerText(),/7 months/)
  assert.match((await row.innerText()).replace(/\s+/g,' '),/7:00 PM.*Back Room Brunswick/)
  assert.equal(await id('one-to-call-phone').getAttribute('href'),'tel:0491570006')
  for(const el of [id('one-to-call-phone'),row,go,id('nav-emergency')]){
    const hit=await el.evaluate(node=>{
      const {left,top,bottom,width,height}=node.getBoundingClientRect()
      const edge=node.closest('nav')?innerHeight:document.querySelector('nav[aria-label="Main navigation"]').getBoundingClientRect().top
      return scrollY===0&&width>=44&&height>=44&&top>=0&&bottom<=edge&&node.contains(document.elementFromPoint(left+width/2,top+height/2))
    })
    assert.ok(hit,`${width}: ${await el.getAttribute('data-testid')} must be tappable without scrolling`)
  }
  await context.setOffline(true)
  await go.tap()
  await until(async()=> (await state()).settings.meetingPlan?.id==='bmlt_5400','one local plan saved')
  assert.equal(await page.evaluate(()=>scrollY),0)
  assert.deepEqual((await state()).meetings,[],'a plan is not an attendance')
  assert.equal((await state()).meetingCache?.meetings.some(m=>m.isFavorite||m.reminderEnabled)??false,false)
  assert.equal(await page.evaluate(()=>window.__phoneAttempts),0)
  await page.reload();await row.waitFor()
  assert.equal(await go.getAttribute('aria-pressed'),'true')
  await id('home-going-1').tap()
  await until(async()=> (await state()).settings.meetingPlan?.id==='bmlt_5401','replaced, not duplicated')
  assert.equal(await go.getAttribute('aria-pressed'),'false')
  await id('home-going-1').press('Enter')
  await until(async()=> !(await state()).settings.meetingPlan,'keyboard undo saved')
  // A plan on a meeting below the top three still offers a way to undo it.
  await page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open('keyval-store')
    request.onerror = reject
    request.onsuccess = () => {
      const db = request.result, tx = db.transaction('keyval', 'readwrite'), table = tx.objectStore('keyval'),
        key = 'recovery-companion-storage', read = table.get(key)
      read.onsuccess = () => {
        const record = JSON.parse(read.result)
        record.state.settings.meetingPlan = { id: 'bmlt_5403', start: new Date('2026-12-23T20:30:00+11:00').getTime() }
        table.put(JSON.stringify(record), key)
      }
      tx.oncomplete = () => { db.close(); resolve() }
      tx.onerror = reject
    }
  }))
  await page.reload(); await row.waitFor()
  await id('home-going-undo').tap()
  await until(async()=> !(await state()).settings.meetingPlan,'a plan below the top three can be undone')
  await page.reload(); await row.waitFor()
  await go.tap()
  await until(async()=> (await state()).settings.meetingPlan?.id==='bmlt_5400','plan saved before changing modes')
  await page.goto(base+'settings');await id('switch-discreet-mode').tap()
  await until(async()=> (await state()).settings.discreetMode,'discreet on')
  await page.goto(base);await row.waitFor()
  assert.equal(await page.locator('[data-testid^="home-going"],main a[href^="tel:"]').count(),0)
  assert.doesNotMatch(await page.locator('main').innerText(),/Sam|Brunswick|Victoria|Back Room|days clean|Synthetic line|Tap Going/)
  await id('nav-emergency').tap();await page.locator('[data-talk-heading]').waitFor()
  assert.equal(await page.evaluate(()=>window.__phoneAttempts),0)
  await page.keyboard.press('Escape')
  await page.goto(base+'settings');await id('switch-discreet-mode').tap()
  await until(async()=> !(await state()).settings.discreetMode,'discreet off')
  await page.clock.setFixedTime(new Date('2026-12-30T18:45:00+11:00'))
  await page.goto(base);await row.waitFor()
  assert.equal(await go.getAttribute('aria-pressed'),'false','last week is not this week')
  // A late meeting still running after midnight keeps its undo button.
  await serveNaList(context,NA_MEETINGS.map(r=>r.id_bigint==='5400'?{...r,start_time:'23:50:00'}:r))
  await context.setOffline(false)
  await page.clock.setFixedTime(new Date('2026-12-30T23:00:00+11:00'))
  await page.reload();await row.getByText('11:50').waitFor()
  await go.tap()
  await until(async()=> Boolean((await state()).settings.meetingPlan),'late plan saved')
  await page.clock.setFixedTime(new Date('2026-12-31T00:05:00+11:00'))
  await page.reload();await row.waitFor()
  await go.tap()
  await until(async()=> !(await state()).settings.meetingPlan,'a plan can be undone after midnight')
  assert.deepEqual(phone.pageErrors,[])
  await context.setOffline(false);await context.close()
  console.log(`PASS ${width}x${height}: seven months, 40 answers, no-scroll call and meeting, private plan offline, undo, discreet, no weekly repeat`)
}
async function finishSetup(page,id){
  await id('input-name').fill('Test')
  await id('input-clean-date').fill('2024-01-01')
  for(const k of ['button-continue-step-1','button-continue-step-2','button-finish-onboarding']) await id(k).click()
}
// Contacts are seeded in the phone's own storage; the click guard in runContext stops any text from opening.
async function checkAsk(width,height,colorScheme){
  const {context,page,id,until,state,pageErrors}=await runContext({viewport:{width,height},colorScheme})
  await context.addInitScript((theme)=>localStorage.setItem('theme',theme),colorScheme)
  const shot=(name)=>process.env.RC_SCREENSHOTS&&page.screenshot({path:`${process.env.RC_SCREENSHOTS}/ask-${name}-${width}-${colorScheme}.png`})
  await page.clock.setFixedTime(new Date('2026-12-23T18:45:00+11:00'))
  const open=async()=>{
    await page.goto(base+'meetings?meeting=bmlt_5400')
    await id('button-ask-if-on').waitFor()
    await page.waitForTimeout(600) // the sheet slides up
  }
  const words='Hi, it’s Test. Do you know if Back Room Brunswick is on tonight at 7:00 PM?'
  await open()
  assert.match(await id('button-ask-if-on').innerText(),/Is it on tonight\?\s+Holiday times can differ/)
  await shot('closed')
  await id('button-ask-if-on').tap()
  assert.equal(await id('ask-if-on-person').count(),0,'nobody saved yet')
  assert.equal(await id('ask-if-on-text').innerText(),words)
  assert.equal(await id('ask-if-on-other').getAttribute('href'),`sms:?body=${encodeURIComponent(words)}`)
  await id('ask-if-on-other').scrollIntoViewIfNeeded()
  await shot('nobody')
  await page.goto(base+'privacy.html')
  await page.evaluate(()=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('keyval-store')
    request.onerror=reject
    request.onsuccess=()=>{
      const db=request.result,tx=db.transaction('keyval','readwrite'),table=tx.objectStore('keyval'),key='recovery-companion-storage',read=table.get(key)
      read.onsuccess=()=>{
        const record=JSON.parse(read.result),stamp='2026-12-20T09:00:00Z'
        const person=(key,name,phone,relationshipType='friend')=>[key,{id:key,name,phone,relationshipType,isEmergencyContact:false,createdAtISO:stamp,updatedAtISO:stamp}]
        record.state.fellowshipContacts=Object.fromEntries([
          person('a','Dani Example','0491570156'),person('b','Sam Example','0491 570 006','sponsor'),person('c','Dani Sample','0491570157'),
          person('d','Robin','0491570158'),person('e','Wilhelmina-Alexandra Longname','0491570159'),person('f','No Number',''),
        ])
        table.put(JSON.stringify(record),key)
      }
      tx.oncomplete=()=>{db.close();resolve()};tx.onerror=reject
    }
  }))
  await context.setOffline(true)
  await open()
  await id('button-ask-if-on').tap()
  const people=id('ask-if-on-person')
  assert.equal(await people.count(),4,'the first four who can be texted')
  assert.equal((await people.first().innerText()).trim(),'Text Sam')
  assert.ok(await id('ask-if-on').evaluate(node=>{const {top,bottom}=node.getBoundingClientRect();return top>=0&&bottom<=innerHeight+1}),'every choice is on screen after one tap')
  await shot('people')
  assert.ok((await people.allInnerTexts()).some(text=>text.trim()==='Text Dani E.'),'two Danis are told apart')
  assert.equal(await people.first().getAttribute('href'),`sms:0491570006?body=${encodeURIComponent(words)}`)
  await people.first().tap()
  assert.equal(await page.evaluate(()=>window.__phoneAttempts),1,'one tap opens one text')
  for(const row of [id('button-ask-if-on'),...await people.all(),id('ask-if-on-other')]){
    const box=await row.boundingBox()
    assert.ok(box.height>=44&&box.x>=0&&box.x+box.width<=width,'a full-size target inside the screen')
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  const call=id('ask-if-on-call').first()
  assert.equal(await call.getAttribute('href'),'tel:0491570006')
  assert.equal(await call.getAttribute('aria-label'),'Call Sam')
  assert.ok((await call.boundingBox()).width>=44)
  // Closing the sheet folds the names away again, without a reload to do it.
  await page.evaluate(()=>{window.__samePage=true})
  await page.keyboard.press('Escape');await id('meeting-sheet').waitFor({state:'hidden'})
  await id('meeting-result-bmlt_5400').first().tap()
  await id('button-ask-if-on').waitFor()
  assert.equal(await page.evaluate(()=>window.__samePage),true)
  assert.equal(await id('ask-if-on').count(),0,'opens folded')
  // Left open: while it is on, and the morning after.
  const comeBack=async(time,title,text)=>{
    await page.clock.setFixedTime(new Date(time))
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
    await id('button-ask-if-on').filter({hasText:title}).waitFor()
    assert.match(await id('ask-if-on-text').innerText(),text)
  }
  await id('button-ask-if-on').tap()
  await comeBack('2026-12-23T19:10:00+11:00','Is it on now?',/Brunswick is on right now\?$/)
  await comeBack('2026-12-24T09:00:00+11:00','Is it still on?',/still on for Wednesday 30 December at 7:00 PM\?$/)
  await page.clock.setFixedTime(new Date('2026-12-23T19:10:00+11:00'))
  await open()
  assert.match(await id('button-ask-if-on').innerText(),/Is it on now\?/,'from Home, a meeting under way is not next week’s')
  assert.match(await id('meeting-sheet').innerText(),/Started at 7:00 PM/)
  await page.clock.setFixedTime(new Date('2026-12-23T18:45:00+11:00'))
  await page.goto(base+'settings');await id('switch-discreet-mode').tap()
  await until(async()=> (await state()).settings.discreetMode,'discreet on')
  await open()
  assert.equal(await id('meeting-sheet').getByText(/Text Sam|Robin|Dani/).count(),0,'no name before the tap')
  await id('button-ask-if-on').tap()
  const preview='Hi. Do you know if the 7:00 PM one is on tonight?'
  assert.equal(await id('ask-if-on-text').innerText(),preview)
  assert.equal(await people.count(),4)
  for(const link of [...await people.all(),id('ask-if-on-other')]){
    const href=await link.getAttribute('href')
    assert.match(href,/^sms:\+?\d*\?body=/)
    assert.equal(decodeURIComponent(href.split('?body=')[1]),preview)
  }
  await shot('discreet')
  assert.deepEqual(pageErrors,[])
  await context.setOffline(false);await context.close()
  console.log(`PASS ${width}x${height}: ask if a meeting is on, exact words shown, offline, nobody saved, discreet, never sent by the app`)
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
  await id('button-filters').click()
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
  await checkTransfer(a,later,first)
  await page.goto(base+'meetings')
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
  assert.match(await gid('meeting-holiday-note').innerText(),/Holiday times can differ/)
  assert.equal(await gid('button-ask-if-on').count(),0,'nobody to ask before setup')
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
  await sp.goto(base+'meetings')
  await sid('input-meeting-search').fill('Brunswick')
  const stars=sp.locator('[data-testid^="button-star-bmlt_5"]')
  await stars.nth(1).waitFor()
  const [one,two]=await stars.evaluateAll(buttons=>buttons.slice(0,2).map(button=>button.dataset.testid.slice('button-star-'.length)))
  for(const meeting of [one,two]) await sid(`button-star-${meeting}`).tap()
  await sid(`button-open-saved-${two}`).tap()
  await sp.getByRole('button',{name:/Make this my home group/}).tap()
  await sp.keyboard.press('Escape');await sid('meeting-sheet').waitFor({state:'hidden'})
  await checkTransfer(setup,two,one)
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
  await checkToday(360,640,'dark')
  await checkToday(390,844,'light')
  await checkAsk(360,640,'dark')
  await checkAsk(390,844,'light')
  assert.deepEqual(external,[])
  console.log('PASS no external requests, calls or texts')
} finally {await browser.close();await server.close()}