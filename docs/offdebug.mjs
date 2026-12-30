import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const BASE=process.argv[2], user=process.argv[3], pass=process.argv[4], port=Number(process.argv[5]||10010)
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>{const r=await Promise.race([send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}),new Promise(res=>setTimeout(()=>res({timeout:true}),4000))]);return r?.timeout?'<timeout>':r?.result?.value}
const logs=[]; ws.addEventListener('message',(e)=>{const x=JSON.parse(e.data); if(x.method==='Runtime.consoleAPICalled') logs.push(x.params.type+': '+x.params.args.map(a=>String(a.value??a.description??'')).join(' ').slice(0,180)); if(x.method==='Runtime.exceptionThrown') logs.push('EXC '+(x.params.exceptionDetails.exception?.description||x.params.exceptionDetails.text).slice(0,180))})
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Page.navigate',{url:BASE+'/login'}); await sleep(2500)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
await send('Page.navigate',{url:BASE+'/dashboard'}); await sleep(5000)
const idb=await ev(`new Promise(res=>{const r=indexedDB.open('tahsil-offline');r.onerror=()=>res('idb err '+r.error);r.onsuccess=()=>{const db=r.result;try{const names=[...db.objectStoreNames];const t=db.transaction('content','readonly');const g=t.objectStore('content').getAllKeys();g.onsuccess=()=>res(JSON.stringify({db:db.name,stores:names,keys:g.result}));g.onerror=()=>res('get err')}catch(e){res('tx err '+e.message)}}})`)
const swr=await ev(`navigator.serviceWorker.getRegistrations().then(rs=>rs.length)`)
await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
logs.length=0
await send('Page.reload',{}); await sleep(7000)
const txt=await ev(`document.body.innerText.slice(0,80).replace(/\n/g,' | ')`)
const idb2=await ev(`new Promise(res=>{const r=indexedDB.open('tahsil-offline');r.onsuccess=()=>{const db=r.result;const t=db.transaction('content','readonly');const g=t.objectStore('content').get('/auth/me');g.onsuccess=()=>res(g.result?JSON.stringify({savedAt:g.result.savedAt,user:g.result.data&&g.result.data.user&&g.result.data.user.username}):'no /auth/me')};r.onerror=()=>res('idb err')})`)
console.log(JSON.stringify({base:BASE,idb,swRegistrations:swr,offlineText:txt,idbAfter:idb2,logs:logs.slice(0,10)},null,1))
chrome.kill()
