/* فحص: دفعة لسه جوه نافذة الـ3 ثواني — هل بتوصل بعد pagehide؟ وهل التسليم بيسابقها؟ */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { connect } from '@tursodatabase/serverless'
const base = process.argv[2] || 'https://ta7sil-v2.pages.dev'
const user = process.argv[3], pass = process.argv[4]
const port = Number(process.argv[5] || 10140)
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
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false })

const H = { 'content-type': 'application/json', origin: base }
const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: H, body: JSON.stringify({ username: user, password: pass }) })
const cookie = (login.headers.get('set-cookie') || '').split(';')[0]
const A = { ...H, cookie }
const j = async (r) => JSON.parse(await r.text())
const mk = await fetch(base + '/api/exams/exam-practice-02/attempts', { method: 'POST', headers: A, body: JSON.stringify({ types: { mcq: 4 }, counts: { mcq: 4 } }) }).then(j)
const attemptId = mk.attemptId
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const countAnswers = async () => (await conn.get('SELECT COUNT(*) AS n FROM answers WHERE attempt_id = ?', attemptId)).n

await send('Page.navigate', { url: base + '/login' }); await sleep(1500)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
await send('Page.navigate', { url: `${base}/attempts/${attemptId}` }); await sleep(4500)
console.log('dom', await ev(`JSON.stringify({inputs:document.querySelectorAll('input').length, opts:[...document.querySelectorAll('[class*=option],[class*=choice],label')].slice(0,6).map(e=>e.className+'|'+e.innerText.slice(0,20))})`))
const clicked = await ev(`(()=>{const el=document.querySelector('.option-btn,.option,label input,fieldset button,input[type=radio]');if(!el)return 'none';el.click();return el.className||el.tagName})()`)
console.log('clicked', clicked, 'answers-before-hide', await countAnswers())
await sleep(900)  /* لسه جوه الـ3 ثواني */
await ev(`window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}))`)
await sleep(1200)
console.log('answers-after-hide', await countAnswers())
/* التسليم بيسابق الدفعة: نجيب سؤال تاني ونسلم على طول */
await send('Page.navigate', { url: `${base}/attempts/${attemptId}` }); await sleep(3500)
const clicked2 = await ev(`(()=>{const els=[...document.querySelectorAll('.option-btn,.option,label input,fieldset button,input[type=radio]')];const el=els[4]||els[0];if(!el)return 'none';el.click();return el.className||el.tagName})()`)
await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.trim()==='تسليم');if(b){b.click();return 'opened'}return 'no-btn'})()`)
await sleep(400)
const confirmed = await ev(`(()=>{const b=[...document.querySelectorAll('.modal button, [role=dialog] button')].find(x=>/تسليم|تأكيد/.test(x.innerText));if(b){b.click();return 'confirmed'}return 'no-confirm'})()`)
await sleep(2500)
const st = await conn.get('SELECT status, answers_seq FROM attempts WHERE id = ?', attemptId)
console.log('clicked2', clicked2, 'confirm', confirmed, 'final', JSON.stringify(st), 'answers', await countAnswers())
chrome.kill()
