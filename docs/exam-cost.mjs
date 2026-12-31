/* قياس تكلفة امتحان كامل بالصفوف المكتوبة فعليًا (مش الطلبات).
   node docs/exam-cost.mjs <user> <pass> <pace: normal|fast> */
import { connect } from '@tursodatabase/serverless'
const BASE='https://ta7sil-v2.pages.dev'
const [user,pass,pace]=process.argv.slice(2)
const db=connect({url:process.env.TURSO_URL,authToken:process.env.TURSO_TOKEN})
const TABLES=['attempts','answers','attempt_questions','activity','notifications','sessions','login_attempts','progress','chapter_progress','user_photos']
const counts=async()=>{const o={};for(const t of TABLES){o[t]=(await db.get(`SELECT COUNT(*) n FROM ${t}`)).n}return o}
const req=async(path,{method='GET',cookie,body}={})=>{const r=await fetch(BASE+path,{method,headers:{'content-type':'application/json',origin:BASE,...(cookie?{cookie}:{})},body:body?JSON.stringify(body):undefined});let j=null;try{j=await r.json()}catch{};return {s:r.status,j}}
const l=await fetch(BASE+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:BASE},body:JSON.stringify({username:user,password:pass})})
const ck=(l.headers.getSetCookie()||[]).map(c=>c.split(';')[0]).join('; ')
const before=await counts()
const st=await req('/api/exams/exam-practice-01/attempts',{method:'POST',cookie:ck,body:{}})
const aid=st.j?.attemptId
const detail=await req(`/api/attempts/${aid}`,{cookie:ck})
const qs=(detail.j?.questions||[]).map(q=>({id:q.id,opt:(q.options||[])[0]?.id}))
let seq=Date.now()
let flushes=0
if(pace==='batched'){
  for(let i=0;i<qs.length;i+=10){
    const group=qs.slice(i,i+10).map(q=>({questionId:q.id,answer:{optionId:q.opt}}))
    await req(`/api/attempts/${aid}/answers`,{method:'POST',cookie:ck,body:{seq:++seq,answers:group}})
    flushes++
  }
}else{
  for(const q of qs){
    await req(`/api/attempts/${aid}/answers`,{method:'POST',cookie:ck,body:{seq:++seq,answers:[{questionId:q.id,answer:{optionId:q.opt}}]}})
    flushes++
    if(pace==='normal') await new Promise(r=>setTimeout(r,1500))
  }
}
const sub=await req(`/api/attempts/${aid}/submit`,{method:'POST',cookie:ck,body:{}})
await new Promise(r=>setTimeout(r,1500))
const after=await counts()
const delta={};for(const t of TABLES) delta[t]=after[t]-before[t]
console.log(JSON.stringify({pace,aid,questions:qs.length,answerRequests:flushes,submit:sub.s,delta},null,1))
