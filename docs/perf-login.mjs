import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const args=process.argv.slice(2); const arg=(n,d)=>{const i=args.indexOf('--'+n);return i>=0&&args[i+1]?args[i+1]:d}
const base=arg('base','https://ta7sil.pages.dev'), port=Number(arg('port','9950'))
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}))?.result?.value
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true})
await send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8})
await send('Network.clearBrowserCache')
await send('Page.navigate',{url:base+'/login'})
await sleep(20000)
const m=await ev(`JSON.stringify((()=>{const n=performance.getEntriesByType('navigation')[0]||{};const res=performance.getEntriesByType('resource');const js=res.filter(r=>r.name.endsWith('.js'));const tot=res.reduce((a,r)=>a+(r.transferSize||0),0);const paint=performance.getEntriesByType('paint').reduce((a,p)=>(a[p.name]=Math.round(p.startTime),a),{});return {fcp:paint['first-contentful-paint'],dcl:Math.round(n.domContentLoadedEventEnd||0),load:Math.round(n.loadEventEnd||0),requests:res.length,kb:Math.round(tot/1024),jsKB:Math.round(js.reduce((a,r)=>a+(r.transferSize||0),0)/1024),jsFiles:js.map(r=>r.name.split('/').pop()+':'+Math.round((r.transferSize||0)/1024)+'KB')}})())`)
console.log(base, m)
console.log('text:', (await ev(`document.body.innerText.slice(0,40)`))?.replace(/\n/g,' | '))
chrome.kill()
