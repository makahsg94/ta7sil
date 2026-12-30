#!/usr/bin/env node
/**
 * فحص الصفحات على الموقع الحقيقي: بيفتح كل صفحة على مقاس 390، بيجمع أخطاء الكونسول
 * وفشل الشبكة، وبيتأكد إن المحتوى طلع فعلاً. بيعمل حسابين مؤقتين (طالب + أدمن) ويمسحهم.
 *
 *   node docs/pagecheck.mjs --base https://ta7sil.pages.dev
 */
import crypto from 'node:crypto'
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { connect } from '@tursodatabase/serverless'

const args = process.argv.slice(2)
const arg = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d }
const base = arg('base', 'https://ta7sil.pages.dev')
const port = Number(arg('port', '9444'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const now = new Date().toISOString()
function makeUser(role) {
  const tag = crypto.randomBytes(3).toString('hex')
  const username = `qa_pc_${role === 'super_admin' ? 'a' : 's'}_${tag}`
  const password = 'Qa!' + crypto.randomBytes(8).toString('hex')
  const salt = crypto.randomBytes(16)
  const hash = crypto.pbkdf2Sync(password, salt, 20000, 32, 'sha256').toString('hex')
  return { id: 'u_' + crypto.randomBytes(8).toString('hex'), username, password, hash, salt: salt.toString('base64'), role }
}
const student = makeUser('student')
const admin = makeUser('super_admin')
for (const u of [student, admin]) {
  await conn.run(
    `INSERT INTO users (id, username, name, role, password_hash, password_salt, status, created_at, updated_at, hide_from_leaderboard)
     VALUES (?,?,?,?,?,?,'active',?,?,1)`,
    u.id, u.username, 'فحص صفحات', u.role, u.hash, u.salt, now, now,
  )
}
async function cleanup() {
  for (const u of [student, admin]) {
    await conn.batch([
      { sql: 'DELETE FROM answers WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id = ?)', args: [u.id] },
      { sql: 'DELETE FROM attempts WHERE user_id = ?', args: [u.id] },
      { sql: 'DELETE FROM sessions WHERE user_id = ?', args: [u.id] },
      { sql: 'DELETE FROM activity WHERE user_id = ?', args: [u.id] },
      { sql: 'DELETE FROM chapter_progress WHERE user_id = ?', args: [u.id] },
      { sql: 'DELETE FROM users WHERE id = ?', args: [u.id] },
    ], 'immediate')
  }
  const left = await conn.get("SELECT COUNT(*) AS n FROM users WHERE username LIKE 'qa_pc_%'")
  const total = await conn.get('SELECT COUNT(*) AS n FROM users')
  console.log(`\nتنظيف: qa_pc_left=${left.n} users_total=${total.n}`)
}

const law = await conn.get("SELECT id FROM subjects WHERE name = 'قانون'")
const exam = await conn.get('SELECT id FROM exams ORDER BY id LIMIT 1')
const chapter = await conn.get("SELECT c.id, c.subject_id FROM chapters c JOIN subjects s ON s.id=c.subject_id ORDER BY c.position LIMIT 1")

const profile = mkdtempSync(join(tmpdir(), 'pc-'))
const chrome = spawn('/usr/bin/google-chrome', [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', 'about:blank',
], { stdio: 'ignore' })

async function version() {
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) return await r.json() } catch {}
    await sleep(250)
  }
  throw new Error('chrome did not start')
}

let msgId = 0
function rpc(ws, method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++msgId
    const onMsg = (ev) => {
      const m = JSON.parse(ev.data)
      if (m.id !== id) return
      ws.removeEventListener('message', onMsg)
      m.error ? reject(new Error(method + ': ' + m.error.message)) : resolve(m.result)
    }
    ws.addEventListener('message', onMsg)
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }))
  })
}

const results = []
try {
  const v = await version()
  const ws = new WebSocket(v.webSocketDebuggerUrl)
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))
  const { targetId } = await rpc(ws, 'Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await rpc(ws, 'Target.attachToTarget', { targetId, flatten: true })
  const send = (m, p) => rpc(ws, m, p, sessionId)
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Network.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 1400, deviceScaleFactor: 2, mobile: true })

  let errors = []
  let bad = []
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data)
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      errors.push((m.params.args || []).map((a) => a.value || a.description || '').join(' ').slice(0, 160))
    }
    if (m.method === 'Runtime.exceptionThrown') {
      errors.push('exception: ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '').slice(0, 160))
    }
    if (m.method === 'Network.responseReceived') {
      const r = m.params.response
      if (r.status >= 400) bad.push(`${r.status} ${r.url.replace(base, '').slice(0, 80)}`)
    }
  })

  async function login(u) {
    await send('Page.navigate', { url: base + '/login' })
    await sleep(900)
    const r = await send('Runtime.evaluate', {
      expression: `fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:location.origin},credentials:'same-origin',body:JSON.stringify({username:${JSON.stringify(u.username)},password:${JSON.stringify(u.password)}})}).then(r=>r.status)`,
      awaitPromise: true,
    })
    if (r?.result?.value !== 200) throw new Error('login failed ' + r?.result?.value)
  }

  async function visit(path, expect, user) {
    errors = []
    bad = []
    if (user) await login(user)
    await send('Page.navigate', { url: base + path })
    const deadline = Date.now() + 15000
    let text = ''
    while (Date.now() < deadline) {
      const r = await send('Runtime.evaluate', { expression: `(document.body.innerText||'')`, returnByValue: true })
      text = String(r?.result?.value || '')
      if (text.replace(/\s+/g, ' ').trim().length > 200) break
      await sleep(400)
    }
    await sleep(700)
    const ok = expect.every((word) => text.includes(word))
    results.push({ path, ok, missing: expect.filter((w) => !text.includes(w)), errors: [...errors], bad: [...bad], len: text.length })
    console.log(`${ok && !errors.length ? 'PASS' : 'FAIL'}  ${path}  text=${text.length} console=${errors.length} http4xx=${bad.length}${ok ? '' : '  missing=' + expect.filter((w) => !text.includes(w)).join(',')}`)
    if (errors.length) console.log('   console:', errors.slice(0, 3).join(' | '))
    if (bad.length) console.log('   http:', bad.slice(0, 4).join(' | '))
  }

  await visit('/dashboard', ['أهلًا'], student)
  await visit('/subjects', ['المواد'], student)
  await visit(`/subjects/${law.id}`, ['قانون'], student)
  await visit(`/exams/${exam.id}`, ['امتحان'], student)
  await visit(`/subjects/${law.id}/revision`, ['السبورة بالصوت', 'بنك الأسئلة'], student)
  await visit(`/subjects/${chapter.subject_id}/chapters/${chapter.id}`, ['محتويات الفصل', 'الأقسام المكتملة'], student)
  await visit('/exams', ['قيد الإعداد', 'امتحان'], student)
  await visit('/summaries', ['الملخصات'], student)
  await visit('/admin', ['الإدارة'], admin)

  const failed = results.filter((r) => !r.ok || r.errors.length)
  console.log(`\n${results.length - failed.length}/${results.length} صفحة سليمة`)
} finally {
  try { chrome.kill('SIGKILL') } catch {}
  await cleanup()
}
