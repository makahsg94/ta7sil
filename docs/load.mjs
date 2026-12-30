/* اختبار حمل متدرّج على نسخة التجربة فقط.
   node docs/load.mjs <user> <pass> [steps]   steps="50,100,250,500" */
const BASE = 'https://ta7sil-v2.pages.dev'
const [user, pass, stepsArg] = process.argv.slice(2)
const STEPS = (stepsArg || '50,100,250,500').split(',').map(Number)
const EXAM = 'exam-practice-02'
const BURSTS = 2

const pct = (arr, p) => { if (!arr.length) return null; const s = [...arr].sort((a, b) => a - b); return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * p))]) }

async function req(path, { method = 'GET', cookie, body, timeout = 40000 } = {}) {
  const t0 = performance.now()
  try {
    const r = await fetch(BASE + path, {
      method,
      headers: { 'content-type': 'application/json', origin: BASE, ...(cookie ? { cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeout),
    })
    const txt = await r.text()
    const ms = performance.now() - t0
    return { ms, status: r.status, txt, cookie: (r.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ') }
  } catch (e) {
    return { ms: performance.now() - t0, status: 0, err: String(e).slice(0, 80) }
  }
}
const stat = (list) => {
  const ok = list.filter((r) => r.status >= 200 && r.status < 400)
  const bad = list.filter((r) => r.status === 0)
  const codes = {}
  for (const r of list) codes[r.status] = (codes[r.status] || 0) + 1
  return {
    n: list.length, ok: ok.length,
    errRate: list.length ? +(((list.length - ok.length) / list.length) * 100).toFixed(1) : null,
    connErr: bad.length, codes,
    p50: pct(ok.map((r) => r.ms), 0.5), p95: pct(ok.map((r) => r.ms), 0.95), p99: pct(ok.map((r) => r.ms), 0.99),
    max: ok.length ? Math.round(Math.max(...ok.map((r) => r.ms))) : null,
  }
}
const burst = (n, fn) => Promise.all(Array.from({ length: n }, (_, i) => fn(i)))

const out = []
for (const N of STEPS) {
  const step = { concurrent: N }
  // 1) تسجيل الدخول
  const logins = []
  for (let b = 0; b < BURSTS; b++) {
    const t0 = performance.now()
    const batch = await burst(N, () => req('/api/auth/login', { method: 'POST', body: { username: user, password: pass } }))
    step[`login_s${b + 1}`] = { ...stat(batch), rps: +(batch.length / ((performance.now() - t0) / 1000)).toFixed(1) }
    logins.push(...batch)
  }
  const cookies = logins.filter((r) => r.status === 200 && r.cookie).map((r) => r.cookie)
  // 2) الداشبورد
  const dash = []
  for (let b = 0; b < BURSTS; b++) {
    const t0 = performance.now()
    const batch = await burst(Math.min(N, cookies.length), (i) => req('/api/dashboard', { cookie: cookies[i % cookies.length] }))
    step[`dash_s${b + 1}`] = { ...stat(batch), rps: +(batch.length / ((performance.now() - t0) / 1000)).toFixed(1) }
    dash.push(...batch)
  }
  // 3) بدء امتحان (محدود بـ200 عشان ما نغرقش قاعدة البيانات)
  const startN = Math.min(N, 200)
  const t0 = performance.now()
  const starts = await burst(startN, (i) => req(`/api/exams/${EXAM}/attempts`, { method: 'POST', cookie: cookies[i % cookies.length], body: { types: ['mcq'], counts: { mcq: 3 } } }))
  step.exam_start = { ...stat(starts), rps: +(starts.length / ((performance.now() - t0) / 1000)).toFixed(1) }
  const ids = []
  for (const s of starts) { try { const j = JSON.parse(s.txt); if (j.attemptId) ids.push(j.attemptId) } catch {} }
  // 4) حفظ إجابة
  const ansN = Math.min(N, ids.length)
  const t1 = performance.now()
  const answers = await burst(ansN, (i) => req(`/api/attempts/${ids[i % ids.length]}/answers/lawh-01`, { method: 'PUT', cookie: cookies[i % cookies.length], body: { answer: 'أ' } }))
  step.answer_save = { ...stat(answers), rps: +(answers.length / ((performance.now() - t1) / 1000)).toFixed(1) }
  // 5) تسليم
  const t2 = performance.now()
  const submits = await burst(Math.min(N, ids.length), (i) => req(`/api/attempts/${ids[i % ids.length]}/submit`, { method: 'POST', cookie: cookies[i % cookies.length], body: {} }))
  step.submit = { ...stat(submits), rps: +(submits.length / ((performance.now() - t2) / 1000)).toFixed(1) }
  out.push(step)
  console.log(JSON.stringify(step))
  const hardFail = step.submit.errRate > 20 || step.login_s1.errRate > 20
  if (hardFail) { console.log('STOP: error rate above 20% at concurrency ' + N); break }
}
console.log('SUMMARY ' + JSON.stringify(out))
