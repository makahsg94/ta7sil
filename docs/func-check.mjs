/* فحص وظيفي سريع: الشارة، الأوفلاين، وتسجيل الخروج — عبر CDP. */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const base = process.argv[2] || 'https://ta7sil-v2.pages.dev'
const user = process.argv[3], pass = process.argv[4]
const port = Number(process.argv[5] || 10120)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const profile = mkdtempSync(join(tmpdir(), 'cdp-'))
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' })
let id = 0
const rpc = (ws, m, p = {}, s) => new Promise((res, rej) => { const mid = ++id; const on = (e) => { const x = JSON.parse(e.data); if (x.id !== mid) return; ws.removeEventListener('message', on); x.error ? rej(new Error(x.error.message)) : res(x.result) }; ws.addEventListener('message', on); ws.send(JSON.stringify({ id: mid, method: m, params: p, ...(s ? { sessionId: s } : {}) })) })
let v
for (let i = 0; i < 40; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) { v = await r.json(); break } } catch {} await sleep(250) }
const ws = new WebSocket(v.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r, { once: true }))
const { targetId } = await rpc(ws, 'Target.createTarget', { url: 'about:blank' })
const { sessionId } = await rpc(ws, 'Target.attachToTarget', { targetId, flatten: true })
const send = (m, p) => rpc(ws, m, p, sessionId)
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }))?.result?.value
await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable')
await send('Page.navigate', { url: base + '/login' }); await sleep(2000)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
await send('Page.navigate', { url: base + '/dashboard' }); await sleep(4500)
console.log('signed-in', await ev(`JSON.stringify({url:location.pathname, badge:(document.querySelector('.nav-badge,.badge,.unread')||{}).textContent||null, calls:performance.getEntriesByType('resource').filter(e=>e.name.includes('/api/')).map(e=>e.name.split('/api/')[1])})`))
await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
await send('Page.navigate', { url: base + '/dashboard' }); await sleep(3500)
console.log('offline', await ev(`JSON.stringify({url:location.pathname, stillIn:!!localStorage.getItem('tahsil:user'), body:document.body.innerText.slice(0,60)})`))
await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
await sleep(800)
await ev(`fetch('/api/auth/logout',{method:'POST',headers:{origin:location.origin},credentials:'same-origin'}).then(r=>r.status)`)
await send('Page.navigate', { url: base + '/dashboard' }); await sleep(3000)
console.log('after-logout', await ev(`JSON.stringify({url:location.pathname, cached:!!localStorage.getItem('tahsil:user')})`))
chrome.kill()
