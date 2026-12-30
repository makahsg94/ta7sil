#!/usr/bin/env node
/* اختبار الأوفلاين الحقيقي: بيقطع الشبكة من المتصفح نفسه (CDP) وبيمشي على السيناريو. */
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const args = process.argv.slice(2)
const arg = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] ? args[i + 1] : d }
const base = arg('base', 'https://ta7sil-v2.pages.dev')
const user = arg('user'), pass = arg('pass')
const chapter = arg('chapter'), exam = arg('exam'), subject = arg('subject')
const port = Number(arg('port', '9800'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const profile = mkdtempSync(join(tmpdir(), 'cdp-'))
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
let id = 0
const rpc = (ws, m, p = {}, s) => new Promise((res, rej) => { const mid = ++id; const on = (ev) => { const x = JSON.parse(ev.data); if (x.id !== mid) return; ws.removeEventListener('message', on); x.error ? rej(new Error(x.error.message)) : res(x.result) }; ws.addEventListener('message', on); ws.send(JSON.stringify({ id: mid, method: m, params: p, ...(s ? { sessionId: s } : {}) })) })
async function version() { for (let i = 0; i < 40; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) return await r.json() } catch {} await sleep(250) } throw new Error('no chrome') }

const v = await version()
const ws = new WebSocket(v.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r, { once: true }))
const { targetId } = await rpc(ws, 'Target.createTarget', { url: 'about:blank' })
const { sessionId } = await rpc(ws, 'Target.attachToTarget', { targetId, flatten: true })
const send = (m, p) => rpc(ws, m, p, sessionId)
const evaluate = async (expression, awaitPromise = true) => (await send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true }))?.result?.value
const net = (offline) => send('Network.emulateNetworkConditions', { offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
const go = async (path, wait = 2200) => { await send('Page.navigate', { url: base + path }); await sleep(wait) }
const shot = async (file) => { const r = await send('Page.captureScreenshot', { format: 'png' }); if (r?.data) writeFileSync(file, Buffer.from(r.data, 'base64')) }

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
await go('/login', 1500)
const loginStatus = await evaluate(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
console.log('login', loginStatus)

// 1) أونلاين: افتح المحاضرة والامتحان عشان يتخزنوا
await go(`/subjects/${subject}/chapters/${chapter}`, 2600)
const onlineChapter = await evaluate(`document.body.innerText.replace(/\\s+/g,' ').length`)
await go(`/exams/${exam}`, 2600)
const prefetched = await evaluate(`(async()=>{const db=await new Promise((res,rej)=>{const r=indexedDB.open('tahsil-offline',1);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});const t=db.transaction('content','readonly');const g=t.objectStore('content').get('/exams/${exam}/questions');return await new Promise(r=>{g.onsuccess=()=>r(!!g.result);g.onerror=()=>r(false)})})()`)
const chip = await evaluate(`(document.querySelector('.offline-chip')||{}).innerText||''`)
await go('/dashboard', 2400)
const dashCached = await evaluate(`(async()=>{const db=await new Promise((res,rej)=>{const r=indexedDB.open('tahsil-offline',1);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});const g=db.transaction('content','readonly').objectStore('content').get('/dashboard');return await new Promise(r=>{g.onsuccess=()=>r(!!g.result);g.onerror=()=>r(false)})})()`)
await go(`/exams/${exam}`, 1600)
console.log('online chapter chars', onlineChapter, 'exam questions cached', prefetched, 'chip', JSON.stringify(chip), 'dashboard cached', dashCached)

// 2) أوفلاين: أعد تحميل المحاضرة
await net(true)
await go(`/subjects/${subject}/chapters/${chapter}`, 2600)
const offlineChapter = await evaluate(`JSON.stringify({chars:document.body.innerText.replace(/\\s+/g,' ').length, hasTitle:document.body.innerText.includes('السبورة')||document.body.innerText.length>500, bar:(document.querySelector('.offline-bar')||{}).innerText||''})`)
console.log('offline chapter', offlineChapter)
await shot('/downloads/zz-off-chapter.png')

// 3) أوفلاين: ابدأ امتحان
await go(`/exams/${exam}`, 2400)
const startClick = await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/ابدأ الامتحان|استكمال المحاولة/.test(x.innerText));if(!b)return 'no-button';b.click();return 'clicked'})()`)
await sleep(3000)
const afterStart = await evaluate(`JSON.stringify({path:location.pathname, qs:document.querySelectorAll('.q-card').length})`)
console.log('offline start', startClick, afterStart)
const answered = await evaluate(`(()=>{const opt=document.querySelector('.opt input[type=radio]');if(!opt)return 'no-option';opt.click();return 'answered'})()`)
await sleep(1200)
const pendingBefore = await evaluate(`(async()=>{const db=await new Promise((res,rej)=>{const r=indexedDB.open('tahsil-offline',1);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});const g=db.transaction('attempts','readonly').objectStore('attempts').getAll();return await new Promise(r=>{g.onsuccess=()=>r(JSON.stringify((g.result||[]).map(a=>({id:a.id,state:a.state,answers:Object.keys(a.answers||{}).length}))))})})()`)
console.log('answered', answered, 'local attempts', pendingBefore)

// 4) سيب المحاولة (زرار التسليم) — أوفلاين
const submitClick = await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/تسليم/.test(x.innerText));if(!b)return 'no-submit';b.click();return 'clicked'})()`)
await sleep(900)
const confirmClick = await evaluate(`(()=>{const b=[...document.querySelectorAll('button')].filter(x=>/تسليم|تأكيد|نعم/.test(x.innerText));const last=b[b.length-1];if(!last)return 'no-confirm';last.click();return last.innerText.trim()})()`)
await sleep(2600)
const afterSubmit = await evaluate(`JSON.stringify({path:location.pathname, toast:(document.querySelector('.toast')||{}).innerText||'', bar:(document.querySelector('.offline-bar')||{}).innerText||''})`)
console.log('submit', submitClick, confirmClick, afterSubmit)
await shot('/downloads/zz-off-queued.png')

// 5) رجّع الشبكة وزوّد المزامنة
await net(false)
await sleep(2500)
await go('/dashboard', 2600)
await sleep(9000)
const afterSync = await evaluate(`(async()=>{const db=await new Promise((res,rej)=>{const r=indexedDB.open('tahsil-offline',1);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});const g=db.transaction('attempts','readonly').objectStore('attempts').getAll();const rows=await new Promise(r=>{g.onsuccess=()=>r(g.result||[])});return JSON.stringify({left:rows.length, states:rows.map(r=>r.state), bar:(document.querySelector('.offline-bar')||{}).innerText||''})})()`)
console.log('after sync', afterSync)
await shot('/downloads/zz-off-synced.png')
chrome.kill()
