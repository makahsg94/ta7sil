import { connect } from '@tursodatabase/serverless'
const base = 'https://ta7sil.pages.dev'
const user = process.argv[2], pass = process.argv[3]
const login = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: JSON.stringify({ username: user, password: pass }) })
const cookie = (login.headers.get('set-cookie') || '').split(';')[0]
const H = { cookie, origin: base }
const time = async (url, n = 5) => {
  const out = []
  for (let i = 0; i < n; i++) {
    const t = Date.now()
    const r = await fetch(base + url, { headers: H })
    const body = await r.text()
    out.push({ ms: Date.now() - t, bytes: body.length, status: r.status })
  }
  out.sort((a, b) => a.ms - b.ms)
  return { url, median: out[Math.floor(n / 2)].ms, min: out[0].ms, bytes: out[0].bytes, status: out[0].status }
}
const urls = ['/api/setup/status', '/api/auth/me', '/api/notifications/count', '/api/subjects', '/api/subjects/62285d22-8b5c-44af-a080-2852075310a2', '/api/chapters/366c4092-562d-4cf4-8722-cfa308208b82', '/api/exams', '/api/exams/exam-practice-01', '/api/exams/exam-practice-01/questions', '/api/attempts', '/api/leaderboard', '/api/leaderboard?limit=5', '/api/notifications?limit=20']
const rows = []
for (const u of urls) rows.push(await time(u))
console.log(JSON.stringify(rows))

const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const q = async (label, sql, args = []) => {
  const times = []
  for (let i = 0; i < 5; i++) { const t = Date.now(); await conn.all(sql, args); times.push(Date.now() - t) }
  times.sort((a, b) => a - b)
  return { label, median: times[2], min: times[0] }
}
const db = []
db.push(await q('select 1', 'SELECT 1 AS n'))
db.push(await q('chapter row', 'SELECT c.id, c.subject_id, c.title, c.summary, c.content, c.source_note, c.position, c.quiz_json, c.glossary_json FROM chapters c JOIN subjects sub ON sub.id = c.subject_id WHERE c.id = ? AND c.status=\'published\' AND sub.status=\'published\'', ['366c4092-562d-4cf4-8722-cfa308208b82']))
db.push(await q('chapters of subject', 'SELECT id, title, position FROM chapters WHERE subject_id = ? AND status=\'published\' ORDER BY position, title', ['62285d22-8b5c-44af-a080-2852075310a2']))
db.push(await q('subjects list', 'SELECT id, name, code, status, position FROM subjects WHERE status=\'published\' ORDER BY position, name'))
db.push(await q('leaderboard', 'SELECT u.id, u.username, u.name, u.points, u.avatar_url FROM users u WHERE u.status=\'active\' AND u.hide_from_leaderboard=0 ORDER BY u.points DESC LIMIT 50'))
db.push(await q('notifications count', 'SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL', ['7688c696-ddb4-47c7-b0af-fff8bdcff277']))
console.log(JSON.stringify(db))
