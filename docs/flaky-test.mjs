import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const BASE=process.argv[2], user=process.argv[3], pass=process.argv[4], port=Number(process.argv[5]||10190)
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>{const r=await Promise.race([send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}),new Promise(r2=>setTimeout(()=>r2({timeout:true}),7000))]);return r?.timeout?'<timeout>':r?.result?.value}
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true})
await send('Page.navigate',{url:BASE+'/login'}); await sleep(2500)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
const st=await ev(`fetch('/api/exams/exam-practice-03/attempts',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({types:['mcq'],counts:{mcq:3}})}).then(r=>r.json())`)
const aid=st?.attemptId
await send('Page.navigate',{url:`${BASE}/attempts/${aid}`}); await sleep(9000)
// اضغط إجابتين بسرعة
const clicks=await ev(`(()=>{const opts=[...document.querySelectorAll('.opt')];if(opts.length<6)return 'not enough opts '+opts.length;opts[0].click();return 'clicked'})()`)
// اقطع الشبكة قبل ما الدفعة تطلع
await send('Network.setBlockedURLs',{urls:['*/api/attempts/*/answers*']})
await sleep(1200)
const blockedToast=await ev(`document.body.innerText.includes('تعذر حفظ الإجابة')?'saw-error-toast':'no-toast'`)
await send('Network.setBlockedURLs',{urls:[]})
await sleep(500)
// دوس تسليم من الواجهة (بيصفّي الطابور الأول)
const submitClick=await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/تسليم/.test(x.textContent||''));if(!b)return 'no submit btn';b.click();return 'clicked submit'})()`)
await sleep(8000)
console.log(JSON.stringify({aid,clicks,blockedToast,submitClick,url:await ev('location.pathname')}))
chrome.kill()
