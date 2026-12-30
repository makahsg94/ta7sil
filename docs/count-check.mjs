import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const args=process.argv.slice(2); const arg=(n,d)=>{const i=args.indexOf('--'+n);return i>=0&&args[i+1]?args[i+1]:d}
const base=arg('base','https://ta7sil.pages.dev'), user=arg('user'), pass=arg('pass'), exam=arg('exam','exam-practice-01'), port=Number(arg('port','9900'))
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','--hide-scrollbars','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}))?.result?.value
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable')
const errs=[]; ws.addEventListener('message',(m)=>{const x=JSON.parse(m.data); if(x.method==='Runtime.exceptionThrown')errs.push((x.params?.exceptionDetails?.exception?.description||'').slice(0,200)); if(x.method==='Log.entryAdded'&&x.params?.entry?.level==='error')errs.push(x.params.entry.text.slice(0,200))})
await send('Emulation.setDeviceMetricsOverride',{width:390,height:1100,deviceScaleFactor:2,mobile:true})
await send('Page.navigate',{url:base+'/login'}); await sleep(1600)
console.log('login', await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`))
await send('Page.navigate',{url:base+'/exams/'+exam}); await sleep(5000)
console.log('body', await ev(`document.body.innerText.replace(/\\s+/g,' ').slice(0,300)`)); console.log('errs', JSON.stringify(errs.slice(0,4))); console.log('rows', await ev(`JSON.stringify([...document.querySelectorAll('.v2-type-row')].map(r=>r.innerText.replace(/\\s+/g,' ')))`))
console.log('total', await ev(`(document.querySelector('.v2-type-head')||{}).innerText||''`))
const r=await send('Page.captureScreenshot',{format:'png'}); if(r?.data) writeFileSync('/downloads/prod-exam-types.png',Buffer.from(r.data,'base64'))
// set essay 0, mcq 3
await ev(`(async()=>{const rows=[...document.querySelectorAll('.v2-type-row')];const pick=(t)=>rows.find(r=>r.innerText.includes(t));const essay=pick('مقالي');if(essay){essay.querySelectorAll('button')[0].click()}const mcq=pick('اختياري');for(let i=0;i<40;i++){const v=Number(mcq.querySelector('.v2-type-step b').innerText);if(v<=3)break;mcq.querySelectorAll('button')[0].click();await new Promise(r=>setTimeout(r,20))}return 'done'})()`)
await sleep(600)
console.log('after', await ev(`JSON.stringify([...document.querySelectorAll('.v2-type-row')].map(r=>r.innerText.replace(/\\s+/g,' ')))`))
const r2=await send('Page.captureScreenshot',{format:'png'}); if(r2?.data) writeFileSync('/downloads/prod-exam-types2.png',Buffer.from(r2.data,'base64'))
const clicked = await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/ابدأ الامتحان/.test(x.innerText));if(!b)return 'no-btn';b.click();return 'clicked'})()`)
await sleep(4000)
console.log('start', clicked, await ev(`JSON.stringify({path:location.pathname, cards:document.querySelectorAll('.q-card').length})`))
chrome.kill()
