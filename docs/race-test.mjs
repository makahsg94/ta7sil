/* اختبار سباق: دفعة إجابات وتسليم في نفس اللحظة، وتسليمين في نفس اللحظة. */
const BASE='https://ta7sil-v2.pages.dev'
const [user,pass,roundsArg]=process.argv.slice(2); const ROUNDS=Number(roundsArg||10)
const post=async(path,cookie,body)=>{const r=await fetch(BASE+path,{method:'POST',headers:{'content-type':'application/json',origin:BASE,...(cookie?{cookie}:{})},body:JSON.stringify(body||{})});let j=null;try{j=await r.json()}catch{};return {s:r.status,j}}
const login=async()=>{const r=await fetch(BASE+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:BASE},body:JSON.stringify({username:user,password:pass})});return (r.headers.getSetCookie()||[]).map(c=>c.split(';')[0]).join('; ')}
const ck=await login()
const out={doubleSubmit:[],batchVsSubmit:[]}
for(let i=0;i<ROUNDS;i++){
  const st=await post('/api/exams/exam-practice-01/attempts',ck,{types:['mcq'],counts:{mcq:2}})
  const id=st.j?.attemptId; if(!id){out.doubleSubmit.push({err:'no attempt'});continue}
  const [a,b]=await Promise.all([post(`/api/attempts/${id}/submit`,ck,{}),post(`/api/attempts/${id}/submit`,ck,{})])
  out.doubleSubmit.push({a:a.s,b:b.s,aScore:a.j?.score,bScore:b.j?.score,aAlready:!!a.j?.alreadySubmitted,bAlready:!!b.j?.alreadySubmitted})
}
for(let i=0;i<ROUNDS;i++){
  const st=await post('/api/exams/exam-practice-01/attempts',ck,{types:['mcq'],counts:{mcq:2}})
  const id=st.j?.attemptId; if(!id){out.batchVsSubmit.push({err:'no attempt'});continue}
  const seq=Date.now()+i
  const [batch,sub]=await Promise.all([
    post(`/api/attempts/${id}/answers`,ck,{seq,answers:[{questionId:'q-00-1',answer:{optionId:'q-00-1-o3'}}]}),
    post(`/api/attempts/${id}/submit`,ck,{}),
  ])
  out.batchVsSubmit.push({batchStatus:batch.s,saved:batch.j?.saved,skipped:!!batch.j?.skipped,submitStatus:sub.s,submitBody:batch.j?.error||''})
}
console.log(JSON.stringify(out,null,1))
