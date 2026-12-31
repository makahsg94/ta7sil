#!/usr/bin/env node
/* بروفايل الصفحات: كل طلب، حجمه، وزمنه. بيتسجل من performance entries جوه المتصفح.
   node docs/profile-pages.mjs --user U --pass P --pages /dashboard,/subjects --out /tmp/prof.json */
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const args = process.argv.slice(2)
const arg = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] ? args[i + 1] : d }
const base = arg('base', 'https://ta7sil.pages.dev')
const user = arg('user'), pass = arg('pass')
const out = arg('out', '/tmp/prof.json')
const port = Number(arg('port', '10100'))
const pages = arg('pages', '/dashboard').split(',')
const wait = Number(arg('wait', '4500'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const profile = mkdtempSync(join(tmpdir(), 'cdp-'))
const chrome = spawn('/usr/bin/google-chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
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
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
await send('Page.navigate', { url: base + '/login' }); await sleep(2000)
await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)

const result = []
for (const path of pages) {
  await send('Page.navigate', { url: 'about:blank' }); await sleep(300)
  await send('Page.navigate', { url: base + path }); await sleep(wait)
  const raw = await ev(`(()=>{
    const res = performance.getEntriesByType('resource').map(e=>({n:e.name.replace(location.origin,''),t:e.initiatorType,tr:e.transferSize,enc:e.encodedBodySize,d:Math.round(e.duration)}));
    const nav = performance.getEntriesByType('navigation')[0]||{};
    const fcp = (performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime||null;
    const lcp = (performance.getEntriesByType('largest-contentful-paint').slice(-1)[0]||{}).startTime||null;
    return JSON.stringify({res, nav:{ttfb:Math.round(nav.responseStart||0),dcl:Math.round(nav.domContentLoadedEventEnd||0),load:Math.round(nav.loadEventEnd||0),tr:nav.transferSize||0,enc:nav.encodedBodySize||0}, fcp: fcp&&Math.round(fcp), lcp: lcp&&Math.round(lcp), title: document.title, h: document.body.innerText.length});
  })()`)
  const page = JSON.parse(raw)
  const api = page.res.filter((r) => r.n.startsWith('/api/'))
  const js = page.res.filter((r) => r.t === 'script')
  const sum = (a, k) => a.reduce((x, r) => x + (r[k] || 0), 0)
  result.push({
    path,
    title: page.title,
    apiCalls: api.length,
    apiBytes: sum(api, 'tr'),
    apiTime: Math.round(Math.max(0, ...api.map((r) => r.d))),
    apiList: api.map((r) => ({ n: r.n, kb: Math.round(r.tr / 1024), ms: r.d })),
    jsFiles: js.length,
    jsBytes: sum(js, 'tr'),
    totalBytes: sum(page.res, 'tr') + (page.nav.tr || 0),
    ttfb: page.nav.ttfb,
    fcp: page.fcp,
    lcp: page.lcp,
    dcl: page.nav.dcl,
    load: page.nav.load,
  })
  console.log(path, 'api', api.length, Math.round(sum(api, 'tr') / 1024) + 'KB', 'total', Math.round((sum(page.res, 'tr') + (page.nav.tr || 0)) / 1024) + 'KB', 'fcp', page.fcp, 'lcp', page.lcp, 'load', page.nav.load)
}
writeFileSync(out, JSON.stringify(result, null, 1))
console.log('saved', out)
chrome.kill()
