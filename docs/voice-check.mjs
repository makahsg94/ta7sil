import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const args=process.argv.slice(2); const arg=(n,d)=>{const i=args.indexOf('--'+n);return i>=0&&args[i+1]?args[i+1]:d}
const base=arg('base','https://ta7sil.pages.dev'), user=arg('user'), pass=arg('pass'), exam=arg('exam','exam-practice-01'), port=Number(arg('port','9910'))
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','--hide-scrollbars','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}))?.result?.value
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:1200,deviceScaleFactor:2,mobile:true})
await send('Page.navigate',{url:base+'/login'}); await sleep(1600)
console.log('login', await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`))
await send('Page.navigate',{url:base+'/exams/'+exam}); await sleep(6000)
const r=await send('Page.captureScreenshot',{format:'png'}); if(r?.data) writeFileSync('/downloads/prod-exam-types.png',Buffer.from(r.data,'base64'))
// essay 1, mcq 2, tf 1
await ev(`(async()=>{const rows=[...document.querySelectorAll('.v2-type-row')];const pick=t=>rows.find(r=>r.innerText.includes(t));const set=(row,n)=>{for(let i=0;i<45;i++){const v=Number(row.querySelector('.v2-type-step b').innerText);if(v===n)break;row.querySelectorAll('button')[v<n?1:0].click();}return v};set(pick('مقالي'),1);set(pick('اختياري'),1);set(pick('صح وغلط'),0);return 'ok'})()`)
await sleep(500)
console.log('rows', await ev(`JSON.stringify([...document.querySelectorAll('.v2-type-row')].map(r=>r.innerText.replace(/\\s+/g,' ')))`))
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/ابدأ الامتحان/.test(x.innerText));if(b)b.click();return !!b})()`)
await sleep(4000)
console.log('attempt', await ev(`JSON.stringify({path:location.pathname,cards:document.querySelectorAll('.q-card').length})`))
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/تسليم/.test(x.innerText));if(b)b.click();return !!b})()`)
await sleep(900)
await ev(`(()=>{const bs=[...document.querySelectorAll('button')].filter(x=>/تسليم|تأكيد|نعم/.test(x.innerText));const last=bs[bs.length-1];if(last)last.click();return !!last})()`)
await sleep(4000)
console.log('after submit', await ev(`location.pathname`))
await send('Page.navigate',{url:base+'/attempts/'+(await ev(`location.pathname.split('/')[2]`))+'/review'}); await sleep(5000)
console.log('voice buttons', await ev(`JSON.stringify([...document.querySelectorAll('.voice-explain')].map(e=>e.innerText.replace(/\\s+/g,' ')))`))
console.log('essay cards', await ev(`document.body.innerText.includes('مقالي') ? 'has-essay-text' : 'no'`))
await ev(`(()=>{const b=document.querySelector('.voice-explain button');if(b)b.click();return !!b})()`)
await sleep(1200)
console.log('after click', await ev(`(document.querySelector('.voice-explain')||{}).innerText||''`))
await ev(`document.querySelectorAll('.voice-explain')[document.querySelectorAll('.voice-explain').length-1].scrollIntoView({block:'center'})`)
await sleep(400)
const r2=await send('Page.captureScreenshot',{format:'png'}); if(r2?.data) writeFileSync('/downloads/prod-essay-voice.png',Buffer.from(r2.data,'base64'))
chrome.kill()
