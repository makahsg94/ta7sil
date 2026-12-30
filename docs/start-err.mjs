const BASE='https://ta7sil-v2.pages.dev'
const [user,pass,nArg]=process.argv.slice(2); const N=Number(nArg||6)
const login=async()=>{const r=await fetch(BASE+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:BASE},body:JSON.stringify({username:user,password:pass})});return (r.headers.getSetCookie()||[]).map(c=>c.split(';')[0]).join('; ')}
const ck=await login()
const one=async()=>{const r=await fetch(BASE+'/api/exams/exam-practice-02/attempts',{method:'POST',headers:{'content-type':'application/json',origin:BASE,cookie:ck},body:JSON.stringify({types:['mcq'],counts:{mcq:2}})});return {s:r.status,t:(await r.text()).slice(0,200)}}
const res=await Promise.all(Array.from({length:N},one))
const counts={}; for(const r of res) counts[r.s]=(counts[r.s]||0)+1
console.log(JSON.stringify({n:N,counts,samples:res.filter(r=>r.s>=500).slice(0,2).map(r=>r.t)}))
