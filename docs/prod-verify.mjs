import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
const args=process.argv.slice(2); const arg=(n,d)=>{const i=args.indexOf('--'+n);return i>=0&&args[i+1]?args[i+1]:d}
const base=arg('base','https://ta7sil.pages.dev'), phase=arg('phase','check'), user=arg('user'), pass=arg('pass'), port=Number(arg('port','9870'))
const profile=arg('profile','/tmp/prod-profile'); mkdirSync(profile,{recursive:true})
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','--hide-scrollbars','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(ev)=>{const x=JSON.parse(ev.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId)
const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}))?.result?.value
const errors=[]
ws.addEventListener('message',(m)=>{const x=JSON.parse(m.data); if(x.method==='Runtime.exceptionThrown')errors.push('EXC '+(x.params?.exceptionDetails?.exception?.description||'').slice(0,160)); if(x.method==='Log.entryAdded'&&x.params?.entry?.level==='error')errors.push('LOG '+(x.params.entry.text||'').slice(0,160)); if(x.method==='Runtime.consoleAPICalled'&&x.params?.type==='error')errors.push('CON '+(x.params.args||[]).map(a=>a.value||a.description||'').join(' ').slice(0,160))})
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true})
const go=async(p,w=2600)=>{await send('Page.navigate',{url:base+p}); await sleep(w)}
const state=async()=>await ev(`(async()=>{const cs=await caches.keys().catch(()=>[]);return JSON.stringify({path:location.pathname,title:document.title,chars:document.body.innerText.replace(/\\s+/g,' ').length,sw:!!navigator.serviceWorker.controller,caches:cs})})()`)
await go('/',3000)
console.log('phase',phase,'home',await state())
if(phase==='check'){
  console.log('login',await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`))
  for(const p of ['/dashboard','/subjects','/subjects/62285d22-8b5c-44af-a080-2852075310a2','/subjects/62285d22-8b5c-44af-a080-2852075310a2/chapters/366c4092-562d-4cf4-8722-cfa308208b82','/notifications','/exams']){
    await go(p,5200); console.log(p, await state()); console.log('   text:', await ev(`document.body.innerText.replace(/\\s+/g,' ').slice(0,180)`))
  }
  const sw=await ev(`navigator.serviceWorker.getRegistration().then(r=>JSON.stringify({scope:r&&r.scope,active:r&&r.active&&r.active.state}))`)
  console.log('sw reg',sw)
  await go('/dashboard',4200)
  const r=await send('Page.captureScreenshot',{format:'png'}); if(r?.data) writeFileSync('/downloads/prod-dash.png',Buffer.from(r.data,'base64'))
  await go('/subjects',4200)
  const r2=await send('Page.captureScreenshot',{format:'png'}); if(r2?.data) writeFileSync('/downloads/prod-subjects.png',Buffer.from(r2.data,'base64'))
  console.log('subjects text:', await ev(`document.body.innerText.replace(/\\s+/g,' ').slice(0,200)`))
  console.log('errors',JSON.stringify(errors.slice(0,8)))
}
chrome.kill()
