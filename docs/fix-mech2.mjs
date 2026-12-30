import { connect } from '@tursodatabase/serverless'
import { writeFileSync, readFileSync } from 'node:fs'
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const all = (s, a = []) => conn.all(s, a)
const rules = [
  [/Informa on/g, 'Information'],
  [/So ware/g, 'Software'],
  [/Opera ng/g, 'Operating'],
  [/Hard are/g, 'Hardware'],
  [/(\d)([ء-ي])/g, '$1 $2'],
  [/عا اما/g, 'عامًا'],
]
const fix = (t) => { if (!t) return t; let o = t; for (const [re, r] of rules) o = o.replace(re, r); return o }
const changes = []
for (const { t, cols } of [{ t: 'questions', cols: ['text', 'explanation'] }, { t: 'question_options', cols: ['text'] }, { t: 'chapters', cols: ['title', 'summary'] }, { t: 'exams', cols: ['title', 'description'] }, { t: 'subjects', cols: ['description'] }, { t: 'resources', cols: ['title', 'description'] }]) {
  for (const row of await all(`SELECT id, ${cols.join(', ')} FROM ${t}`)) {
    for (const c of cols) {
      const cur = row[c]
      if (typeof cur !== 'string' || !cur) continue
      const next = fix(cur)
      if (next !== cur) changes.push({ table: t, id: row.id, col: c, from: cur, to: next })
    }
  }
}
const p = 'docs/backups/2026-12-29-mechanical-text.json'
const prev = JSON.parse(readFileSync(p, 'utf8'))
writeFileSync(p, JSON.stringify({ ...prev, letter_loss_and_spacing: { taken_at: new Date().toISOString(), changes } }, null, 2))
if (JSON.parse(readFileSync(p, 'utf8')).letter_loss_and_spacing.changes.length !== changes.length) throw new Error('readback')
for (const c of changes) {
  const cur = (await all(`SELECT ${c.col} AS v FROM ${c.table} WHERE id = ?`, [c.id]))[0]
  if (!cur || cur.v !== c.from) throw new Error('precheck ' + c.id)
}
await conn.batch(changes.map(c => ({ sql: `UPDATE ${c.table} SET ${c.col} = ? WHERE id = ?`, args: [c.to, c.id] })), 'immediate')
const counts = (await all('SELECT (SELECT COUNT(*) FROM questions) q, (SELECT COUNT(*) FROM question_options) o, (SELECT COUNT(*) FROM attempts) a, (SELECT COUNT(*) FROM answers) an, (SELECT COUNT(*) FROM users) u'))[0]
console.log(JSON.stringify({ fixed: changes.length, counts, samples: changes.map(c => ({ id: c.id, col: c.col, from: c.from.slice(0, 80), to: c.to.slice(0, 80) })).slice(0, 12) }, null, 1))
