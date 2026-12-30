import crypto from 'node:crypto'
import { connect } from '@tursodatabase/serverless'
const name = process.argv[2]
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const u = await conn.get('SELECT id FROM users WHERE username = ? COLLATE NOCASE', name)
if (!u) { console.error('no user'); process.exit(1) }
const token = crypto.randomBytes(32).toString('hex')
const hash = crypto.createHash('sha256').update(token).digest('hex')
const now = new Date(), exp = new Date(now.getTime() + 86400_000)
await conn.run('INSERT INTO sessions (id, user_id, token_hash, created_at, expires_at, user_agent, ip) VALUES (?,?,?,?,?,?,?)',
  's_' + crypto.randomBytes(8).toString('hex'), u.id, hash, now.toISOString(), exp.toISOString(), 'qa-smoke', 'qa')
console.log(JSON.stringify({ token }))
