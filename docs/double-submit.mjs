const BASE='https://ta7sil-v2.pages.dev'
const [user,pass]=process.argv.slice(2)
const post=async(path,cookie,body)=>{const r=await fetch(BASE+path,{method:'POST',headers:{'content-type':'application/json',origin:BASE,...(cookie?{cookie}:{})},body:JSON.stringify(body||{})});let j=null;try{j=await r.json()}catch{};return {s:r.status,j}}
const login=async()=>{const r=await fetch(BASE+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:BASE},body:JSON.stringify({username:user,password:pass})});return (r.headers.getSetCookie()||[]).map(c=>c.split(';')[0]).join('; ')}
const ck=await login()
const st=await post('/api/exams/exam-practice-03/attempts',ck,{types:['mcq'],counts:{mcq:2}})
const id=st.j?.attemptId
const [a,b]=await Promise.all([post(`/api/attempts/${id}/submit`,ck,{}),post(`/api/attempts/${id}/submit`,ck,{})])
await new Promise(r=>setTimeout(r,3000))
console.log(JSON.stringify({start:st,id,aStatus:a.s,aResult:a.j?.result||a.j,bStatus:b.s,bResult:b.j?.result||b.j}))
