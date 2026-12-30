import { connect } from '@tursodatabase/serverless'
import { writeFileSync, readFileSync } from 'node:fs'
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const all = (s, a = []) => conn.all(s, a)
const rows = await all("SELECT id, text FROM questions WHERE text LIKE '%' || char(10) || '%'")
const QW = /^(What|Which|How|Why|When|Where|Who|Whose|Does|Do|Is|Are|Can|Should|Will)\b/
const changes = []
for (const r of rows) {
  const [en, ...rest] = r.text.split('\n')
  if (!QW.test(en.trim()) || /[?:.]\s*$/.test(en.trim())) continue
  const next = `${en.trim()}?\n${rest.join('\n')}`
  if (next !== r.text) changes.push({ id: r.id, from: r.text, to: next })
}
const p = 'docs/backups/2026-12-29-bilingual-stems.json'
const prev = JSON.parse(readFileSync(p, 'utf8'))
writeFileSync(p, JSON.stringify({ ...prev, question_marks: { taken_at: new Date().toISOString(), changes } }, null, 2))
if (JSON.parse(readFileSync(p, 'utf8')).question_marks.changes.length !== changes.length) throw new Error('readback')
await conn.batch(changes.map(c => ({ sql: 'UPDATE questions SET text = ? WHERE id = ?', args: [c.to, c.id] })), 'immediate')
const sample = await all("SELECT id, text FROM questions WHERE id IN ('cs-q-01-03','cs-q-01-06')")
console.log(JSON.stringify({ fixed: changes.length, sample }, null, 1))
