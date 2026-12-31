#!/usr/bin/env node
/* حساب طالب اختبار مباشر في Turso (تسجيل الـAPI محدود بـrate limit) + مسح كامل.
   node docs/qa-student.mjs create --name qa_radar_a
   node docs/qa-student.mjs delete --name qa_radar_a */
import crypto from 'node:crypto'
import { connect } from '@tursodatabase/serverless'
const args = process.argv.slice(2)
const cmd = args[0]
const name = (args[args.indexOf('--name') + 1] || '').trim()
if (!/^qa_pc_[a-z0-9]{1,4}$/.test(name)) throw new Error('bad name')
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const now = new Date().toISOString()
if (cmd === 'create') {
  const ri = args.indexOf('--role')
  const role = (ri >= 0 ? args[ri + 1] : 'student').trim()
  const password = 'Qa!' + crypto.randomBytes(6).toString('hex')
  const salt = crypto.randomBytes(16)
  const hash = crypto.pbkdf2Sync(password, salt, 20000, 32, 'sha256').toString('hex')
  const id = 'u_' + crypto.randomBytes(8).toString('hex')
  await conn.run(
    `INSERT INTO users (id, username, name, role, password_hash, password_salt, status, created_at, updated_at, hide_from_leaderboard)
     VALUES (?,?,?,?,?,?,'active',?,?,1)`,
    id, name, 'اختبار خريطة الإتقان', role, hash, salt.toString('base64'), now, now,
  )
  console.log(JSON.stringify({ id, username: name, password }))
} else if (cmd === 'delete') {
  const u = await conn.get('SELECT id FROM users WHERE username = ? COLLATE NOCASE', name)
  if (!u) { console.log(JSON.stringify({ deleted: 0 })); process.exit(0) }
  await conn.batch([
    { sql: 'DELETE FROM answers WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id = ?)', args: [u.id] },
    { sql: 'DELETE FROM attempts WHERE user_id = ?', args: [u.id] },
    { sql: 'DELETE FROM sessions WHERE user_id = ?', args: [u.id] },
    { sql: 'DELETE FROM activity WHERE user_id = ?', args: [u.id] },
    { sql: 'DELETE FROM users WHERE id = ?', args: [u.id] },
  ], 'immediate')
  const left = await conn.get("SELECT COUNT(*) AS n FROM users WHERE username LIKE 'qa_radar_%'")
  const total = await conn.get('SELECT COUNT(*) AS n FROM users')
  console.log(JSON.stringify({ deleted: 1, qa_left: left.n, users_total: total.n }))
}
