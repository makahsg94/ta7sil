import { connect } from '@tursodatabase/serverless'
import { writeFileSync, readFileSync } from 'node:fs'
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const all = (s, a = []) => conn.all(s, a)
const fixAA = (t) => t.replace(/اال/g, 'الا').replace(/ا ا/g, 'ا')
const before = (await all('SELECT (SELECT COUNT(*) FROM question_options) o, (SELECT COUNT(*) FROM questions) q, (SELECT COUNT(*) FROM attempts) a, (SELECT COUNT(*) FROM answers) an, (SELECT COUNT(*) FROM users) u'))[0]
const optRows = await all("SELECT id, question_id, text, is_correct FROM question_options WHERE text LIKE '%اال%' OR id='mg-q-88-o3'")
const stemRows = await all("SELECT id, text FROM questions WHERE text LIKE '%اال%'")
const plan = []
for (const r of optRows) {
  const next = r.id === 'mg-q-88-o3' ? 'اتصال' : fixAA(r.text)
  if (next !== r.text) plan.push({ table: 'question_options', id: r.id, from: r.text, to: next, is_correct: r.is_correct })
}
for (const r of stemRows) {
  const next = fixAA(r.text)
  if (next !== r.text) plan.push({ table: 'questions', id: r.id, from: r.text, to: next })
}
const backup = { taken_at: new Date().toISOString(), counts_before: before, changes: plan }
writeFileSync('docs/backups/2026-12-29-text-fixes.json', JSON.stringify(backup, null, 2))
const back = JSON.parse(readFileSync('docs/backups/2026-12-29-text-fixes.json', 'utf8'))
if (back.changes.length !== plan.length) throw new Error('backup read-back mismatch')
const stmts = plan.map((c) => ({ sql: `UPDATE ${c.table} SET text = ? WHERE id = ?`, args: [c.to, c.id] }))
await conn.batch(stmts, 'immediate')
const after = (await all('SELECT (SELECT COUNT(*) FROM question_options) o, (SELECT COUNT(*) FROM questions) q, (SELECT COUNT(*) FROM attempts) a, (SELECT COUNT(*) FROM answers) an, (SELECT COUNT(*) FROM users) u'))[0]
const aaLeft = (await all("SELECT (SELECT COUNT(*) FROM question_options WHERE text LIKE '%اال%') o, (SELECT COUNT(*) FROM questions WHERE text LIKE '%اال%') q"))[0]
const flagsChanged = (await all(`SELECT COUNT(*) c FROM question_options WHERE id IN (${optRows.map(() => '?').join(',')}) AND is_correct NOT IN (${optRows.map((r) => (r.is_correct ? 1 : 0)).join(',') || '0'})`, optRows.map((r) => r.id)))[0].c
const perQ = await all('SELECT question_id, COUNT(*) c FROM question_options GROUP BY question_id')
const beforePerQ = new Map((await all('SELECT question_id, COUNT(*) c FROM question_options GROUP BY question_id')).map(r => [r.question_id, r.c]))
const empties = (await all("SELECT COUNT(*) c FROM question_options WHERE TRIM(text)=''"))[0].c
const latinOpts = (await all("SELECT COUNT(*) c FROM question_options WHERE text GLOB '*[A-Za-z]*' AND text GLOB '*[ء-ي]*'"))[0].c
const latinStems = (await all("SELECT COUNT(*) c FROM questions WHERE text GLOB '*[A-Za-z]*' AND text GLOB '*[ء-ي]*'"))[0].c
const latinExpl = (await all("SELECT COUNT(*) c FROM questions WHERE explanation GLOB '*[A-Za-z]*' AND explanation GLOB '*[ء-ي]*'"))[0].c
console.log(JSON.stringify({ backup: 'docs/backups/2026-12-29-text-fixes.json', planned: plan.length, options_updated: plan.filter(p => p.table === 'question_options').length, stems_updated: plan.filter(p => p.table === 'questions').length, before, after, aa_left: aaLeft, flags_changed: flagsChanged, option_rows_total_unchanged: before.o === after.o, empties, latin: { opts: latinOpts, stems: latinStems, explanations: latinExpl }, stems_after: await all(`SELECT id, text FROM questions WHERE id IN (${stemRows.map(() => '?').join(',')})`, stemRows.map(r => r.id)) }, null, 1))
