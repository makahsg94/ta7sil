/* اختبار عطل حقيقي: نوقّف استجابة الدفعة بعد ما السيرفر يخلصها، ومرة نمنع
   الطلب قبل ما يوصل. المطلوب: مفيش إجابة تضيع، ومفيش تكرار، والتسليم ما يتعلقش. */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const BASE=process.argv[2], user=process.argv[3], pass=process.argv[4], mode=process.argv[5], port=Number(process.argv[6]||10200)
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>{const r=await Promise.race([send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}),new Promise(r2=>setTimeout(()=>r2({timeout:true}),8000))]);return r?.timeout?'<timeout>':r?.result?.value}
let paused=0, failed=0
const MODE=process.argv[5]
ws.addEventListener('message',(e)=>{const x=JSON.parse(e.data);
  if(x.method==='Fetch.requestPaused'){
    const url=x.params.request.url||''
    const isAnswer=url.includes('/api/attempts/')&&url.includes('/answers')
    if(isAnswer){paused++; send('Fetch.failRequest',{requestId:x.params.requestId,errorReason:'Failed'}).then(()=>failed++).catch(()=>{})}
    else if(x.params.responseStatusCode!==undefined){send('Fetch.continueResponse',{requestId:x.params.requestId}).catch(()=>{})}
    else {send('Fetch.continueRequest',{requestId:x.params.requestId}).catch(()=>{})}
  }
})
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true})
await send('Page.navigate',{url:BASE+'/login'}); await sleep(2500)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
await ev(`navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).then(()=>1)`)
const st=await ev(`fetch('/api/exams/exam-practice-02/attempts',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({types:['mcq'],counts:{mcq:3}})}).then(r=>r.json())`)
const aid=st?.attemptId
await send('Page.navigate',{url:`${BASE}/attempts/${aid}`}); await sleep(8000)
const opts=await ev(`document.querySelectorAll('.opt').length`)
// فعّل الاعتراض حسب النوع
if(mode==='drop-response') await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Response'}]})
if(mode==='block-request') await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]})
const clicked=await ev(`(()=>{const o=[...document.querySelectorAll('.opt')];if(!o.length)return 'none';o[0].click();return 'clicked'})()`)
await sleep(2500)   // الدفعة بتطلع بعد ١.٢ ثانية
const duringBlock=await ev(`document.body.innerText.includes('تعذر حفظ الإجابة')?'error-shown':'no-error'`)
await send('Fetch.disable')
await sleep(300)
// الطالب بيكمّل ويسلّم من الواجهة
const submitClick=await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/تسليم/.test(x.textContent||''));if(!b)return 'no-btn';b.click();return 'clicked'})()`)
await sleep(1500)
const confirmClick=await ev(`(()=>{const b=[...document.querySelectorAll('button')].filter(x=>/تسليم|تأكيد|نعم/.test(x.textContent||'')).pop();if(!b)return 'no-confirm';const same=/تسليم/.test(b.textContent||'');b.click();return 'confirm:'+b.textContent.trim().slice(0,20)})()`)
await sleep(9000)
const where=await ev('location.pathname')
console.log(JSON.stringify({mode,aid,opts,clicked,duringBlock,paused,failed,submitClick,confirmClick,where}))
chrome.kill()
