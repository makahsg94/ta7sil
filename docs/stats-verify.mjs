/* تحقق: دقايق المذاكرة اللي الصفحة بتعرضها = مجموع مدد المحاولات بسقف مدة الامتحان */
import { connect } from '@tursodatabase/serverless'
const base = process.argv[2] || 'https://ta7sil-v2.pages.dev'
const user = process.argv[3], pass = process.argv[4]
const H = { 'content-type': 'application/json', origin: base }
const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: H, body: JSON.stringify({ username: user, password: pass }) })
const cookie = (login.headers.get('set-cookie') || '').split(';')[0]
const A = { ...H, cookie }
const j = async (r) => JSON.parse(await r.text())
const post = (p, b) => fetch(base + p, { method: 'POST', headers: A, body: JSON.stringify(b) }).then(j)
const get = (p) => fetch(base + p, { headers: A }).then(j)
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })

const mk = async (exam) => {
  const a = await post(`/api/exams/${exam}/attempts`, { types: { mcq: 4 }, counts: { mcq: 4 } })
  const d = await get(`/api/attempts/${a.attemptId}`)
  await post(`/api/attempts/${a.attemptId}/answers`, { seq: 1, answers: d.questions.slice(0, 2).map((q) => ({ questionId: q.id, answer: 'A' })) })
  return a.attemptId
}
const a1 = await mk('exam-practice-02')
await new Promise((r) => setTimeout(r, 2000))
await post(`/api/attempts/${a1}/submit`, {})
/* محاولة تانية اتسابت مفتوحة 20 ساعة، وبعدين اتسلمت */
const a2 = await mk('exam-practice-03')
const startedBack = new Date(Date.now() - 20 * 3600 * 1000).toISOString()
await conn.run('UPDATE attempts SET started_at = ? WHERE id = ?', startedBack, a2)
await post(`/api/attempts/${a2}/submit`, {})

const dash = await get('/api/dashboard')
const shown = dash?.mastery?.minutes
const rows = await conn.all(`SELECT at.id, e.duration_minutes AS allot, at.started_at, at.submitted_at,
   (julianday(at.submitted_at)-julianday(at.started_at))*1440 AS mins
   FROM attempts at LEFT JOIN exams e ON e.id = at.exam_id
   WHERE at.user_id = (SELECT id FROM users WHERE username = ?) AND at.status != 'in_progress'`, user)
const hand = Math.round(rows.reduce((s, r) => s + Math.min(r.mins || 0, r.allot > 0 ? r.allot : 1e5), 0))
const raw = Math.round(rows.reduce((s, r) => s + (r.mins || 0), 0))
console.log(JSON.stringify({ shown, hand, rawWithoutCap: raw, attempts: rows.length, accuracy: dash?.mastery?.accuracy, quizzes: dash?.mastery?.quizzes, rows: rows.map((r) => [r.allot, Math.round(r.mins)]) }))
