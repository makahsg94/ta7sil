#!/usr/bin/env node
/* يقيس ويصوّر صفحة السبورة على مقاس معيّن عبر Chrome headless + CDP.
   node docs/board-shot.mjs --width 1440 --out /downloads/board-1440.png --user U --pass P [--base https://ta7sil-v2.pages.dev] */
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const args = process.argv.slice(2)
const arg = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] ? args[i + 1] : d }
const base = arg('base', 'https://ta7sil-v2.pages.dev')
const width = Number(arg('width', '1440'))
const height = Number(arg('height', '1000'))
const out = arg('out', `/downloads/board-${width}.png`)
const user = arg('user'), pass = arg('pass')
const chapter = arg('chapter', '366c4092-562d-4cf4-8722-cfa308208b82')
const port = Number(arg('port', '9990'))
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
await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 })
await send('Page.navigate', { url: base + '/login' }); await sleep(2000)
const status = await ev(`fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`)
await send('Page.navigate', { url: `${base}/chapters/${chapter}/board` }); await sleep(5000)
const m = await ev(`(()=>{const q=s=>document.querySelector(s);const lay=q('.board-layout'),sh=q('.board-shell'),bd=q('.board'),bar=q('.board-bar');const r=e=>e?Math.round(e.getBoundingClientRect().width):null;const cs=lay?getComputedStyle(lay):null;const main=q('main')||q('.app-main')||document.body;return JSON.stringify({login:${status},viewport:innerWidth,mainW:r(main),layoutDisplay:cs&&cs.display,layoutCols:cs&&cs.gridTemplateColumns,layoutW:r(lay),shellW:r(sh),boardW:r(bd),barW:r(bar),layoutChildren:lay?[...lay.children].map(c=>c.className+':'+Math.round(c.getBoundingClientRect().width)):null,railTab:!!q('.rail-tab'),scrollH:document.documentElement.scrollHeight})})()`)
console.log(m)
console.log('dbg', await ev(`JSON.stringify({ls:localStorage.getItem('tahsil:rail:board'),rail:!!document.querySelector('.board-layout .rail'),keys:Object.keys(localStorage)})`))
if (arg('open', '') === '1') {
  const c1 = await ev(`(()=>{const t=document.querySelector('.rail-tab');if(!t)return 'no-tab';t.click();return 'clicked'})()`)
  await sleep(1200)
  console.log('openClick', c1, await ev(`JSON.stringify({rail:!!document.querySelector('.board-layout .rail'),cls:[...document.querySelectorAll('.board-layout > *')].map(e=>e.className)})`))
}
const steps = Number(arg('steps', '0'))
if (steps > 0) {
  await ev(`(()=>{const b=[...document.querySelectorAll('.board-bar button')].find(x=>x.innerText.includes('التالي'));for(let i=0;i<${steps};i++){if(b)b.click()}return !!b})()`)
  await sleep(1200)
}
const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
if (r?.data) { writeFileSync(out, Buffer.from(r.data, 'base64')); console.log('saved', out) }
chrome.kill()
