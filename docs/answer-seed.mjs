import { connect } from '@tursodatabase/serverless'
const base = 'https://ta7sil-v2.pages.dev'
const H = { 'content-type': 'application/json', origin: base }
const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: H, body: JSON.stringify({ username: 'qa_pc_rc', password: 'Qa!52e9469337f7' }) })
const cookie = (login.headers.get('set-cookie') || '').split(';')[0]
const j = async (r) => JSON.parse(await r.text())
const mk = await fetch(base + '/api/exams/exam-practice-02/attempts', { method: 'POST', headers: { ...H, cookie }, body: JSON.stringify({ types: { mcq: 4 }, counts: { mcq: 4 } }) }).then(j)
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const q = async () => (await conn.all('SELECT question_id, answer_json FROM answers WHERE attempt_id = ?', mk.attemptId))
console.log('immediately', JSON.stringify(await q()))
const d = await fetch(base + `/api/attempts/${mk.attemptId}`, { headers: { cookie } }).then(j)
console.log('after GET attempt', JSON.stringify(await q()), 'answersInPayload', JSON.stringify(d.answers || {}).slice(0, 120))
