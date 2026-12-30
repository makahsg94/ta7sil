import { connect } from '@tursodatabase/serverless'
const c=connect({url:process.env.TURSO_URL,authToken:process.env.TURSO_TOKEN})
const u=await c.get("SELECT id,last_login_at FROM users WHERE username='qa_pc_chk1'")
const la=await c.get("SELECT COUNT(*) n FROM login_attempts WHERE email='qa_pc_chk1'")
const se=await c.get("SELECT COUNT(*) n FROM sessions WHERE user_id=?",u.id)
console.log(JSON.stringify({last_login_at:u.last_login_at,login_attempt_rows:la.n,sessions:se.n}))
