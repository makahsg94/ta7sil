import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const args=process.argv.slice(2); const arg=(n,d)=>{const i=args.indexOf('--'+n);return i>=0&&args[i+1]?args[i+1]:d}
const base=arg('base','https://ta7sil-v2.pages.dev'), user=arg('user'), pass=arg('pass'), port=Number(arg('port','9850'))
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(ev)=>{const x=JSON.parse(ev.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}))?.result?.value
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true})
await send('Page.navigate',{url:base+'/login'}); await sleep(1500)
console.log('login',await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`))
console.log('dash status',await ev(`fetch('/api/dashboard',{credentials:'same-origin'}).then(r=>r.status)`))
await send('Page.navigate',{url:base+'/dashboard'}); await sleep(3500)
console.log('page',await ev(`JSON.stringify({t:document.body.innerText.replace(/\\s+/g,' ').slice(0,120)})`))
console.log('keys',await ev(`(async()=>{const db=await new Promise((res,rej)=>{const r=indexedDB.open('tahsil-offline',1);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});const g=db.transaction('content','readonly').objectStore('content').getAllKeys();return await new Promise(r=>{g.onsuccess=()=>r(JSON.stringify(g.result));g.onerror=()=>r('err')})})()`))
chrome.kill()
