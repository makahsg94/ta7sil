import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const BASE=process.argv[2], user=process.argv[3], pass=process.argv[4], port=Number(process.argv[5]||9992)
const EXAM='exam-practice-01'
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}))?.result?.value
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true})
await send('Page.navigate',{url:BASE+'/login'}); await sleep(2500)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
const start=await ev(`fetch('/api/exams/${EXAM}/attempts',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({types:['mcq'],counts:{mcq:3}})}).then(r=>r.json())`)
const aid=start?.attemptId
await send('Page.navigate',{url:`${BASE}/attempts/${aid}`}); await sleep(6000)
const dom=await ev(`(()=>{const rows=[...document.querySelectorAll('*')].filter(e=>e.children.length===0&&/^(المعاملات التجارية فقط|سلوك الفرد داخل المجتمع)$/.test(e.textContent||''));return JSON.stringify({found:rows.length,parent:rows[0]?rows[0].parentElement.className:'',pparent:rows[0]?rows[0].parentElement.parentElement.className:''})})()`)
const click=await ev(`(()=>{const el=[...document.querySelectorAll('label,button,[role=radio],.opt,.option')].find(e=>/المعاملات التجارية فقط/.test(e.textContent||''));if(!el)return 'none';el.click();return 'clicked '+el.className})()`)
await sleep(3000)
const after=await ev(`JSON.stringify({counter:(document.body.innerText.match(/\\d+ \\/ \\d+ مُجاب/)||[''])[0],badge:(document.body.innerText.match(/اتحفظ|تم الحفظ|محفوظ/)||[''])[0]})`)
const shot=await send('Page.captureScreenshot',{format:'png'}); writeFileSync('/downloads/gate-answered.png',Buffer.from(shot.data,'base64'))
// تأكيد من الخادم إن الإجابة اتخزنت
const api=await ev(`fetch('/api/attempts/${aid}',{credentials:'same-origin'}).then(r=>r.json()).then(j=>JSON.stringify({answers:(j.answers||[]).length,answered:(j.questions||[]).filter(q=>q.answer!=null).length,keys:Object.keys(j).slice(0,8)}))`)
// أوفلاين بعد ما الـSW يجهز
await send('Page.navigate',{url:BASE+'/dashboard'}); await sleep(6000)
const sw=await ev(`navigator.serviceWorker.ready.then(r=>'ready:'+!!r.active).catch(e=>'err')`)
await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
await send('Page.reload',{}); await sleep(6000)
const offText=await ev(`document.body.innerText.slice(0,200).replace(/\\n/g,' | ')`)
const shot2=await send('Page.captureScreenshot',{format:'png'}); writeFileSync('/downloads/gate-offline2.png',Buffer.from(shot2.data,'base64'))
console.log(JSON.stringify({dom,click,after,api,sw,offText,aid},null,1))
chrome.kill()
