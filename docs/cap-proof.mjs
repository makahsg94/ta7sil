const base = 'https://ta7sil.pages.dev'
const login = async (u, p) => {
  const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ username: u, password: p }) })
  return { status: r.status, cookie: (r.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ') }
}
const call = async (cookie, path, method = 'GET', body) => {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', origin: base, cookie }, body: body ? JSON.stringify(body) : undefined })
  const t = await r.text()
  return { status: r.status, text: t.slice(0, 120) }
}
const [u, p] = process.argv.slice(2)
const s = await login(u, p)
const out = []
for (let i = 0; i < 5; i++) {
  const c = await call(s.cookie, '/api/exams/exam-practice-01/attempts', 'POST', { types: ['mcq'], counts: { mcq: 2 } })
  let id = null
  try { id = JSON.parse(c.text).attemptId } catch {}
  out.push(c.status)
  if (id) await call(s.cookie, `/api/attempts/${id}/submit`, 'POST', {})
  else out[out.length - 1] = c.status + ':' + (c.text.match(/"error":"([^"]{0,40})/) || [])[1]
}
console.log(u, '->', out.join(' | '))
