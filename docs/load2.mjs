/* node docs/load2.mjs login <user> <pass> <n> [bursts]
   node docs/load2.mjs api   <user> <pass> <n>
   التجربة فقط. */
const BASE = 'https://ta7sil-v2.pages.dev'
const EXAM = 'exam-practice-02'
const [phase, user, pass, nArg, bArg] = process.argv.slice(2)
const N = Number(nArg), BURSTS = Number(bArg || 1)
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * p))]) }
async function req(path, { method = 'GET', cookie, body } = {}) {
  const t0 = performance.now()
  try {
    const r = await fetch(BASE + path, { method, headers: { 'content-type': 'application/json', origin: BASE, ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(60000) })
    const txt = await r.text(); const ms = performance.now() - t0
    return { ms, status: r.status, txt, cookie: (r.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ') }
  } catch (e) { return { ms: performance.now() - t0, status: 0, err: String(e).slice(0, 60) } }
}
const stat = (list) => {
  const ok = list.filter((r) => r.status >= 200 && r.status < 400); const codes = {}
  for (const r of list) codes[r.status] = (codes[r.status] || 0) + 1
  return { n: list.length, ok: ok.length, errRate: list.length ? +(((list.length - ok.length) / list.length) * 100).toFixed(1) : null, codes,
    p50: pct(ok.map((r) => r.ms), .5), p95: pct(ok.map((r) => r.ms), .95), p99: pct(ok.map((r) => r.ms), .99), max: ok.length ? Math.round(Math.max(...ok.map((r) => r.ms))) : null }
}
const burst = (n, fn) => Promise.all(Array.from({ length: n }, (_, i) => fn(i)))
const rps = (list, ms) => +(list.length / (ms / 1000)).toFixed(1)

if (phase === 'login') {
  for (let b = 1; b <= BURSTS; b++) {
    const t0 = performance.now()
    const batch = await burst(N, () => req('/api/auth/login', { method: 'POST', body: { username: user, password: pass } }))
    const ms = performance.now() - t0
    console.log(JSON.stringify({ phase: 'login', concurrent: N, burst: b, ...stat(batch), wallMs: Math.round(ms), rps: rps(batch, ms) }))
  }
} else {
  // جلسات قليلة مشتركة (المنصة بتحتفظ بعدد محدود من الجلسات لكل مستخدم)
  const sess = []
  for (let i = 0; i < 4; i++) { const r = await req('/api/auth/login', { method: 'POST', body: { username: user, password: pass } }); if (r.cookie) sess.push(r.cookie) }
  if (!sess.length) { console.log(JSON.stringify({ error: 'no session' })); process.exit(1) }
  const ck = (i) => sess[i % sess.length]
  const t1 = performance.now()
  const dash = await burst(N, (i) => req('/api/dashboard', { cookie: ck(i) }))
  console.log(JSON.stringify({ phase: 'dashboard', concurrent: N, ...stat(dash), wallMs: Math.round(performance.now() - t1), rps: rps(dash, performance.now() - t1) }))
  const cap = Math.min(N, 150)
  const t2 = performance.now()
  const starts = await burst(cap, (i) => req(`/api/exams/${EXAM}/attempts`, { method: 'POST', cookie: ck(i), body: { types: ['mcq'], counts: { mcq: 3 } } }))
  console.log(JSON.stringify({ phase: 'exam_start', concurrent: cap, ...stat(starts), wallMs: Math.round(performance.now() - t2), rps: rps(starts, performance.now() - t2) }))
  const ids = []; for (const s of starts) { try { const j = JSON.parse(s.txt); if (j.attemptId) ids.push(j.attemptId) } catch {} }
  if (ids.length) {
    const t3 = performance.now()
    const ans = await burst(Math.min(N, ids.length), (i) => req(`/api/attempts/${ids[i % ids.length]}/answers/lawh-01`, { method: 'PUT', cookie: ck(i), body: { answer: 'أ' } }))
    console.log(JSON.stringify({ phase: 'answer_save', concurrent: ans.length, ...stat(ans), wallMs: Math.round(performance.now() - t3), rps: rps(ans, performance.now() - t3) }))
    const t4 = performance.now()
    const sub = await burst(Math.min(N, ids.length), (i) => req(`/api/attempts/${ids[i % ids.length]}/submit`, { method: 'POST', cookie: ck(i), body: {} }))
    console.log(JSON.stringify({ phase: 'submit', concurrent: sub.length, ...stat(sub), wallMs: Math.round(performance.now() - t4), rps: rps(sub, performance.now() - t4) }))
  }
}
