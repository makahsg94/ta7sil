import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const BASE=process.argv[2], user=process.argv[3], pass=process.argv[4], port=Number(process.argv[5]||10130)
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>{const r=await Promise.race([send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}),new Promise(r2=>setTimeout(()=>r2({timeout:true}),6000))]);return r?.timeout?'<timeout>':r?.result?.value}
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true})
await send('Page.navigate',{url:BASE+'/login'}); await sleep(2500)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
const st=await ev(`fetch('/api/exams/exam-practice-01/attempts',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({types:['mcq'],counts:{mcq:3}})}).then(r=>r.json())`)
const aid=st?.attemptId
await send('Page.navigate',{url:`${BASE}/attempts/${aid}`}); await sleep(6000)
const clicked=await ev(`(()=>{const els=[...document.querySelectorAll('.opt')];if(!els.length)return 'no .opt';els[0].click();const els2=[...document.querySelectorAll('.opt')];if(els2[3])els2[3].click();return 'clicked '+els.length})()`)
await sleep(4000)
const api=await ev(`fetch('/api/attempts/${aid}',{credentials:'same-origin'}).then(r=>r.json()).then(j=>JSON.stringify({answers:j.answers}))`)
console.log(JSON.stringify({aid,clicked,api}))
chrome.kill()
