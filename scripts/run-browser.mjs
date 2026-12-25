// Built production preview only. pnpm build && pnpm exec playwright-core install chromium-headless-shell
// Quoted custom tests or defaults. RC_SCREENSHOTS: optional output directory. No real data, external routing or device deployment.
import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import os from 'node:os'
const root=fileURLToPath(new URL('..',import.meta.url))
if(!existsSync(join(root,'dist','index.html'))) throw Error('Run pnpm build first')
const defaults=['talk-load','first-contact','support','personal','pocket','resilience','meetings','drafts','guide-privacy','sponsor-privacy','sponsor-separation','sponsor-revocation','walk','avatar','together','world','finder','reflections','colours']
const names=process.argv.slice(2).length?process.argv.slice(2):defaults
const out=process.env.RC_SCREENSHOTS||join(os.tmpdir(),'recovery-audit-'+Date.now())
const queue=[...names], results=[]
async function run(){while(queue.length){const name=queue.shift(),t=Date.now()
 if(!defaults.includes(name)){results.push({name,code:1,ms:0});console.error('Unknown or non-allowlisted suite',name);process.exitCode=1;return}
 const args=[...(name==='sponsor-revocation'?['--experimental-test-module-mocks']:['--experimental-strip-types']),`scripts/check-${name}.mjs`]
 const child=spawn(process.execPath,args,{cwd:root,env:{...process.env,TZ:'Australia/Melbourne',PLAYWRIGHT_CORE:process.env.PLAYWRIGHT_CORE||join(root,'node_modules','playwright-core'),RC_SCREENSHOTS:join(out,name)},timeout:240000})
 let log='';for(const s of [child.stdout,child.stderr])s.on('data',b=>log+=b)
 const code=await new Promise(resolve=>child.on('close',resolve)); const ms=Date.now()-t
 console.log(name,code===0?'PASS':'FAIL',ms,'ms'); if(code!==0){console.error(log.slice(-2500));process.exitCode=1}
 results.push({name,code,ms})
}}
await Promise.all(Array.from({length:2},run));console.log('Screened',results.length,'suites; evidence',out,'elapsed',results.reduce((s,x)=>s+x.ms,0),'ms CPU sum')
