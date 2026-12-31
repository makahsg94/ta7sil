import { connect } from '@tursodatabase/serverless'
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const q = async (label, sql, args = []) => {
  const t = []; for (let i = 0; i < 7; i++) { const s = Date.now(); try { await conn.all(sql, args) } catch (e) { return { label, error: String(e.message).slice(0, 80) } } t.push(Date.now() - s) }
  t.sort((a, b) => a - b); return { label, median: t[3], min: t[0], max: t[6] }
}
const out = []
out.push(await q('select 1', 'SELECT 1 AS n'))
out.push(await q('chapter row', "SELECT c.id, c.subject_id, c.title, c.summary, c.content, c.source_note, c.position, c.quiz_json, c.glossary_json FROM chapters c JOIN subjects sub ON sub.id = c.subject_id WHERE c.id = ? AND c.status='published' AND sub.status='published'", ['366c4092-562d-4cf4-8722-cfa308208b82']))
out.push(await q('chapters of subject', "SELECT id, title, position FROM chapters WHERE subject_id = ? AND status='published' ORDER BY position, title", ['62285d22-8b5c-44af-a080-2852075310a2']))
out.push(await q('subjects list', "SELECT id, name, code, status, position FROM subjects WHERE status='published' ORDER BY position, name"))
out.push(await q('resources of chapter', "SELECT r.id, r.title, r.kind FROM resources r LEFT JOIN progress p ON p.resource_id = r.id AND p.user_id = ? WHERE r.chapter_id = ? AND r.status='published'", ['7688c696-ddb4-47c7-b0af-fff8bdcff277', '366c4092-562d-4cf4-8722-cfa308208b82']))
out.push(await q('notifications count', "SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL", ['7688c696-ddb4-47c7-b0af-fff8bdcff277']))
out.push(await q('notifications page', "SELECT id, kind, body, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20", ['7688c696-ddb4-47c7-b0af-fff8bdcff277']))
out.push(await q('exam row', "SELECT id, title, mode, duration_minutes FROM exams WHERE id = ?", ['exam-practice-01']))
out.push(await q('user row', "SELECT id, username, name, role, status FROM users WHERE id = ?", ['7688c696-ddb4-47c7-b0af-fff8bdcff277']))
console.log(JSON.stringify(out))
