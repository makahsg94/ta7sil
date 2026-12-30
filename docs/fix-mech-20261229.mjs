import { connect } from '@tursodatabase/serverless'
import { writeFileSync, readFileSync } from 'node:fs'
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const all = (s, a = []) => conn.all(s, a)

const rules = [
  [/ +([،:.!؟])/g, '$1 '],      // مسافة قبل علامة ترقيم → بعدها
  [/ألن/g, 'لأن'],               // ألنه → لأنه
  [/([^\s])اا(?=\s|$)/g, '$1ًا'], // موظفاا → موظفًا
]
const fix = (t) => {
  if (!t) return t
  let out = t
  for (const [re, rep] of rules) out = out.replace(re, rep)
  return out
}

const tables = [
  { t: 'questions', cols: ['text', 'explanation'] },
  { t: 'question_options', cols: ['text'] },
  { t: 'chapters', cols: ['title', 'summary', 'source_note'] },
  { t: 'exams', cols: ['title', 'description'] },
  { t: 'subjects', cols: ['name', 'description'] },
  { t: 'resources', cols: ['title', 'description'] },
]
const changes = []
for (const { t, cols } of tables) {
  const rows = await all(`SELECT id, ${cols.join(', ')} FROM ${t}`)
  for (const row of rows) {
    for (const c of cols) {
      const cur = row[c]
      if (typeof cur !== 'string' || !cur) continue
      const next = fix(cur)
      if (next !== cur) changes.push({ table: t, id: row.id, col: c, from: cur, to: next })
    }
  }
}
const backupPath = 'docs/backups/2026-12-29-mechanical-text.json'
writeFileSync(backupPath, JSON.stringify({ taken_at: new Date().toISOString(), rule_set: rules.map(r => String(r[0])), changes }, null, 2))
const back = JSON.parse(readFileSync(backupPath, 'utf8'))
if (back.changes.length !== changes.length) throw new Error('backup read-back mismatch')
if (!changes.length) { console.log(JSON.stringify({ changes: 0 })); process.exit(0) }

// تحقق: كل صف موجود بنصه القديم قبل الكتابة
for (const c of changes) {
  const cur = (await all(`SELECT ${c.col} AS v FROM ${c.table} WHERE id = ?`, [c.id]))[0]
  if (!cur || cur.v !== c.from) throw new Error(`precheck failed ${c.table}/${c.id}/${c.col}`)
}
await conn.batch(changes.map(c => ({ sql: `UPDATE ${c.table} SET ${c.col} = ? WHERE id = ?`, args: [c.to, c.id] })), 'immediate')

const byTable = {}
for (const c of changes) byTable[c.table] = (byTable[c.table] || 0) + 1
const counts = (await all('SELECT (SELECT COUNT(*) FROM questions) q, (SELECT COUNT(*) FROM question_options) o, (SELECT COUNT(*) FROM attempts) a, (SELECT COUNT(*) FROM answers) an, (SELECT COUNT(*) FROM users) u, (SELECT COUNT(*) FROM chapters) ch, (SELECT COUNT(*) FROM exams) e'))[0]
const left = (await all("SELECT (SELECT COUNT(*) FROM questions WHERE text LIKE '% ،%' OR text LIKE '% .%' OR text LIKE '% :%' OR text LIKE '%ألن%') qq, (SELECT COUNT(*) FROM question_options WHERE text LIKE '% ،%' OR text LIKE '% .%' OR text LIKE '% :%' OR text LIKE '%ألن%') oo"))[0]
console.log(JSON.stringify({ backup: backupPath, total_changes: changes.length, by_table: byTable, counts, leftover_glued: left, samples: changes.slice(0, 6).map(c => ({ id: c.id, col: c.col, from: c.from.slice(0, 70), to: c.to.slice(0, 70) })) }, null, 1))
