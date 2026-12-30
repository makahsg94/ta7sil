import { connect } from '@tursodatabase/serverless'
import { writeFileSync, readFileSync } from 'node:fs'
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const all = (s, a = []) => conn.all(s, a)
const AR = /[\u0600-\u06FF]/
const dict = [[/func on/gi, 'function'], [/opera on/gi, 'operation'], [/Informa on/gi, 'Information'], [/So ware/gi, 'software'], [/Hard are/gi, 'hardware'], [/Applica on/gi, 'Application'], [/Communica on/gi, 'Communication']]
function build(text) {
  let en = text.replace(/[\u0600-\u06FF][\u0600-\u06FF\s،.:؛!؟«»()\-0-9]*/g, ' ')
  let ar = text.replace(/[A-Za-z][A-Za-z0-9\s.,'’%\-:?]*/g, ' ')
  for (const [re, to] of dict) en = en.replace(re, to)
  en = en.replace(/[؟]+/g, '').replace(/\s+/g, ' ').replace(/\s+([?.!:,])/g, '$1').replace(/\?{2,}/g, '?').trim()
  const w = en.split(' ')
  if (w.length > 1) {
    const norm = (x) => x.replace(/[^A-Za-z0-9]/g, '').toLowerCase()
    const last = norm(w[w.length - 1])
    if (last && w.slice(0, -1).map(norm).includes(last)) w.pop()
    en = w.join(' ')
  }
  ar = ar.replace(/^[\s،.:؛!؟()\-]+/, '').replace(/\s+/g, ' ').trim()
  if (en.length < 3 || ar.length < 3 || !/[A-Za-z]/.test(en) || !AR.test(ar)) return null
  return { en, ar }
}
const backup = JSON.parse(readFileSync('docs/backups/2026-12-29-bilingual-stems.json', 'utf8'))
const original = new Map(backup.changes.map(c => [c.id, c.from]))
const rows = await all("SELECT id, text FROM questions WHERE text LIKE '%' || char(10) || '%'")
const changes = [], unclear = []
for (const r of rows) {
  const src = original.get(r.id) ?? r.text
  const s = build(src)
  if (!s) { unclear.push({ id: r.id, text: src }); continue }
  changes.push({ id: r.id, from: r.text, original: src, to: `${s.en}\n${s.ar}` })
}
const p = 'docs/backups/2026-12-29-bilingual-stems.json'
writeFileSync(p, JSON.stringify({ ...backup, final_pass: { taken_at: new Date().toISOString(), rewritten: changes.length, unclear: unclear.length, changes, unclear_rows: unclear } }, null, 2))
if (JSON.parse(readFileSync(p, 'utf8')).final_pass.changes.length !== changes.length) throw new Error('readback')
for (const c of changes) {
  const cur = (await all('SELECT text AS v FROM questions WHERE id = ?', [c.id]))[0]
  if (!cur || cur.v !== c.from) throw new Error('precheck ' + c.id)
}
await conn.batch(changes.map(c => ({ sql: 'UPDATE questions SET text = ? WHERE id = ?', args: [c.to, c.id] })), 'immediate')
const counts = (await all('SELECT (SELECT COUNT(*) FROM questions) q, (SELECT COUNT(*) FROM question_options) o, (SELECT COUNT(*) FROM attempts) a, (SELECT COUNT(*) FROM answers) an, (SELECT COUNT(*) FROM users) u'))[0]
const sample = await all("SELECT id, text FROM questions WHERE id IN ('cs-q-01-01','cs-q-01-03','cs-q-01-06','enrev1-03','cs-q-02-05')")
console.log(JSON.stringify({ rewritten: changes.length, unclear: unclear.length, unclear_ids: unclear.map(u => u.id), counts, sample }, null, 1))
