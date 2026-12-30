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
  const tidy = (s) => s.replace(/\s+/g, ' ').replace(/\s+([،.:؛!؟])/g, '$1').trim()
  let en = tidy(parts.latin.join(' '))
  const ar = tidy(parts.arabic.join(' ')).replace(/^[\s،.:؛!؟]+/, '').trim()
  en = en.replace(/\s*؟\s*/g, '? ').replace(/[?]+/g, '?').replace(/\s+\?/g, '?').replace(/\s+/g, ' ').trim()
  /* كلمة إنجليزية مكررة في آخر السطر (بقايا لصق الاستيراد) بتتشال مرة واحدة */
  const w = en.split(' ')
  if (w.length > 1) {
    const norm = (x) => x.replace(/[^A-Za-z0-9]/g, '').toLowerCase()
    const last = norm(w[w.length - 1])
    if (last && w.slice(0, -1).map(norm).includes(last)) w.pop()
    en = w.join(' ')
  }
  if (en.length < 3 || ar.length < 3 || !/[A-Za-z]/.test(en) || !AR.test(ar)) return null
  return { en, ar }
}
const backup = JSON.parse(readFileSync('docs/backups/2026-12-29-bilingual-stems.json', 'utf8'))
const original = new Map(backup.changes.map(c => [c.id, c.from]))
const rows = await all("SELECT id, text FROM questions WHERE id IN (SELECT id FROM questions WHERE text LIKE '%' || char(10) || '%')")
const changes = [], unclear = []
for (const r of rows) {
  const src = original.get(r.id) ?? r.text
  const s = split(src)
  if (!s) { unclear.push({ id: r.id, text: src }); continue }
  changes.push({ id: r.id, from: r.text, original: src, to: `${s.en}\n${s.ar}` })
}
const p = 'docs/backups/2026-12-29-bilingual-stems.json'
writeFileSync(p, JSON.stringify({ ...backup, third_pass: { taken_at: new Date().toISOString(), rewritten: changes.length, unclear: unclear.length, changes, unclear_rows: unclear } }, null, 2))
if (JSON.parse(readFileSync(p, 'utf8')).third_pass.changes.length !== changes.length) throw new Error('readback')
for (const c of changes) {
  const cur = (await all('SELECT text AS v FROM questions WHERE id = ?', [c.id]))[0]
  if (!cur || cur.v !== c.from) throw new Error('precheck ' + c.id)
}
await conn.batch(changes.map(c => ({ sql: 'UPDATE questions SET text = ? WHERE id = ?', args: [c.to, c.id] })), 'immediate')
const counts = (await all('SELECT (SELECT COUNT(*) FROM questions) q, (SELECT COUNT(*) FROM attempts) a, (SELECT COUNT(*) FROM answers) an'))[0]
console.log(JSON.stringify({ rewritten: changes.length, unclear: unclear.length, unclear_ids: unclear.map(u => u.id), counts, samples: changes.slice(0, 5).map(c => ({ id: c.id, to: c.to })) }, null, 1))
