import { connect } from '@tursodatabase/serverless'
import { writeFileSync, readFileSync } from 'node:fs'
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const all = (s, a = []) => conn.all(s, a)
const rows = await all("SELECT id, text FROM questions WHERE text LIKE '%?؟%' OR text LIKE '%:: %'")
const changes = rows.map(r => ({ table: 'questions', id: r.id, col: 'text', from: r.text, to: r.text.replace(/\?؟/g, '؟').replace(/:: /g, ': ') }))
const p = 'docs/backups/2026-12-29-mechanical-text.json'
const prev = JSON.parse(readFileSync(p, 'utf8'))
writeFileSync(p, JSON.stringify({ ...prev, punctuation_second_pass: { taken_at: new Date().toISOString(), changes } }, null, 2))
if (JSON.parse(readFileSync(p, 'utf8')).punctuation_second_pass.changes.length !== changes.length) throw new Error('readback')
await conn.batch(changes.map(c => ({ sql: 'UPDATE questions SET text = ? WHERE id = ?', args: [c.to, c.id] })), 'immediate')
const left = (await all("SELECT COUNT(*) c FROM questions WHERE text LIKE '%?؟%' OR text LIKE '%:: %'"))[0].c
console.log(JSON.stringify({ fixed: changes.length, left }))
