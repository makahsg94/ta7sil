import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const url=process.argv[2]||'https://ta7sil-v2.pages.dev/login', port=Number(process.argv[3]||9960)
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId)
const logs=[]
ws.addEventListener('message',(e)=>{const x=JSON.parse(e.data); if(x.method==='Runtime.consoleAPICalled') logs.push('console.'+x.params.type+': '+x.params.args.map(a=>a.value||a.description||'').join(' ').slice(0,300)); if(x.method==='Runtime.exceptionThrown') logs.push('EXCEPTION: '+(x.params.exceptionDetails.exception?.description||x.params.exceptionDetails.text).slice(0,400)); if(x.method==='Log.entryAdded') logs.push('log.'+x.params.entry.level+': '+x.params.entry.text.slice(0,300))})
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable')
await send('Page.navigate',{url}); await sleep(6000)
const txt=await send('Runtime.evaluate',{expression:'document.body.innerText.slice(0,200)',returnByValue:true})
console.log('BODY:',JSON.stringify(txt?.result?.value))
console.log(logs.slice(0,12).join('\n')||'(no console output)')
chrome.kill()
