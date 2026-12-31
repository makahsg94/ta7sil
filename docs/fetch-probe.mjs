import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const BASE=process.argv[2], port=Number(process.argv[3]||10210)
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId)
const seen=[]
ws.addEventListener('message',(e)=>{const x=JSON.parse(e.data); if(x.method==='Fetch.requestPaused'){seen.push(x.params.request.url.slice(0,80)); send('Fetch.continueRequest',{requestId:x.params.requestId}).catch(()=>{})}})
await send('Page.enable'); await send('Runtime.enable')
await send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]})
await send('Page.navigate',{url:BASE+'/login'}); await sleep(5000)
await send('Runtime.evaluate',{expression:`fetch('/api/setup/status').then(r=>r.status)`,awaitPromise:true,returnByValue:true})
await sleep(1500)
console.log(JSON.stringify({paused:seen.length,sample:seen.slice(0,6)}))
chrome.kill()
