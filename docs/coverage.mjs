#!/usr/bin/env node
/* عدّ كروت الشرح على الصفحات الحقيقية: لكل محاضرة ولكل صفحة مراجعة،
   بيدخل مرة واحدة ويلف على الروابط ويعدّ .anno-card جوه الصفحة. */
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const args = process.argv.slice(2)
const arg = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] ? args[i + 1] : d }
const base = arg('base', 'https://ta7sil.pages.dev')
const user = arg('user'), pass = arg('pass')
const port = Number(arg('port', '9351'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const rows = JSON.parse(readFileSync(arg('data', '/tmp/chapters.json'), 'utf8'))
const subjects = [...new Set(rows.map((r) => r.subject))]

const profile = mkdtempSync(join(tmpdir(), 'cov-'))
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
async function version() { for (let i = 0; i < 40; i++) { try { return await (await fetch(`http://127.0.0.1:${port}/json/version`)).json() } catch { await sleep(250) } } throw new Error('no chrome') }

try {
  const v = await version()
  const ws = new WebSocket(v.webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))
  let id = 0
  const rpc = (method, params, sessionId) => new Promise((resolve, reject) => {
    const msgId = ++id
    const onMsg = (ev) => { const m = JSON.parse(ev.data); if (m.id !== msgId) return; ws.removeEventListener('message', onMsg); m.error ? reject(new Error(m.error.message)) : resolve(m.result) }
    ws.addEventListener('message', onMsg)
    ws.send(JSON.stringify({ id: msgId, method, params, ...(sessionId ? { sessionId } : {}) }))
  })
  const { targetId } = await rpc('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await rpc('Target.attachToTarget', { targetId, flatten: true })
  const send = (m, p) => rpc(m, p, sessionId)
  await send('Page.enable'); await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 1, mobile: true })
  await send('Page.navigate', { url: base + '/login' }); await sleep(1500)
  const login = await send('Runtime.evaluate', { expression: `fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`, awaitPromise: true })
  if (login?.result?.value !== 200) throw new Error('login ' + login?.result?.value)

  const out = []
  for (const r of rows) {
    await send('Page.navigate', { url: `${base}/subjects/${r.subject_id}/chapters/${r.id}` })
    /* استنى لحد ما المحتوى يظهر فعلاً، مش وقت ثابت */
    for (let i = 0; i < 60; i++) {
      const c = await send('Runtime.evaluate', { expression: `!!document.querySelector('.prose, .anno-prose, .section-toggle')`, returnByValue: true })
      if (c?.result?.value) break
      await sleep(150)
    }
    await send('Runtime.evaluate', { expression: `document.querySelectorAll('.section-toggle').forEach(b=>{if(b.getAttribute('aria-expanded')==='false')b.click()}); true` })
    await sleep(500)
    const m = await send('Runtime.evaluate', { expression: `JSON.stringify({cards:document.querySelectorAll('.anno-card').length, path:location.pathname})`, returnByValue: true })
    out.push({ kind: 'chapter', subject: r.subject, title: r.title, ...JSON.parse(m?.result?.value || '{}') })
  }
  const ids = JSON.parse(readFileSync(arg('subjects', '/tmp/subjects.json'), 'utf8'))
  for (const s of ids) {
    await send('Page.navigate', { url: `${base}/subjects/${s.id}/study/review` })
    for (let i = 0; i < 60; i++) {
      const c = await send('Runtime.evaluate', { expression: `!!document.querySelector('.study-card, .study-html')`, returnByValue: true })
      if (c?.result?.value) break
      await sleep(150)
    }
    const m = await send('Runtime.evaluate', { expression: `JSON.stringify({cards:document.querySelectorAll('.anno-card').length, path:location.pathname})`, returnByValue: true })
    out.push({ kind: 'review', subject: s.name, ...JSON.parse(m?.result?.value || '{}') })
  }
  console.log(JSON.stringify(out, null, 1))
} finally { chrome.kill('SIGKILL') }
