import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const BASE=process.argv[2], adm=JSON.parse(process.argv[3]), std=JSON.parse(process.argv[4]), port=Number(process.argv[5]||10070)
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms)); const profile=mkdtempSync(join(tmpdir(),'cdp-'))
const chrome=spawn('/usr/bin/google-chrome',['--headless=new',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','about:blank'],{stdio:'ignore'})
let id=0; const rpc=(ws,m,p={},s)=>new Promise((res,rej)=>{const mid=++id;const on=(e)=>{const x=JSON.parse(e.data);if(x.id!==mid)return;ws.removeEventListener('message',on);x.error?rej(new Error(x.error.message)):res(x.result)};ws.addEventListener('message',on);ws.send(JSON.stringify({id:mid,method:m,params:p,...(s?{sessionId:s}:{})}))})
let v; for(let i=0;i<40;i++){try{const r=await fetch(`http://127.0.0.1:${port}/json/version`);if(r.ok){v=await r.json();break}}catch{}await sleep(250)}
const ws=new WebSocket(v.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r,{once:true}))
const {targetId}=await rpc(ws,'Target.createTarget',{url:'about:blank'}); const {sessionId}=await rpc(ws,'Target.attachToTarget',{targetId,flatten:true})
const send=(m,p)=>rpc(ws,m,p,sessionId); const ev=async(e)=>{const r=await Promise.race([send('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true}),new Promise(r2=>setTimeout(()=>r2({timeout:true}),6000))]);return r?.timeout?'<timeout>':r?.result?.value}
const shot=async(name)=>{const s=await send('Page.captureScreenshot',{format:'png'}); writeFileSync(`/downloads/${name}.png`,Buffer.from(s.data,'base64'))}
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true})
const out={}
// 1) مشرف: الداشبورد + لوحة التصفير
await send('Page.navigate',{url:BASE+'/login'}); await sleep(2500)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(adm.username)},password:${JSON.stringify(adm.password)}})}).then(r=>r.status)`)
await send('Page.navigate',{url:BASE+'/dashboard'}); await sleep(6500)
out.dashHasPanel=await ev(`document.body.innerText.includes('تصفير ترتيب طالب')`)
await shot('feat-dash-reset')
out.stdOption=await ev(`(()=>{const sel=[...document.querySelectorAll('select')].find(s=>/اختار طالب/.test(s.textContent||''));if(!sel)return 'no select';const opt=[...sel.options].find(o=>/qa_pc_std1/.test(o.textContent));if(!opt)return 'no option';sel.value=opt.value;sel.dispatchEvent(new Event('change',{bubbles:true}));return 'picked '+opt.textContent})()`)
await sleep(600)
out.clickReset=await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/صفّر الترتيب/.test(x.textContent||''));if(!b)return 'no button';b.click();return 'clicked'})()`)
await sleep(3500)
out.afterReset=await ev(`JSON.stringify({toast:[...document.querySelectorAll('*')].map(e=>e.textContent||'').find(t=>/اتصفّر ترتيب/.test(t))?.slice(0,80)||'', hasUndo:[...document.querySelectorAll('button')].some(b=>/إلغاء التصفير/.test(b.textContent||''))})`)
await shot('feat-dash-reset-done')
// 2) المتصدرين: صورة الطالب
await send('Page.navigate',{url:BASE+'/leaderboard'}); await sleep(6000)
out.leaderboardAvatar=await ev(`(()=>{const rows=[...document.querySelectorAll('*')].filter(e=>/qa_pc_std1|اختبار qa_pc_std1/.test(e.textContent||'')&&e.querySelectorAll('*').length<12);const row=rows[rows.length-1];if(!row)return 'row not found';const img=row.querySelector('img');return JSON.stringify({hasImg:!!img,src:img?img.getAttribute('src'):null})})()`)
await shot('feat-leaderboard')
// 3) الطالب: صفحته الشخصية
await ev(`fetch('/api/auth/logout',{method:'POST',headers:{origin:location.origin},credentials:'same-origin'}).then(r=>r.status)`)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(std.username)},password:${JSON.stringify(std.password)}})}).then(r=>r.status)`)
await send('Page.navigate',{url:BASE+'/profile'}); await sleep(6000)
out.profilePhoto=await ev(`(()=>{const img=[...document.querySelectorAll('img')].map(i=>i.getAttribute('src')).filter(s=>s&&s.includes('/api/photos/'));return JSON.stringify({photos:img})})()`)
await shot('feat-profile')
console.log(JSON.stringify(out,null,1))
chrome.kill()
