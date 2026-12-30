import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const args=process.argv.slice(2); const arg=(n,d)=>{const i=args.indexOf('--'+n);return i>=0&&args[i+1]?args[i+1]:d}
const base='https://ta7sil.pages.dev', user=arg('user'), pass=arg('pass'), port=Number(arg('port','9980'))
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new','--autoplay-policy=no-user-gesture-required',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','--hide-scrollbars','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}))?.result?.value
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:1400,deviceScaleFactor:2,mobile:true})
await send('Page.navigate',{url:base+'/login'}); await sleep(1600)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
await send('Page.navigate',{url:base+'/subjects/62285d22-8b5c-44af-a080-2852075310a2/study/essays'}); await sleep(6500)
console.log('imgs', await ev(`document.querySelectorAll('.essay-board img').length`)); console.log('bars', await ev(`JSON.stringify([...document.querySelectorAll('.essay-board .board-bar')].map(b=>b.innerText.replace(/\\s+/g,' ')))`))
console.log('before', await ev(`(document.querySelector('.essay-board .board')||{}).innerText.slice(0,60)`))
await ev(`(()=>{const b=document.querySelector('.essay-board .board-bar button');if(b)b.click();return !!b})()`)
await sleep(3000)
console.log('playing', await ev(`(()=>{const a=document.querySelector('.essay-board audio');const p=document.querySelector('.essay-board .board-progress span');return JSON.stringify({time:a?Math.round(a.currentTime*10)/10:null,dur:a?Math.round(a.duration):null,paused:a?a.paused:null,barWidth:p?p.style.width:null,typed:(document.querySelector('.essay-board .board')||{}).innerText.length})})()`))
const r=await send('Page.captureScreenshot',{format:'png'}); if(r?.data) writeFileSync('/downloads/prod-essay-board.png',Buffer.from(r.data,'base64'))
await sleep(2500)
console.log('after', await ev(`(()=>{const a=document.querySelector('.essay-board audio');const p=document.querySelector('.essay-board .board-progress span');return JSON.stringify({time:a?Math.round(a.currentTime*10)/10:null,barWidth:p?p.style.width:null,typed:(document.querySelector('.essay-board .board')||{}).innerText.length})})()`))
chrome.kill()
