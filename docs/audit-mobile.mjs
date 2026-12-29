#!/usr/bin/env node
/* فحص موبايل حقيقي: بيدخل مرة واحدة، وبيلف على الصفحات والمقاسات، وبيرجّع
   قياسات مش آراء: عرض الصفحة، عناصر خارجة بره الشاشة، عناصر صفرية أو متغطية،
   تراكب نصوص، وأهداف لمس أقل من 44px. */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const args = process.argv.slice(2)
const arg = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] ? args[i + 1] : d }
const base = arg('base', 'https://ta7sil.pages.dev')
const user = arg('user'), pass = arg('pass')
const port = Number(arg('port', '9341'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const PAGES = [
  ['dashboard', '/dashboard'],
  ['exams', '/exams'],
  ['subjects', '/subjects'],
  ['subject', '/subjects/62285d22-8b5c-44af-a080-2852075310a2'],
  ['sharh', '/subjects/62285d22-8b5c-44af-a080-2852075310a2/chapters/366c4092-562d-4cf4-8722-cfa308208b82'],
  ['review', '/subjects/62285d22-8b5c-44af-a080-2852075310a2/study/review'],
  ['summaries', '/summaries'],
  ['exam-intro', '/exams'],
  ['landing', '/login'],
]
const VIEWS = [
  [320, 640], [360, 720], [390, 780], [414, 860], [740, 360],
]

const MEASURE = `(() => {
  const vw = innerWidth, docW = document.documentElement.scrollWidth;
  const out = { path: location.pathname, vw, docW, notFound: /غير موجود/.test((document.body.innerText||'').slice(0,400)), overflow: [], zero: [], tiny: [], overlap: [] };
  const box = (e) => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; };
  const name = (e) => (e.tagName + '.' + String(e.className || '').split(' ').slice(0,2).join('.')).slice(0, 46);
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    const b = box(e); if (b.w === 0 && b.h === 0) continue;
    if (b.r > vw + 1 || b.l < -1) out.overflow.push(name(e) + ' ' + b.l + '..' + b.r);
    if (b.h === 0 && (e.textContent || '').trim().length > 2) out.zero.push(name(e) + ' h=0');
  }
  for (const e of document.querySelectorAll('a,button,[role=button],input,select,summary')) {
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const b = box(e); if (!b.w || !b.h) continue;
    if (b.h < 44 || b.w < 44) out.tiny.push(name(e) + ' ' + b.w + 'x' + b.h);
  }
  const texts = [...document.querySelectorAll('h1,h2,h3,p,span,strong,b,a,button,li')].filter(e => e.children.length === 0 && (e.textContent||'').trim().length > 1);
  const rects = texts.map(e => ({ n: name(e), b: box(e), el: e })).filter(x => x.b.w > 0 && x.b.h > 0);
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i].b, c = rects[j].b;
    if (rects[i].el.contains(rects[j].el) || rects[j].el.contains(rects[i].el)) continue;
    const ox = Math.min(a.r, c.r) - Math.max(a.l, c.l), oy = Math.min(a.b, c.b) - Math.max(a.t, c.t);
    if (ox > 6 && oy > 6) out.overlap.push(rects[i].n + ' × ' + rects[j].n + ' ' + ox + 'x' + oy);
  }
  out.overflow = out.overflow.slice(0, 8); out.zero = out.zero.slice(0, 6); out.tiny = out.tiny.slice(0, 8); out.overlap = out.overlap.slice(0, 6);
  return JSON.stringify(out);
})()`

const profile = mkdtempSync(join(tmpdir(), 'audit-'))
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })

async function version() {
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); return await r.json() } catch { await sleep(250) }
  }
  throw new Error('chrome did not start')
}

try {
  const v = await version()
  const ws = new WebSocket(v.webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))
  let id = 0
  const rpc = (method, params, sessionId) => new Promise((resolve, reject) => {
    const msgId = ++id
    const onMsg = (ev) => {
      const m = JSON.parse(ev.data)
      if (m.id !== msgId) return
      ws.removeEventListener('message', onMsg)
      m.error ? reject(new Error(method + ': ' + m.error.message)) : resolve(m.result)
    }
    ws.addEventListener('message', onMsg)
    ws.send(JSON.stringify({ id: msgId, method, params, ...(sessionId ? { sessionId } : {}) }))
  })
  const { targetId } = await rpc('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await rpc('Target.attachToTarget', { targetId, flatten: true })
  const send = (m, p) => rpc(m, p, sessionId)
  await send('Page.enable'); await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 780, deviceScaleFactor: 2, mobile: true })
  await send('Page.navigate', { url: base + '/login' })
  await sleep(1500)
  const login = await send('Runtime.evaluate', { expression: `fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`, awaitPromise: true })
  if (login?.result?.value !== 200) throw new Error('login failed: ' + login?.result?.value)

  const rows = []
  for (const [name, path] of PAGES) {
    for (const [w, h] of VIEWS) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 700 })
      await send('Page.navigate', { url: base + path })
      await sleep(1600)
      const r = await send('Runtime.evaluate', { expression: MEASURE, returnByValue: true })
      const m = JSON.parse(r?.result?.value || '{}')
      rows.push({ page: name, want: path, ...m, w, h })
    }
  }
  console.log(JSON.stringify(rows, null, 1))
} finally {
  chrome.kill('SIGKILL')
}
