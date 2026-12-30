import { execSync } from 'node:child_process'
const BASE='https://ta7sil-v2.pages.dev'
const N=Number(process.argv[2]||12)
const pct=(a,p)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return Math.round(s[Math.min(s.length-1,Math.floor(s.length*p))])}
const users=[]
for(let i=1;i<=N;i++){const name='qa_pc_l'+String(i).padStart(2,'0');const out=execSync(`node docs/qa-student.mjs create --name ${name}`).toString().trim();const j=JSON.parse(out);users.push({name,pass:j.password})}
const login=async(u)=>{const r=await fetch(BASE+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:BASE},body:JSON.stringify({username:u.name,password:u.pass})});return (r.headers.getSetCookie()||[]).map(c=>c.split(';')[0]).join('; ')}
const cks=await Promise.all(users.map(login))
const starts=await Promise.all(cks.map((ck,i)=>fetch(BASE+'/api/exams/exam-practice-01/attempts',{method:'POST',headers:{'content-type':'application/json',origin:BASE,cookie:ck},body:JSON.stringify({types:['mcq'],counts:{mcq:3}})}).then(r=>r.json()).catch(()=>({}))))
const ids=starts.map(s=>s.attemptId).filter(Boolean)
const t0=performance.now()
const sub=await Promise.all(ids.map((id,i)=>fetch(BASE+`/api/attempts/${id}/submit`,{method:'POST',headers:{'content-type':'application/json',origin:BASE,cookie:cks[i]},body:'{}'}).then(async r=>({s:r.status,ms:performance.now()-t0,t:r.status>=500?(await r.text()).slice(0,80):''})).catch(()=>({s:0,ms:performance.now()-t0}))))
const ms=performance.now()-t0
const ok=sub.filter(r=>r.s<400).map(r=>r.ms)
console.log(JSON.stringify({phase:'submit',concurrent:ids.length,codes:sub.reduce((a,r)=>(a[r.s]=(a[r.s]||0)+1,a),{}),p50:pct(ok,.5),p95:pct(ok,.95),p99:pct(ok,.99),wallMs:Math.round(ms),rps:+(ids.length/(ms/1000)).toFixed(1),samples:sub.filter(r=>r.s>=500).slice(0,2).map(r=>r.t)}))
console.log('accounts',users.map(u=>u.name).join(','))
