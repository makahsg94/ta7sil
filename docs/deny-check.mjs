const base = process.argv[2]
const H = { 'content-type': 'application/json', origin: base }
const { connect } = await import('@tursodatabase/serverless')
const c = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: H, body: JSON.stringify({ username: 'qa_pc_rc', password: 'Qa!52e9469337f7' }) })
const cookie = (r.headers.get('set-cookie') || '').split(';')[0]
const before = await fetch(base + '/api/auth/me', { headers: { cookie } })
await c.run('UPDATE users SET sessions_valid_from = ? WHERE username = ?', new Date().toISOString(), 'qa_pc_rc')
const after = await fetch(base + '/api/auth/me', { headers: { cookie } })
const fresh = await fetch(base + '/api/auth/login', { method: 'POST', headers: H, body: JSON.stringify({ username: 'qa_pc_rc', password: 'Qa!52e9469337f7' }) })
const nc = (fresh.headers.get('set-cookie') || '').split(';')[0]
const after2 = await fetch(base + '/api/auth/me', { headers: { cookie: nc } })
console.log(JSON.stringify({ before: before.status, afterRevoke: after.status, newLogin: fresh.status, newSession: after2.status }))
