import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const BASE=process.argv[2], user=process.argv[3], pass=process.argv[4], port=Number(process.argv[5]||9990)
const LAW='62285d22-8b5c-44af-a080-2852075310a2', CHAPTER='366c4092-562d-4cf4-8722-cfa308208b82', EXAM='exam-practice-01'
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}))?.result?.value
let errs=[]; ws.addEventListener('message',(e)=>{const x=JSON.parse(e.data); if(x.method==='Runtime.exceptionThrown') errs.push((x.params.exceptionDetails.exception?.description||x.params.exceptionDetails.text).slice(0,160))})
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true})
const out=[]
const visit=async(label,path,wait=4000)=>{errs=[]; await send('Page.navigate',{url:BASE+path}); await sleep(wait)
  const info=JSON.parse(await ev(`JSON.stringify({t:document.body.innerText.slice(0,120).replace(/\\n/g,' | '),len:document.body.innerText.length})`))
  const shot=await send('Page.captureScreenshot',{format:'png'}); writeFileSync(`/downloads/gate-${label}.png`,Buffer.from(shot.data,'base64'))
  out.push({label,path,...info,errs:[...errs]})}
await send('Page.navigate',{url:BASE+'/login'}); await sleep(2500)
const st=await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
out.push({label:'login-api',status:st})
await visit('dashboard','/dashboard',6000)
await visit('subjects','/subjects',5000)
await visit('subject',`/subjects/${LAW}`,5000)
await visit('lesson',`/subjects/${LAW}/chapters/${CHAPTER}`,6000)
await visit('exam-intro',`/exams/${EXAM}`,5000)
// بدء محاولة وحل سؤال
const start=await ev(`fetch('/api/exams/${EXAM}/attempts',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({types:['mcq'],counts:{mcq:3}})}).then(r=>r.json())`)
const aid=start?.attemptId
await visit('take',`/attempts/${aid}`,6000)
const click=await ev(`(()=>{const b=document.querySelector('.option, .answer-option, label.option, [role=radio]'); if(!b) return 'no option'; b.click(); return 'clicked'})()`)
await sleep(2500)
const saved=await ev(`document.body.innerText.match(/تم الحفظ|محفوظ|اتحفظ/g)?.slice(0,2).join(',')||'no save badge'`)
out.push({label:'answer-click',click,saved})
await ev(`fetch('/api/attempts/${aid}/submit',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:'{}'}).then(r=>r.status)`)
await visit('review',`/attempts/${aid}/review`,6000)
await visit('notifications','/notifications',4000)
// أوفلاين: قطع الشبكة والتنقل
await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
await send('Page.navigate',{url:BASE+'/dashboard'}); await sleep(5000)
const off=await ev(`document.body.innerText.slice(0,160).replace(/\\n/g,' | ')`)
const shot=await send('Page.captureScreenshot',{format:'png'}); writeFileSync('/downloads/gate-offline.png',Buffer.from(shot.data,'base64'))
out.push({label:'offline',text:off})
await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
console.log(JSON.stringify(out,null,1))
chrome.kill()
