import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const base=process.argv[2]||'https://ta7sil-v2.pages.dev'
const user=process.argv[3], pass=process.argv[4], port=Number(process.argv[5]||9970)
const paths=['/dashboard','/subjects','/exams','/profile','/notifications','/rooms','/leaderboard','/analytics','/search','/help']
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','--window-size=390,844','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}))?.result?.value
const errs=[]; ws.addEventListener('message',(e)=>{const x=JSON.parse(e.data); if(x.method==='Runtime.exceptionThrown') errs.push('EXC '+(x.params.exceptionDetails.exception?.description||x.params.exceptionDetails.text).slice(0,200))})
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true})
await send('Page.navigate',{url:base+'/login'}); await sleep(3000)
if(user==='--token'){await send('Network.enable');await send('Network.setCookie',{name:'abqir_sess',value:pass,domain:new URL(base).hostname,path:'/',secure:true,httpOnly:true,sameSite:'Lax'});console.log('cookie set')}
else{const st=await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`);console.log('login',st)}
const out=[]
for(const p of paths){
  errs.length=0
  await send('Page.navigate',{url:base+p}); await sleep(3500)
  const info=await ev(`JSON.stringify({len:document.body.innerText.length, head:document.body.innerText.slice(0,70).replace(/\\n/g,' | ')})`)
  const shot=await send('Page.captureScreenshot',{format:'png'})
  writeFileSync(`/downloads/smoke-${p.replace(/\//g,'_')}.png`, Buffer.from(shot.data,'base64'))
  out.push({p, ...JSON.parse(info), errs:[...errs]})
}
console.log(JSON.stringify(out,null,1))
chrome.kill()
