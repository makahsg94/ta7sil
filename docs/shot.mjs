#!/usr/bin/env node
/**
 * تصوير صفحة على مقاس موبايل 390 عبر Chrome headless + CDP.
 *
 * الاستخدام:
 *   node docs/shot.mjs --url http://localhost:8788 --path /dashboard --out /tmp/shot.png \
 *        --user USER --pass PASS [--height 2400] [--dark] [--wait 1500]
 *
 * بيعمل تسجيل دخول بالـAPI من جوّه المتصفح (الكوكي بتتحفظ تلقائيًا)، وبعدين يفتح
 * الصفحة ويصوّرها بالطول الكامل.
 */
import { spawn } from 'node:child_process'
import { writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const args = process.argv.slice(2)
const arg = (n, d) => {
  const i = args.indexOf('--' + n)
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d
}
const rawUrl = arg('url', 'http://localhost:8788')
/* لو المستخدم مرّر المسار جوّه الـ--url، بنفصله. قبل كده كان --url .../exams
   مع الافتراضي /dashboard بيتحول لـ/exams/dashboard وبيصوّر صفحة خطأ. */
let base = rawUrl
let path = arg('path', '')
if (!path) {
  try {
    const u = new URL(rawUrl)
    base = u.origin
    path = (u.pathname || '/') + (u.search || '')
  } catch {
    path = '/dashboard'
  }
}
const out = arg('out', '/tmp/shot.png')
const user = arg('user')
const pass = arg('pass')
const height = Number(arg('height', '2400'))
const dark = args.includes('--dark')
const waitMs = Number(arg('wait', '1800'))
const port = Number(arg('port', '9333'))
const width = Number(arg('width', '390'))

const profile = arg('profile') ? arg('profile') : mkdtempSync(join(tmpdir(), 'cdp-'))
const offline = args.includes('--offline')
const chrome = spawn('/usr/bin/google-chrome', [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
  '--force-device-scale-factor=2', 'about:blank',
], { stdio: 'ignore' })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function version() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`)
      if (r.ok) return await r.json()
    } catch {}
    await sleep(250)
  }
  throw new Error('chrome did not start')
}

let id = 0
function rpc(ws, method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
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
}

try {
  const v = await version()
  const ws = new WebSocket(v.webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))

  const { targetId } = await rpc(ws, 'Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await rpc(ws, 'Target.attachToTarget', { targetId, flatten: true })
  const send = (m, p) => rpc(ws, m, p, sessionId)

  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: width < 700 })
  await send('Page.navigate', { url: base + '/login' })
  await sleep(1200)

  if (dark) {
    await send('Runtime.evaluate', { expression: `localStorage.setItem('tahsil.theme','dark')` })
  }

  if (user) {
    const login = await send('Runtime.evaluate', {
      expression: `fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(user)},password:${JSON.stringify(pass)}})}).then(r=>r.status)`,
      awaitPromise: true,
    })
    const status = login?.result?.value
    if (status !== 200) throw new Error('login failed: HTTP ' + status)
  }

  await send('Page.navigate', { url: base + path })

  /* --immediate: صوّر على طول من غير ما تستنى المحتوى (لشاشة الافتتاح) */
  const immediate = args.includes('--immediate')
  if (immediate) {
    await sleep(waitMs)
    const shot0 = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(out, Buffer.from(shot0.data, 'base64'))
    console.log(JSON.stringify({ ok: true, out, immediate: true }))
    chrome.kill('SIGKILL')
    process.exit(0)
  }

  /* استنى لحد ما الصفحة تطلع محتوى حقيقي مش سبينر تحميل */
  const deadline = Date.now() + Math.max(waitMs, 15000)
  let textLen = 0
  while (Date.now() < deadline) {
    const r = await send('Runtime.evaluate', {
      expression: `(document.body.innerText||'').replace(/\s+/g,' ').trim().length`,
      returnByValue: true,
    })
    textLen = Number(r?.result?.value || 0)
    const loading = await send('Runtime.evaluate', {
      expression: `!!document.querySelector('.loading,.spinner,[class*=loading]')`,
      returnByValue: true,
    })
    if (textLen > 200 && !loading?.result?.value) break
    await sleep(400)
  }
  await sleep(900)

  const capViewport = args.includes('--cap-viewport')
  const h = await send('Runtime.evaluate', { expression: 'document.documentElement.scrollHeight', returnByValue: true })
  const full = capViewport ? height : Math.min(7000, Math.max(600, Number(h?.result?.value || height)))
  await send('Emulation.setDeviceMetricsOverride', { width, height: full, deviceScaleFactor: 2, mobile: width < 700 })
  await sleep(600)

  /* تأكيد إن الصفحة اللي اتفتحت هي المطلوبة، مش صفحة "غير موجود" */
  const guard = await send('Runtime.evaluate', {
    expression: `JSON.stringify({p:location.pathname,t:document.title.slice(0,80),body:(document.body.innerText||'').replace(/\\s+/g,' ').trim().slice(0,300)})`,
    returnByValue: true,
  })
  const seen = JSON.parse(guard?.result?.value || '{}')
  const want = path.split('?')[0]
  const notFound = /غير موجود/.test(seen.body || '')
  if (notFound || (want !== '/' && seen.p && seen.p.replace(/\/$/, '') !== want.replace(/\/$/, ''))) {
    console.log(JSON.stringify({ error: 'wrong page', wanted: want, got: seen.p, title: seen.t, body: seen.body }))
    process.exitCode = 4
    chrome.kill('SIGKILL')
    process.exit(4)
  }

  if (arg('block')) {
    await send('Network.enable', {})
    await send('Network.setBlockedURLs', { urls: arg('block').split(',') })
    await send('Page.reload', {})
    await sleep(2500)
  }

  if (args.includes('--nocache')) {
    await send('Network.enable', {})
    await send('Network.setCacheDisabled', { cacheDisabled: true })
  }

  if (offline) {
    await send('Network.enable', {})
    await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
    await send('Page.reload', {})
    await sleep(2500)
  }

  const expr = arg('expr', '')
  const pre = arg('pre', '')
  if (pre) {
    await send('Runtime.evaluate', { expression: pre, awaitPromise: true })
    await sleep(700)
  }
  if (expr) {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })
    console.log(JSON.stringify({ eval: r?.result?.value }))
  }

  const shot = await send('Page.captureScreenshot', capViewport ? { format: 'png' } : { format: 'png', captureBeyondViewport: true })
  writeFileSync(out, Buffer.from(shot.data, 'base64'))
  console.log(JSON.stringify({ ok: true, out, height: full }))
} finally {
  chrome.kill('SIGKILL')
}
