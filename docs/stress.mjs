const TRIAL='https://ta7sil-v2.pages.dev'
const [user,pass,rounds='2']=process.argv.slice(2)
const R=Number(rounds)
const times={login:[],dashboard:[],start:[],answer:[],submit:[]}
let throttled=0
const req=async(path,{method='GET',cookie,body}={})=>{const t0=Date.now();const r=await fetch(TRIAL+path,{method,headers:{'content-type':'application/json',origin:TRIAL,...(cookie?{cookie}:{})},body:body?JSON.stringify(body):undefined});const txt=await r.text();return{status:r.status,ms:Date.now()-t0,text:txt,cookie:(r.headers.getSetCookie?.()||[]).map(c=>c.split(';')[0]).join('; ')}};
const pct=(arr,p)=>{if(!arr.length)return null;const s=[...arr].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(s.length*p))]}
const one=async()=>{
  const l=await req('/api/auth/login',{method:'POST',body:{username:user,password:pass}})
  times.login.push(l.ms); if(l.status===429){throttled++;return}
  const c=l.cookie
  const d=await req('/api/dashboard',{cookie:c}); times.dashboard.push(d.ms); if(d.status===429){throttled++;return}
  const st=await req('/api/exams/exam-practice-02/attempts',{method:'POST',cookie:c,body:{types:['mcq'],counts:{mcq:2}}}); times.start.push(st.ms)
  if(st.status===429){throttled++;return}
  let id=null; try{id=JSON.parse(st.text).attemptId}catch{}
  if(!id) return
  const a=await req(`/api/attempts/${id}/answers/lawh-01`,{method:'PUT',cookie:c,body:{answer:'x'}}); times.answer.push(a.ms)
  if(a.status===429){throttled++;return}
  const s=await req(`/api/attempts/${id}/submit`,{method:'POST',cookie:c,body:{}}); times.submit.push(s.ms)
}
for(let r=0;r<R;r++){
  await Promise.all(Array.from({length:10},()=>one()))
  if(throttled){break}
}
const sum=(a)=>({n:a.length,p50:pct(a,0.5),p95:pct(a,0.95),max:Math.max(...a)})
console.log(JSON.stringify({throttled,login:sum(times.login),dashboard:sum(times.dashboard),start:sum(times.start),answer:sum(times.answer),submit:sum(times.submit)},null,1))
