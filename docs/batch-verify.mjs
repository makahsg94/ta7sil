import { connect } from '@tursodatabase/serverless'
const base = process.argv[2] || 'https://ta7sil-v2.pages.dev'
const user = process.argv[3], pass = process.argv[4]
const H = { 'content-type': 'application/json', origin: base }
const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: H, body: JSON.stringify({ username: user, password: pass }) })
const cookie = (login.headers.get('set-cookie') || '').split(';')[0]
const A = { ...H, cookie }
const j = async (r) => { const t = await r.text(); try { return JSON.parse(t) } catch { return { raw: t.slice(0, 200), status: r.status } } }
const post = async (p, b) => j(await fetch(base + p, { method: 'POST', headers: A, body: JSON.stringify(b) }))
const get = async (p) => j(await fetch(base + p, { headers: A }))

const created = await post('/api/exams/exam-practice-02/attempts', { types: { mcq: 4 }, counts: { mcq: 4 } })
const attemptId = created?.attempt?.id || created?.id || created?.attemptId
console.log('attempt', attemptId, JSON.stringify(created).slice(0, 160))
if (!attemptId) process.exit(1)
const data = await get(`/api/attempts/${attemptId}`)
const qs = (data?.questions || []).map((q) => q.id)
console.log('questions', qs.length)
const ans = (qid, v) => ({ questionId: qid, answer: v })

const b1 = await post(`/api/attempts/${attemptId}/answers`, { seq: 1, answers: [ans(qs[0], 'A'), ans(qs[1], 'B')] })
console.log('seq1', JSON.stringify(b1))
const b1again = await post(`/api/attempts/${attemptId}/answers`, { seq: 1, answers: [ans(qs[0], 'ZZZ')] })
console.log('seq1-repeat', JSON.stringify(b1again))
const b3 = await post(`/api/attempts/${attemptId}/answers`, { seq: 3, answers: [ans(qs[2], 'C')] })
console.log('seq3', JSON.stringify(b3))
const stale = await post(`/api/attempts/${attemptId}/answers`, { seq: 2, answers: [ans(qs[0], 'STALE')] })
console.log('seq2-after-3', JSON.stringify(stale))

/* دفعتين متزامنتين بالظبط: المفروض واحدة بس تكسب */
const [p4, p5] = await Promise.all([
  post(`/api/attempts/${attemptId}/answers`, { seq: 4, answers: [ans(qs[0], 'D')] }),
  post(`/api/attempts/${attemptId}/answers`, { seq: 5, answers: [ans(qs[1], 'E')] }),
])
console.log('parallel', JSON.stringify(p4), JSON.stringify(p5))

const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const st = await conn.get('SELECT answers_seq, status FROM attempts WHERE id = ?', attemptId)
const rows = await conn.all('SELECT question_id, answer_json FROM answers WHERE attempt_id = ? ORDER BY question_id', attemptId)
console.log('db', JSON.stringify(st), JSON.stringify(rows.map((r) => [r.question_id.slice(0, 8), r.answer_json])))
const sub = await post(`/api/attempts/${attemptId}/submit`, {})
console.log('submit', JSON.stringify(sub).slice(0, 120))
const after = await conn.get('SELECT status, score, max_score, answers_seq FROM attempts WHERE id = ?', attemptId)
const n = await conn.get('SELECT COUNT(*) AS n FROM answers WHERE attempt_id = ?', attemptId)
console.log('after', JSON.stringify(after), 'answers', n.n)
