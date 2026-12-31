/* إجابة اتبعتت في pagehide وضاعت خالص (الطلب اترفض) — هل بترجع بعد إعادة التحميل؟ */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { connect } from '@tursodatabase/serverless'
const base = process.argv[2] || 'https://ta7sil-v2.pages.dev'
const user = process.argv[3], pass = process.argv[4]
const port = Number(process.argv[5] || 10150)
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
let dropping = false
let dropped = 0
ws.addEventListener('message', async (e) => {
  const x = JSON.parse(e.data)
  if (x.method === 'Fetch.requestPaused' && x.sessionId === sessionId) {
    if (dropping) { dropped++; await rpc(ws, 'Fetch.failRequest', { requestId: x.params.requestId, errorReason: 'Failed' }, sessionId).catch(() => {}) }
    else await rpc(ws, 'Fetch.continueRequest', { requestId: x.params.requestId }, sessionId).catch(() => {})
  }
})
await send('Page.enable'); await send('Runtime.enable')

const H = { 'content-type': 'application/json', origin: base }
const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: H, body: JSON.stringify({ username: user, password: pass }) })
const cookie = (login.headers.get('set-cookie') || '').split(';')[0]
const A = { ...H, cookie }
const j = async (r) => JSON.parse(await r.text())
const mk = await fetch(base + '/api/exams/exam-practice-02/attempts', { method: 'POST', headers: A, body: JSON.stringify({ types: { mcq: 4 }, counts: { mcq: 4 } }) }).then(j)
const attemptId = mk.attemptId
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const count = async () => (await conn.get('SELECT COUNT(*) AS n FROM answers WHERE attempt_id = ?', attemptId)).n

await send('Page.navigate', { url: base + '/login' }); await sleep(1500)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
/* الـservice worker بيبعت الطلبات من سياق تاني، فالاعتراض ما بيمسكهوش —
   بنشيله في الفحص ده بس عشان نقدر نمنع الطلب فعلاً */
console.log('sw', await ev(`(async()=>{const rs=await navigator.serviceWorker.getRegistrations();for(const r of rs)await r.unregister();const ks=await caches.keys();for(const k of ks)await caches.delete(k);return rs.length+'/'+ks.length})()`))
await send('Page.navigate', { url: `${base}/attempts/${attemptId}` }); await sleep(4500)
const mode = process.argv[6] || 'drop'
if (mode === 'offline') {
  /* الطريقة الحتمية: النت مقطوع خالص وقت الإجابة، فمفيش أي طلب بيخرج */
  await send('Network.enable')
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
} else {
  console.log('attempt', attemptId, 'countBeforeClick', await count())
await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/attempts/*/answers*' }] })
  dropping = true
}
const clicked = await ev(`(()=>{const el=document.querySelector('.option-btn,.option,label input,input[type=radio]');if(!el)return 'none';el.click();return 'clicked'})()`)
await sleep(700)
await ev(`window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}))`)
await sleep(1800)
console.log('clicked', clicked, 'droppedRequests', dropped, 'storedAfterDrop', await count())
dropping = false
if (mode === 'offline') await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
else await send('Fetch.disable')
await send('Page.reload'); await sleep(6000)
const stored = await conn.all('SELECT question_id, answer_json FROM answers WHERE attempt_id = ?', attemptId)
console.log('afterReload', JSON.stringify(stored.map((r) => [r.question_id.slice(0, 8), r.answer_json])), 'count', stored.length)
chrome.kill()
