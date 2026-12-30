import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const args=process.argv.slice(2); const arg=(n,d)=>{const i=args.indexOf('--'+n);return i>=0&&args[i+1]?args[i+1]:d}
const base='https://ta7sil.pages.dev', user=arg('user'), pass=arg('pass'), port=Number(arg('port','9990'))
const logo=readFileSync('/tmp/lockup.b64','utf8')
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','--hide-scrollbars','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}))?.result?.value
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:2,mobile:true})
await send('Page.navigate',{url:base+'/login'}); await sleep(1600)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
await send('Page.navigate',{url:base+'/dashboard'}); await sleep(6500)
// Option A: logo above the hero, centered, modest size
await ev(`(()=>{const main=document.querySelector('.main');const first=main.querySelector('.dhero');const fig=document.createElement('div');fig.id='logoA';fig.style.cssText='display:flex;justify-content:center;padding:14px 0 10px';const img=document.createElement('img');img.src=${JSON.stringify(logo)};img.style.cssText='width:190px;height:auto;display:block';fig.appendChild(img);first.parentNode.insertBefore(fig,first);return 'ok'})()`)
await sleep(500)
const r=await send('Page.captureScreenshot',{format:'png'}); if(r?.data) writeFileSync('/downloads/logo-optionA.png',Buffer.from(r.data,'base64'))
await ev(`document.getElementById('logoA').remove()`)
// Option B: logo inside hero, above the greeting, small and quiet
await ev(`(()=>{const hello=document.querySelector('.dhero-hello');const img=document.createElement('img');img.id='logoB';img.src=${JSON.stringify(logo)};img.style.cssText='width:150px;height:auto;display:block;margin:0 0 8px';hello.parentNode.insertBefore(img,hello);return 'ok'})()`)
await sleep(500)
const r2=await send('Page.captureScreenshot',{format:'png'}); if(r2?.data) writeFileSync('/downloads/logo-optionB.png',Buffer.from(r2.data,'base64'))
chrome.kill()
