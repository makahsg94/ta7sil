import { connect } from '@tursodatabase/serverless'
import { writeFileSync, readFileSync } from 'node:fs'
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const all = (s, a = []) => conn.all(s, a)
const AR = /[\u0600-\u06FF]/, LAT = /[A-Za-z]/
function split(text) {
  const parts = { latin: [], arabic: [] }
  let buf = '', kind = null
  const flush = () => { if (buf.trim() && kind) parts[kind].push(buf.trim()); buf = '' }
  for (const ch of text) {
    const k = AR.test(ch) ? 'arabic' : LAT.test(ch) || /[0-9]/.test(ch) ? 'latin' : null
    if (k && kind && k !== kind) flush()
    if (k) kind = k
    buf += ch
  }
  flush()
  const clean = (s) => s.replace(/\s+/g, ' ').replace(/^[\s،.:؛!؟]+/, '').replace(/\s+$/, '').trim()
  const en = clean(parts.latin.join(' ')), ar = clean(parts.arabic.join(' '))
  if (en.length < 3 || ar.length < 3) return null
  if (!/^[A-Za-z0-9]/.test(en)) return null
  return { en, ar }
}
const rows = await all("SELECT id, text FROM questions WHERE text GLOB '*[A-Za-z]*' AND text GLOB '*[ء-ي]*' AND text NOT LIKE '%' || char(10) || '%'")
const changes = [], unclear = []
for (const r of rows) {
  const s = split(r.text)
  if (!s) { unclear.push(r); continue }
  changes.push({ id: r.id, from: r.text, to: `${s.en}\n${s.ar}`, en: s.en, ar: s.ar })
}
const p = 'docs/backups/2026-12-29-bilingual-stems.json'
writeFileSync(p, JSON.stringify({ taken_at: new Date().toISOString(), total_mixed: rows.length, clean: changes.length, unclear: unclear.length, changes, unclear_rows: unclear }, null, 2))
if (JSON.parse(readFileSync(p, 'utf8')).changes.length !== changes.length) throw new Error('readback')
for (const c of changes) {
  const cur = (await all('SELECT text AS v FROM questions WHERE id = ?', [c.id]))[0]
  if (!cur || cur.v !== c.from) throw new Error('precheck ' + c.id)
}
await conn.batch(changes.map(c => ({ sql: 'UPDATE questions SET text = ? WHERE id = ?', args: [c.to, c.id] })), 'immediate')
const counts = (await all('SELECT (SELECT COUNT(*) FROM questions) q, (SELECT COUNT(*) FROM question_options) o, (SELECT COUNT(*) FROM attempts) a, (SELECT COUNT(*) FROM answers) an, (SELECT COUNT(*) FROM users) u'))[0]
console.log(JSON.stringify({ mixed_total: rows.length, rewritten: changes.length, unclear: unclear.length, counts, unclear_ids: unclear.map(u => u.id), samples: changes.slice(0, 3) }, null, 1))
