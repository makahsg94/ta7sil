import crypto from 'node:crypto'
import { connect } from '@tursodatabase/serverless'
const BASE='https://ta7sil-v2.pages.dev'
const c=connect({url:process.env.TURSO_URL,authToken:process.env.TURSO_TOKEN})
const rows=await c.all(`SELECT a.id AS attempt_id, a.user_id, aq.question_id FROM attempts a
  JOIN attempt_questions aq ON aq.attempt_id=a.id
  JOIN users u ON u.id=a.user_id WHERE u.username LIKE 'qa_pc_l%' AND a.status='in_progress'`)
const byUser=new Map()
for(const r of rows){ if(!byUser.has(r.user_id)) byUser.set(r.user_id,{attempt:r.attempt_id,qs:[]}); byUser.get(r.user_id).qs.push(r.question_id) }
const pct=(a,p)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return Math.round(s[Math.min(s.length-1,Math.floor(s.length*p))])}
const jobs=[]
for(const [uid,v] of byUser){
  const token=crypto.randomBytes(32).toString('hex')
  const hash=crypto.createHash('sha256').update(token).digest('hex')
  const now=new Date(), exp=new Date(now.getTime()+86400000)
  await c.run('INSERT INTO sessions (id,user_id,token_hash,created_at,expires_at,user_agent,ip) VALUES (?,?,?,?,?,?,?)','s_'+crypto.randomBytes(8).toString('hex'),uid,hash,now.toISOString(),exp.toISOString(),'qa-load','qa')
  for(const q of v.qs) jobs.push({attempt:v.attempt,q,cookie:'abqir_sess='+token})
}
const t0=performance.now()
const res=await Promise.all(jobs.map(j=>fetch(`${BASE}/api/attempts/${j.attempt}/answers/${j.q}`,{method:'PUT',headers:{'content-type':'application/json',origin:BASE,cookie:j.cookie},body:JSON.stringify({answer:'أ'})}).then(async r=>({s:r.status,ms:performance.now()-t0,t:r.status>=400?(await r.text()).slice(0,80):''})).catch(()=>({s:0,ms:performance.now()-t0}))))
const ms=performance.now()-t0
const ok=res.filter(r=>r.s<400).map(r=>r.ms)
console.log(JSON.stringify({phase:'answer_save',concurrent:jobs.length,codes:res.reduce((a,r)=>(a[r.s]=(a[r.s]||0)+1,a),{}),p50:pct(ok,.5),p95:pct(ok,.95),p99:pct(ok,.99),wallMs:Math.round(ms),rps:+(jobs.length/(ms/1000)).toFixed(1),samples:res.filter(r=>r.s>=500).slice(0,2).map(r=>r.t)}))
