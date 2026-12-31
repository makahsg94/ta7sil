/* دليل حتمي: إجابة موجودة على الجهاز بس (مش على السيرفر) — لازم تترفع لوحدها عند التحميل */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { connect } from '@tursodatabase/serverless'
const base = process.argv[2], user = process.argv[3], pass = process.argv[4]
const port = Number(process.argv[5] || 10160)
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
await send('Page.enable'); await send('Runtime.enable')
const H = { 'content-type': 'application/json', origin: base }
const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: H, body: JSON.stringify({ username: user, password: pass }) })
const cookie = (login.headers.get('set-cookie') || '').split(';')[0]
const j = async (r) => JSON.parse(await r.text())
const mk = await fetch(base + '/api/exams/exam-practice-02/attempts', { method: 'POST', headers: { ...H, cookie }, body: JSON.stringify({ types: { mcq: 4 }, counts: { mcq: 4 } }) }).then(j)
const attemptId = mk.attemptId
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const count = async () => (await conn.get('SELECT COUNT(*) AS n FROM answers WHERE attempt_id = ?', attemptId)).n

await send('Page.navigate', { url: base + '/login' }); await sleep(1500)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
await send('Page.navigate', { url: `${base}/attempts/${attemptId}` }); await sleep(4000)
const qid = await ev(`(async()=>{const r=await fetch('/api/attempts/${attemptId}',{credentials:'same-origin'});const d=await r.json();return d.questions[0].id})()`)
/* نكتب نسخة محلية فيها إجابة السؤال الأول، والسيرفر مفيهوش حاجة */
const wrote = await ev(`(async()=>{
  const db = await new Promise((res,rej)=>{const q=indexedDB.open('tahsil-offline');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
  await new Promise((res,rej)=>{const t=db.transaction('attempts','readwrite');t.objectStore('attempts').put({id:'${attemptId}',examId:'exam-practice-02',examTitle:'t',startedAt:new Date().toISOString(),answers:{'${qid}':{optionId:'${qid}-o1'}},state:'draft'});t.oncomplete=()=>res();t.onerror=()=>rej(t.error)});
  return 'written'})()`)
console.log('local', wrote, 'serverBefore', await count())
await send('Page.reload'); await sleep(6000)
const rows = await conn.all('SELECT question_id, answer_json FROM answers WHERE attempt_id = ?', attemptId)
console.log('serverAfterReload', JSON.stringify(rows.map((r) => [r.question_id.slice(0, 8), r.answer_json])))
chrome.kill()
