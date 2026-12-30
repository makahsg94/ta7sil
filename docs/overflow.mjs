#!/usr/bin/env node
/* فحص التجاوز الأفقي: بيفتح كل صفحة على كذا عرض، ويقيس scrollWidth مقابل innerWidth،
   وبيسمّي العناصر اللي بتعدي حدود الشاشة. */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const args = process.argv.slice(2)
const arg = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d }
const base = arg('base', 'https://ta7sil-v2.pages.dev')
const user = arg('user'), pass = arg('pass')
const widths = (arg('widths', '320,390')).split(',').map(Number)
const port = Number(arg('port', '9700'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const profile = mkdtempSync(join(tmpdir(), 'cdp-'))
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })

async function version() {
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) return await r.json() } catch {}
    await sleep(250)
  }
  throw new Error('chrome did not start')
}
let id = 0
function rpc(ws, method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const msgId = ++id
    const onMsg = (ev) => { const m = JSON.parse(ev.data); if (m.id !== msgId) return; ws.removeEventListener('message', onMsg); m.error ? reject(new Error(method + ': ' + m.error.message)) : resolve(m.result) }
    ws.addEventListener('message', onMsg)
    ws.send(JSON.stringify({ id: msgId, method, params, ...(sessionId ? { sessionId } : {}) }))
  })
}
const PAGES = arg('pages', '/dashboard,/subjects,/exams,/notifications,/summaries,/leaderboard').split(',')
const MEASURE = `(() => {
  const vw = window.innerWidth;
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  const out = [];
  document.querySelectorAll('body *').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    const style = getComputedStyle(el);
    if (style.position === 'fixed') return;
    if (r.right > vw + 1 || r.left < -1) {
      out.push({ tag: el.tagName.toLowerCase(), cls: (el.className || '').toString().slice(0, 60), w: Math.round(r.width), left: Math.round(r.left), right: Math.round(r.right) });
    }
  });
  const seen = new Set();
  const uniq = out.filter((o) => { const k = o.tag + '|' + o.cls; if (seen.has(k)) return false; seen.add(k); return true; });
  uniq.sort((a, b) => b.w - a.w);
  return JSON.stringify({ vw, sw, over: sw - vw, bad: uniq.slice(0, 8) });
})()`

try {
  const v = await version()
  const ws = new WebSocket(v.webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))
  const { targetId } = await rpc(ws, 'Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await rpc(ws, 'Target.attachToTarget', { targetId, flatten: true })
  const send = (m, p) => rpc(ws, m, p, sessionId)
  await send('Page.enable'); await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 800, deviceScaleFactor: 2, mobile: true })
  await send('Page.navigate', { url: base + '/login' })
  await sleep(1200)
  if (user) {
    const login = await send('Runtime.evaluate', { expression: `fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`, awaitPromise: true })
    if (login?.result?.value !== 200) throw new Error('login failed')
  }
  for (const w of widths) {
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: 800, deviceScaleFactor: 2, mobile: w < 700 })
    for (const p of PAGES) {
      await send('Page.navigate', { url: base + p })
      await sleep(1500)
      const r = await send('Runtime.evaluate', { expression: MEASURE, returnByValue: true })
      console.log(w, p, r?.result?.value)
    }
  }
} finally {
  chrome.kill()
}
