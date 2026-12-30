import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const args=process.argv.slice(2); const arg=(n,d)=>{const i=args.indexOf('--'+n);return i>=0&&args[i+1]?args[i+1]:d}
const base='https://ta7sil.pages.dev', user=arg('user'), pass=arg('pass'), port=Number(arg('port','9940'))
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>(await send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}))?.result?.value
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true})
// 4G-ish throttle: 1.6 Mbps down, 750 kbps up, 150ms RTT
await send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8})
const t0=Date.now()
await send('Page.navigate',{url:base+'/login'})
await sleep(9000)
const login = await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
const t1=Date.now()
await send('Page.navigate',{url:base+'/dashboard'})
await sleep(15000)
const metrics = await ev(`JSON.stringify((()=>{const n=performance.getEntriesByType('navigation')[0]||{};const res=performance.getEntriesByType('resource');const total=res.reduce((a,r)=>a+(r.transferSize||0),0);return {dcl:Math.round(n.domContentLoadedEventEnd||0),load:Math.round(n.loadEventEnd||0),requests:res.length,kb:Math.round(total/1024),slowest:res.sort((a,b)=>b.duration-a.duration).slice(0,4).map(r=>({u:r.name.split('/').slice(-1)[0],kb:Math.round((r.transferSize||0)/1024),ms:Math.round(r.duration)}))}})())`)
console.log('login',login,'in',t1-t0,'ms')
console.log('dashboard throttled:',metrics)
console.log('text ok:', await ev(`document.body.innerText.slice(0,60)`))
chrome.kill()
