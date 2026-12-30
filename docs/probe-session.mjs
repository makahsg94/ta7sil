import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const BASE=process.argv[2], user=process.argv[3], pass=process.argv[4], port=Number(process.argv[5]||10030)
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>{const r=await Promise.race([send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}),new Promise(res=>setTimeout(()=>res({timeout:true}),5000))]);return r?.timeout?'<timeout>':r?.result?.value}
const logs=[]; ws.addEventListener('message',(e)=>{const x=JSON.parse(e.data); if(x.method==='Runtime.consoleAPICalled') logs.push(x.params.type+': '+x.params.args.map(a=>String(a.value??a.description??'')).join(' ').slice(0,150)); if(x.method==='Runtime.exceptionThrown') logs.push('EXC '+(x.params.exceptionDetails.exception?.description||'').slice(0,150))})
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Page.navigate',{url:BASE+'/login'}); await sleep(2500)
const login=await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
const me=await ev(`fetch('/api/auth/me',{credentials:'same-origin'}).then(r=>r.status)`)
await send('Page.navigate',{url:BASE+'/dashboard'}); await sleep(6000)
const state=await ev(`JSON.stringify({url:location.pathname,ls:Object.keys(localStorage),cached:(localStorage.getItem('tahsil:user')||'').slice(0,60),txt:document.body.innerText.slice(0,50).replace(/\\n/g,' | ')})`)
await ev(`navigator.serviceWorker.ready.then(()=>1)`)
await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
await send('Page.reload',{}); await sleep(7000)
const off=await ev(`JSON.stringify({url:location.pathname,txt:document.body.innerText.slice(0,180).replace(/\\n/g,' | ')})`)
console.log(JSON.stringify({login,me,state,offline:off,logs:logs.slice(0,6)},null,1))
chrome.kill()
