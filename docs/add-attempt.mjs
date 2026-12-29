#!/usr/bin/env node
/* محاولة إضافية لحساب موجود — للاختبار البصري على بيانات متدرجة. */
const args = process.argv.slice(2)
const arg = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d }
const base = arg('url', 'https://dash-preview.ta7sil.pages.dev')
const username = arg('user'), password = arg('pass'), examId = arg('exam')
const target = Number(arg('acc', '0.7'))
const jar = new Map()
async function api(path, { method = 'GET', body } = {}) {
  const headers = { origin: base }
  if (body !== undefined) headers['content-type'] = 'application/json'
  if (jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join('; ')
  const res = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  for (const c of res.headers.getSetCookie?.() || []) { const [p] = c.split(';'); const i = p.indexOf('='); if (i > 0) jar.set(p.slice(0, i), p.slice(i + 1)) }
  const text = await res.text(); let data = null; try { data = text ? JSON.parse(text) : null } catch {}
  if (!res.ok) throw new Error(`${path} → ${res.status} ${text.slice(0, 120)}`)
  return data
}
await api('/api/auth/login', { method: 'POST', body: { username, password } })
const st = await api(`/api/exams/${examId}/attempts`, { method: 'POST', body: {} })
const full = await api(`/api/attempts/${st.attemptId}`)
const { connect } = await import('@tursodatabase/serverless')
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const ids = (full.questions || []).map((q) => q.id)
const rows = ids.length ? await conn.all(`SELECT question_id, id, is_correct FROM question_options WHERE question_id IN (${ids.map(() => '?').join(',')})`, ...ids) : []
const key = new Map(rows.filter((r) => Number(r.is_correct) === 1).map((r) => [r.question_id, r.id]))
for (let i = 0; i < (full.questions || []).length; i++) {
  const q = full.questions[i]
  const opts = (q.options || []).map((o) => o.id)
  if (!opts.length) continue
  const right = key.get(q.id)
  const roll = ((i * 2654435761) % 1000) / 1000
  const chosen = roll < target && right && opts.includes(right) ? right : (opts.find((o) => o !== right) ?? opts[0])
  await api(`/api/attempts/${st.attemptId}/answers/${q.id}`, { method: 'PUT', body: { answer: { optionId: chosen } } })
}
const sub = await api(`/api/attempts/${st.attemptId}/submit`, { method: 'POST', body: {} })
console.log(JSON.stringify({ exam: examId, percent: sub?.result?.percent ?? null }))
