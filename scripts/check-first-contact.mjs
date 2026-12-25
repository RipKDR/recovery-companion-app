// Production build only. All requests stay on loopback; never follow a phone or message link.
import { serveNaList } from './na-list.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const baseline = process.argv.includes('--baseline')
const html = readFileSync('dist/index.html', 'utf8')
const early = html.includes('id="first-contact"')
const entryFiles = [...html.matchAll(/(?:href|src)="\/(assets\/[^"?]+\.(?:js|css))"/g)].map(match => match[1])
assert.ok(entryFiles.length >= 2)
// Dependency sizes, not a network transfer counter: other downloads may already be in progress.
const criticalFiles = ['index.html', ...early ? [] : entryFiles]
const criticalGzip = criticalFiles.reduce((sum, name) => sum + gzipSync(readFileSync('dist/' + name)).length, 0)
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
assert.equal(new URL(url).hostname, '127.0.0.1')
const browser = await chromium.launch({ channel: process.env.RC_BROWSER || 'chrome', args: ['--disable-background-networking'] })
const numbers = ['1300652820','1800250015','1737','0800628632','03001236600','03009991212','18006624357']
const open = '#first-contact > summary, [data-testid="nav-emergency"]'
const external = []
async function fresh(width, blocked = false) {
  const ctx = await browser.newContext({viewport:{width,height:width === 360 ? 740 : 844}, isMobile:true,hasTouch:true,
    colorScheme:width===360?'dark':'light',reducedMotion:'reduce',timezoneId:'Australia/Melbourne',serviceWorkers:'block'})
  ctx.setDefaultTimeout(8000)
  await ctx.route('**/*', (route) => {
    const request = route.request()
    if (!request.url().startsWith(url) || request.url().startsWith(url+'api/')) {
      external.push(true)
      return route.abort()
    }
    if (blocked && !request.isNavigationRequest()) return route.abort()
    return route.continue()
  })
  await serveNaList(ctx)
  const p = await ctx.newPage()
  await p.addInitScript(() => {
    window.dialAttempts = 0
    document.addEventListener('click', e => {
      if (e.target.closest('a[href^="tel:"],a[href^="sms:"]')) {
        e.preventDefault()
        window.dialAttempts++
      }
    },true)
  })
  return p
}
async function sample() {
  const p = await fresh(360)
  try {
    const cdp = await p.context().newCDPSession(p)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
    await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:180,downloadThroughput:240000,uploadThroughput:120000})
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
    await p.goto(url, {waitUntil:'commit'})
    const handle = await p.waitForFunction((selector) => {
      const node = document.querySelector(selector)
      if (!node) return false
      const r = node.getBoundingClientRect()
      const x=r.x+r.width/2, y=r.y+r.height/2
      if (r.height<44 || !node.contains(document.elementFromPoint(x,y))) return false
      return {x,y,at:Math.round(performance.now())}
    },open)
    const target = await handle.jsonValue()
    await p.touchscreen.tap(target.x,target.y)
    const ready = await p.waitForFunction(() => {
      const a=document.querySelector('a[href^="tel:"]')
      if (!a) return false
      const r=a.getBoundingClientRect()
      if (r.height<44 || !a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))) return false
      return Math.round(performance.now())
    })
    const ms = await ready.jsonValue()
    if (early) {
      assert.ok(await p.locator('#first-contact').evaluate(e=>e.open))
      await p.waitForLoadState('load')
      await p.waitForFunction(() => !!document.querySelector('#first-contact[open][data-ready]'))
      assert.ok(await p.locator('#first-contact a').first().isVisible())
      await p.locator('#first-contact > summary').tap()
    } else {
      await p.keyboard.press('Escape')
    }
    await p.getByTestId('input-name').waitFor()
    assert.equal(await p.getByTestId('nav-emergency').count(),1)
    assert.equal(await p.evaluate(()=>window.dialAttempts),0)
    return [target.at,ms]
  } finally { await p.context().close() }
}
async function htmlOnly(width) {
  const p = await fresh(width, true)
  try {
    await p.goto(url)
    const trigger = p.locator('#first-contact > summary')
    if (baseline && !early) {
      assert.equal(await p.locator(open).count(),0)
      console.log('BASELINE no support control with blocked scripts and styles')
      return
    }
    assert.ok(await trigger.isVisible(), 'support must not require the app bundle')
    if (width===390) await p.evaluate(()=>{document.documentElement.style.fontSize='150%'})
    await trigger.focus()
    await p.keyboard.press('Enter')
    const links = p.locator('#first-contact a[href^="tel:"]')
    assert.deepEqual(await links.evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href').slice(4))),numbers)
    assert.ok(await trigger.evaluate(el=>el.offsetHeight>=44 && el.offsetWidth>=44 && el===document.activeElement))
    await p.keyboard.press('Tab')
    assert.ok(await links.first().evaluate(a=>a===document.activeElement))
    assert.ok(await links.evaluateAll(nodes=>nodes.every(a=>a.offsetHeight>=44 && a.scrollWidth<=a.clientWidth+1)))
    if (process.env.RC_SCREENSHOTS) await p.screenshot({path:`${process.env.RC_SCREENSHOTS}/first-contact-${width}.png`})
    await links.last().scrollIntoViewIfNeeded()
    assert.ok(await links.last().evaluate(a=>{
      const r=a.getBoundingClientRect()
      return a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }))
    assert.equal(await p.evaluate(()=>window.dialAttempts),0)
    console.log('PASS HTML alone',width,'focus, seven verified links, sizes, final number reachable')
  } finally {await p.context().close()}
}
async function returningMember() {
  const p = await fresh(360)
  const scripts = Promise.withResolvers()
  try {
    const id = name => p.getByTestId(name)
    await p.goto(url)
    await id('input-name').fill('Sample')
    await id('input-clean-date').fill('2024-01-01')
    for (const name of ['button-continue-step-1','button-continue-step-2','button-finish-onboarding']) await id(name).click()
    await id('nav-home').waitFor()
    await p.goto(url+'contacts')
    await id('nav-home').waitFor()
    const numbers = ['+12025550101','2025550102']
    await p.evaluate(async ([first,second]) => {
      const db=await new Promise((resolve,reject)=>{
        const r=indexedDB.open('keyval-store')
        r.onsuccess=()=>resolve(r.result)
        r.onerror=()=>reject(new Error('fixture database unavailable'))
      })
      try {
        await new Promise((resolve,reject)=>{
          const tx=db.transaction('keyval','readwrite')
          const store=tx.objectStore('keyval')
          const get=store.get('recovery-companion-storage')
          get.onsuccess=()=>{
            const v=JSON.parse(get.result)
            v.state.fellowshipContacts={
              a:{id:'a', name:'Sample Person',phone:first,relationshipType:'sponsor'},
              b:{id:'b', name:'Second Person',phone:second,isEmergencyContact:true},
            }
            store.put(JSON.stringify(v),'recovery-companion-storage')
          }
          tx.oncomplete=resolve
          tx.onabort=()=>reject(new Error('fixture write failed'))
        })
      } finally {db.close()}
    },numbers)
    await p.route(url+'assets/*.js',async route=>{await scripts.promise;await route.continue()})
    await p.goto(url,{waitUntil:'commit'})
    const button=p.locator('#first-contact > summary')
    await button.tap()
    const publicLine=p.locator('#first-contact > div a').first()
    const before=await publicLine.boundingBox()
    assert.equal(await p.locator('#first-people a').count(),0)
    scripts.resolve()
    const contacts=p.locator('#first-people a')
    await contacts.first().waitFor()
    assert.deepEqual(await contacts.evaluateAll(nodes=>nodes.map(el=>el.getAttribute('href').slice(4))),numbers)
    assert.deepEqual(await publicLine.boundingBox(),before,'a visible number moved when contacts loaded')
    assert.ok(await contacts.evaluateAll(nodes=>nodes.every(el=>el.offsetWidth>=44 && el.offsetHeight>=44)))
    assert.doesNotMatch(await p.locator('#first-people').innerText(),/Person/)
    if(process.env.RC_SCREENSHOTS) await p.screenshot({path:`${process.env.RC_SCREENSHOTS}/first-contact-return.png`})
    await button.focus()
    await p.keyboard.press('Enter')
    await id('nav-home').waitFor()
    assert.equal(await p.locator('#first-contact').count(),0)
    assert.ok(await id('nav-emergency').evaluate(el=>el===document.activeElement))
    assert.equal(await p.evaluate(()=>window.dialAttempts),0)
    console.log('PASS two local contacts appeared without moving the public number; focus returned to Talk')
  } finally {scripts.resolve();await p.context().close()}
}
/** Just after a release the server may not have the app's script yet, and may answer with the home page instead. */
async function appNotThereYet() {
  const entry='/'+entryFiles.find(name=>name.endsWith('.js'))
  const visit=async(missing)=>{
    const p=await fresh(390), seen={asked:0}
    await p.context().route((target)=>target.pathname===entry,(route)=>{
      seen.asked++
      return seen.asked<=missing ? route.fulfill({status:200,contentType:'text/html',body:html}) : route.continue()
    })
    await p.goto(url)
    return {p,seen}
  }
  const soon=await visit(2)
  await soon.p.getByTestId('input-name').waitFor({timeout:12000})
  assert.equal(soon.seen.asked,3)
  assert.equal(await soon.p.evaluate(()=>sessionStorage.getItem('app-start-tries')),null)
  await soon.p.context().close()

  const reading=await visit(99)
  await reading.p.locator(open).click()
  await reading.p.waitForTimeout(4000)
  assert.equal(reading.seen.asked,1,'the page was replaced while the numbers were open')
  await reading.p.locator('#first-contact > summary').click()
  await reading.p.waitForTimeout(13000)
  assert.equal(reading.seen.asked,5,'it stops asking')
  assert.equal(await reading.p.locator('#first-contact').count(),1)
  await reading.p.context().close()
  console.log('PASS an app script that is not there yet is asked for again, never while the numbers are open, and not for ever')
}
try {
  const samples=[]
  for (let i=0;i<5;i++) samples.push(await sample())
  const median = col => samples.map(v=>v[col]).sort((a,b)=>a-b)[Math.floor(samples.length/2)]
  console.log('MEASURE',JSON.stringify({samples,triggerMs:median(0),numberMs:median(1),criticalGzip}))
  await htmlOnly(360)
  await htmlOnly(390)
  if (!baseline) await returningMember()
  if (!baseline) await appNotThereYet()
  assert.equal(external.length,0)
} finally {
  await browser.close()
  await server.close()
}
