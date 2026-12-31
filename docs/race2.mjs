const BASE='https://ta7sil-v2.pages.dev'
const [user,pass]=process.argv.slice(2)
const post=async(path,cookie,body)=>{const r=await fetch(BASE+path,{method:'POST',headers:{'content-type':'application/json',origin:BASE,...(cookie?{cookie}:{})},body:JSON.stringify(body||{})});let j=null;try{j=await r.json()}catch{};return {s:r.status,j}}
const login=async()=>{const r=await fetch(BASE+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:BASE},body:JSON.stringify({username:user,password:pass})});return (r.headers.getSetCookie()||[]).map(c=>c.split(';')[0]).join('; ')}
const ck=await login()
const res=[]
for(let i=0;i<3;i++){
  const st=await post('/api/exams/exam-practice-01/attempts',ck,{types:['mcq'],counts:{mcq:2}})
  const id=st.j?.attemptId
  const seq=Date.now()+i*7
  const [batch,sub]=await Promise.all([
    post(`/api/attempts/${id}/answers`,ck,{seq,answers:[{questionId:'q-00-1',answer:{optionId:'q-00-1-o3'}}]}),
    post(`/api/attempts/${id}/submit`,ck,{}),
  ])
  await new Promise(r=>setTimeout(r,600))
  const view=await (await fetch(BASE+`/api/attempts/${id}/review`,{headers:{cookie:ck}})).json().catch(()=>null)
  res.push({id,batchStatus:batch.s,saved:batch.j?.saved,submitStatus:sub.s,submitResult:sub.j?.result||sub.j,reviewStatus:view?.attempt?.status||view?.status||null})
}
console.log(JSON.stringify(res,null,1))
