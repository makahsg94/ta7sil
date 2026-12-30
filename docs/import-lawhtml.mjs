import fs from 'node:fs'
import { connect } from '@tursodatabase/serverless'
const c = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const LAW = '62285d22-8b5c-44af-a080-2852075310a2'
const p = JSON.parse(fs.readFileSync('/tmp/insert-payload.json', 'utf8'))
const now = new Date().toISOString()
const OWNER = (await c.all("SELECT id FROM users WHERE role='super_admin' ORDER BY created_at LIMIT 1"))[0].id
const OWNER_ID = OWNER
const SOURCE = 'ملف «مبادئ القانون: ذاكر وامتحن»'
const stmts = []
let n = 0
const mk = (type, text, explain) => {
  const id = 'lawh-' + String(++n).padStart(2, '0')
  stmts.push({
    sql: 'INSERT INTO questions (id, subject_id, chapter_id, topic, type, text, difficulty, explanation, source, objective, status, created_at, created_by, image_url, explanation_audio) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
    args: [id, LAW, null, null, type, text, 'medium', explain || null, SOURCE, null, 'published', now, OWNER_ID, null, null],
  })
  return id
}
for (const t of p.tf) {
  const id = mk('true_false', t.text, t.explain)
  const ok = t.answer === 'صح'
  stmts.push({ sql: 'INSERT INTO question_options (id,question_id,position,text,is_correct) VALUES (?,?,?,?,?)', args: [id + '-o0', id, 0, 'صح', ok ? 1 : 0] })
  stmts.push({ sql: 'INSERT INTO question_options (id,question_id,position,text,is_correct) VALUES (?,?,?,?,?)', args: [id + '-o1', id, 1, 'خطأ', ok ? 0 : 1] })
}
for (const m of p.mcq) {
  const id = mk('mcq', m.text, null)
  m.options.forEach((opt, i) => {
    stmts.push({ sql: 'INSERT INTO question_options (id,question_id,position,text,is_correct) VALUES (?,?,?,?,?)', args: [id + '-o' + i, id, i, opt, opt === m.answer ? 1 : 0] })
  })
}
for (const e of p.essay) mk('short_answer', e.text, e.answer)
await c.batch(stmts, 'immediate')
const after = await c.all('SELECT count(*) n FROM questions WHERE subject_id=?', LAW)
const afterOpt = await c.all('SELECT count(*) n FROM question_options WHERE question_id IN (SELECT id FROM questions WHERE subject_id=?)', LAW)
const tot = await c.all('SELECT count(*) n FROM questions')
const totOpt = await c.all('SELECT count(*) n FROM question_options')
const inserted = await c.all("SELECT type, count(*) n FROM questions WHERE id LIKE 'lawh-%' GROUP BY type")
console.log(JSON.stringify({ law_questions_after: after[0].n, law_options_after: afterOpt[0].n, questions_total: tot[0].n, options_total: totOpt[0].n, inserted }))
