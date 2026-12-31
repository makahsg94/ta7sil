import { connect } from '@tursodatabase/serverless'
const c = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const u = '7688c696-ddb4-47c7-b0af-fff8bdcff277'
const rows = await c.all(`SELECT at.id, e.duration_minutes AS allot,
   ROUND((julianday(at.submitted_at)-julianday(at.started_at))*1440,1) AS mins
   FROM attempts at LEFT JOIN exams e ON e.id = at.exam_id
   WHERE at.user_id = ? AND at.status != 'in_progress'`, u)
const raw = rows.reduce((s, r) => s + (r.mins || 0), 0)
const capped = rows.reduce((s, r) => s + (r.allot > 0 ? Math.min(r.mins || 0, r.allot) : (r.mins || 0)), 0)
console.log(JSON.stringify({ attempts: rows.length, raw: Math.round(raw), capped: Math.round(capped), over: rows.filter(r => r.allot > 0 && r.mins > r.allot).length, rows: rows.map(r => [r.allot, r.mins]).slice(0, 15) }))
