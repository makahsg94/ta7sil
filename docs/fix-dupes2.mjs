import { connect } from '@tursodatabase/serverless'
import { writeFileSync } from 'node:fs'
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const all = (sql, args = []) => conn.all(sql, args)
const W = `SELECT * FROM (SELECT id, question_id, position, text, is_correct, ROW_NUMBER() OVER (PARTITION BY question_id, LOWER(TRIM(text)) ORDER BY position DESC, id DESC) AS rn FROM question_options)`
const dupRows = await all(`${W} WHERE rn > 1 ORDER BY question_id, position`)
const before = (await all('SELECT (SELECT COUNT(*) FROM question_options) o, (SELECT COUNT(*) FROM attempts) a, (SELECT COUNT(*) FROM answers) an, (SELECT COUNT(*) FROM users) u, (SELECT COUNT(*) FROM questions) q, (SELECT COUNT(*) FROM exams) e'))[0]
const countsBefore = new Map((await all('SELECT question_id, COUNT(*) c FROM question_options GROUP BY question_id')).map(r => [r.question_id, r.c]))
writeFileSync('docs/backups/2026-12-29-duplicate-options.json', JSON.stringify({ taken_at: new Date().toISOString(), counts_before: before, rows: dupRows }, null, 2))
const ids = dupRows.map(r => r.id)
await conn.batch([{ sql: `DELETE FROM question_options WHERE id IN (${ids.map(() => '?').join(',')})`, args: ids }], 'immediate')
const after = (await all('SELECT (SELECT COUNT(*) FROM question_options) o, (SELECT COUNT(*) FROM attempts) a, (SELECT COUNT(*) FROM answers) an, (SELECT COUNT(*) FROM users) u, (SELECT COUNT(*) FROM questions) q, (SELECT COUNT(*) FROM exams) e'))[0]
const countsAfter = new Map((await all('SELECT question_id, COUNT(*) c FROM question_options GROUP BY question_id')).map(r => [r.question_id, r.c]))
const mism = []
for (const [qid, cBefore] of countsBefore) {
  const removedHere = dupRows.filter(d => d.question_id === qid).length
  const cAfter = countsAfter.get(qid) || 0
  if (cAfter !== cBefore - removedHere) mism.push({ qid, cBefore, cAfter, removedHere })
}
const dupsLeft = (await all('SELECT COUNT(*) c FROM (SELECT question_id FROM question_options GROUP BY question_id HAVING COUNT(*)>COUNT(DISTINCT LOWER(TRIM(text))))'))[0].c
const badFlags = (await all("SELECT COUNT(*) c FROM (SELECT q.id FROM questions q JOIN question_options o ON o.question_id=q.id WHERE q.type='mcq' GROUP BY q.id HAVING SUM(o.is_correct)<>1)"))[0].c
const tooFew = (await all('SELECT COUNT(*) c FROM (SELECT question_id FROM question_options GROUP BY question_id HAVING COUNT(*)<2)'))[0].c
const orphans = (await all('SELECT COUNT(*) c FROM exam_questions eq WHERE NOT EXISTS (SELECT 1 FROM questions q WHERE q.id=eq.question_id)'))[0].c
const examsOk = (await all('SELECT COUNT(DISTINCT eq.exam_id) c FROM exam_questions eq JOIN questions q ON q.id=eq.question_id'))[0].c
console.log(JSON.stringify({ backed_up_rows: dupRows.length, ids_targeted: ids.length, before, after, options_removed: before.o - after.o, dup_questions_left: dupsLeft, mcq_without_exactly_one_correct: badFlags, questions_under_2_options: tooFew, per_question_mismatches: mism, orphan_exam_links: orphans, exams_resolving_all_ids: examsOk }, null, 2))
