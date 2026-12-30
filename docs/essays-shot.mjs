import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const args=process.argv.slice(2); const arg=(n,d)=>{const i=args.indexOf('--'+n);return i>=0&&args[i+1]?args[i+1]:d}
const base=arg('base','https://ta7sil.pages.dev'), user=arg('user'), pass=arg('pass'), port=Number(arg('port','9940'))
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','--hide-scrollbars','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}))?.result?.value
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable')
const errs=[]; ws.addEventListener('message',(m)=>{const x=JSON.parse(m.data); if(x.method==='Runtime.exceptionThrown')errs.push((x.params?.exceptionDetails?.exception?.description||'').slice(0,220)); if(x.method==='Log.entryAdded'&&x.params?.entry?.level==='error')errs.push(x.params.entry.text.slice(0,220))})
await send('Emulation.setDeviceMetricsOverride',{width:390,height:1500,deviceScaleFactor:2,mobile:true})
await send('Page.navigate',{url:base+'/login'}); await sleep(1600)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
await send('Page.navigate',{url:base+'/subjects/62285d22-8b5c-44af-a080-2852075310a2/study/essays'}); await sleep(6000)
console.log('api', await ev(`fetch('/api/subjects/62285d22-8b5c-44af-a080-2852075310a2/essays',{credentials:'same-origin'}).then(r=>r.status+' '+(r.headers.get('content-type')||''))`)); console.log('errs', JSON.stringify(errs.slice(0,3))); console.log('html', await ev(`document.body.innerHTML.length`)); console.log('text', await ev(`document.body.innerText.replace(/\\s+/g,' ').slice(0,260)`))
console.log('boards', await ev(`JSON.stringify([...document.querySelectorAll('.essay-board')].map(b=>({bar:(b.querySelector('.board-bar')||{}).innerText||'',lines:b.querySelectorAll('.board-line').length,img:!!b.querySelector('img')})))`)); console.log('images', await ev(`JSON.stringify([...document.querySelectorAll('.essay-figure img')].map(i=>i.naturalWidth+'x'+i.naturalHeight))`)); console.log('audio controls', await ev(`JSON.stringify([...document.querySelectorAll('.voice-explain')].map(e=>e.innerText.replace(/\\s+/g,' ')))`))
await ev(`document.querySelectorAll('.essay-card')[2] && document.querySelectorAll('.essay-card')[2].scrollIntoView({block:'center'})`); await sleep(400)
const r=await send('Page.captureScreenshot',{format:'png'}); if(r?.data) writeFileSync('/downloads/prod-essay-review.png',Buffer.from(r.data,'base64'))
chrome.kill()
