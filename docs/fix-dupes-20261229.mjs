import { connect } from '@tursodatabase/serverless'
import { writeFileSync } from 'node:fs'
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const rows = async (sql, args = []) => (await conn.run(sql, args)).rows || []
const one = async (sql, args = []) => (await rows(sql, args))[0] || {}

const DUP_WINDOW = `SELECT * FROM (SELECT id, question_id, position, text, is_correct, ROW_NUMBER() OVER (PARTITION BY question_id, LOWER(TRIM(text)) ORDER BY position DESC, id DESC) AS rn FROM question_options)`

const before = {
  options: (await one('SELECT COUNT(*) c FROM question_options')).c,
  dup_questions: (await one(`SELECT COUNT(*) c FROM (SELECT question_id FROM question_options GROUP BY question_id HAVING COUNT(*)>COUNT(DISTINCT LOWER(TRIM(text))))`)).c,
  mcq_bad_flags: (await one(`SELECT COUNT(*) c FROM (SELECT q.id FROM questions q JOIN question_options o ON o.question_id=q.id WHERE q.type='mcq' GROUP BY q.id HAVING SUM(o.is_correct)<>1)`)).c,
  attempts: (await one('SELECT COUNT(*) c FROM attempts')).c,
  answers: (await one('SELECT COUNT(*) c FROM answers')).c,
  users: (await one('SELECT COUNT(*) c FROM users')).c,
  questions: (await one('SELECT COUNT(*) c FROM questions')).c,
  exams: (await one('SELECT COUNT(*) c FROM exams')).c,
}
const optCountsBefore = new Map((await rows('SELECT question_id, COUNT(*) c FROM question_options GROUP BY question_id')).map((r) => [r.question_id, r.c]))

const dupRows = await rows(`${DUP_WINDOW} WHERE rn > 1 ORDER BY question_id`)
const dropQuestions = await rows(`SELECT * FROM questions WHERE id IN ('part2-02','enrev3-11')`)
const dropQuestionOptions = await rows(`SELECT * FROM question_options WHERE question_id IN ('part2-02','enrev3-11')`)
const dropQuestionLinks = await rows(`SELECT * FROM exam_questions WHERE question_id IN ('part2-02','enrev3-11')`)
const mg76Before = await rows(`SELECT * FROM question_options WHERE id = 'mg-q-76-o3'`)
const examBefore = await rows(`SELECT id, duration_minutes FROM exams WHERE id = 'exam-practice-03'`)

const backup = {
  taken_at: new Date().toISOString(),
  purpose: 'rollback copy before duplicate-option cleanup, mg-q-76 text fix, duplicate-question removal, practice-03 timing',
  counts_before: before,
  duplicate_option_rows_removed: dupRows,
  questions_removed: dropQuestions,
  their_options: dropQuestionOptions,
  their_exam_links: dropQuestionLinks,
  mg_q_76_option_before: mg76Before,
  exam_practice_03_before: examBefore,
}
writeFileSync('docs/backups/2026-12-29-dupes-and-fixes.json', JSON.stringify(backup, null, 2))

const delIds = dupRows.map((r) => r.id)
const stmts = [
  { sql: `DELETE FROM question_options WHERE id IN (${delIds.map(() => '?').join(',')})`, args: delIds },
  { sql: `UPDATE question_options SET text = ? WHERE id = ?`, args: ['إلكترونيًا', 'mg-q-76-o3'] },
  { sql: `DELETE FROM questions WHERE id IN ('part2-02','enrev3-11')`, args: [] },
  { sql: `UPDATE exams SET duration_minutes = 45 WHERE id = 'exam-practice-03'`, args: [] },
]
await conn.batch(stmts, 'immediate')

const after = {
  options: (await one('SELECT COUNT(*) c FROM question_options')).c,
  dup_questions: (await one(`SELECT COUNT(*) c FROM (SELECT question_id FROM question_options GROUP BY question_id HAVING COUNT(*)>COUNT(DISTINCT LOWER(TRIM(text))))`)).c,
  mcq_bad_flags: (await one(`SELECT COUNT(*) c FROM (SELECT q.id FROM questions q JOIN question_options o ON o.question_id=q.id WHERE q.type='mcq' GROUP BY q.id HAVING SUM(o.is_correct)<>1)`)).c,
  attempts: (await one('SELECT COUNT(*) c FROM attempts')).c,
  answers: (await one('SELECT COUNT(*) c FROM answers')).c,
  users: (await one('SELECT COUNT(*) c FROM users')).c,
  questions: (await one('SELECT COUNT(*) c FROM questions')).c,
  exams: (await one('SELECT COUNT(*) c FROM exams')).c,
}
const optCountsAfter = new Map((await rows('SELECT question_id, COUNT(*) c FROM question_options GROUP BY question_id')).map((r) => [r.question_id, r.c]))
let removedPerQ = 0
const badCounts = []
for (const r of dupRows) removedPerQ++
for (const [qid, cBefore] of optCountsBefore) {
  const cAfter = optCountsAfter.get(qid) || 0
  const removedHere = dupRows.filter((d) => d.question_id === qid).length
  if (cAfter !== cBefore - removedHere) badCounts.push({ qid, cBefore, cAfter, removedHere })
}
const tooFew = (await rows('SELECT question_id, COUNT(*) c FROM question_options GROUP BY question_id HAVING c < 2')).length
const mg76After = await rows(`SELECT id, text, is_correct FROM question_options WHERE id='mg-q-76-o3'`)
const examAfter = await rows(`SELECT id, duration_minutes FROM exams WHERE id='exam-practice-03'`)
const orphanLinks = (await one(`SELECT COUNT(*) c FROM exam_questions eq WHERE NOT EXISTS (SELECT 1 FROM questions q WHERE q.id = eq.question_id)`)).c
const examsResolving = (await one(`SELECT COUNT(DISTINCT eq.exam_id) c FROM exam_questions eq JOIN questions q ON q.id = eq.question_id`)).c

console.log(JSON.stringify({
  backup_file: 'docs/backups/2026-12-29-dupes-and-fixes.json',
  backup_rows: { duplicate_options: dupRows.length, questions: dropQuestions.length, their_options: dropQuestionOptions.length, their_exam_links: dropQuestionLinks.length },
  before, after,
  options_removed: before.options - after.options,
  questions_removed: before.questions - after.questions,
  duplicate_rows_targeted: delIds.length,
  per_question_count_mismatches: badCounts,
  questions_with_fewer_than_2_options: tooFew,
  mg76_after: mg76After,
  exam_after: examAfter,
  orphan_exam_links: orphanLinks,
  exams_with_resolvable_questions: examsResolving,
}, null, 2))
