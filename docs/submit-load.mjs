const BASE='https://ta7sil-v2.pages.dev'
const [user,pass,nArg]=process.argv.slice(2); const N=Number(nArg||30)
const pct=(a,p)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return Math.round(s[Math.min(s.length-1,Math.floor(s.length*p))])}
const req=async(path,o={})=>{const t0=performance.now();try{const r=await fetch(BASE+path,{method:o.method||'GET',headers:{'content-type':'application/json',origin:BASE,...(o.cookie?{cookie:o.cookie}:{})},body:o.body?JSON.stringify(o.body):undefined,signal:AbortSignal.timeout(60000)});const t=await r.text();return{ms:performance.now()-t0,s:r.status,t}}catch(e){return{ms:performance.now()-t0,s:0,t:String(e).slice(0,50)}}}
const login=async()=>{const r=await fetch(BASE+'/api/auth/login',{method:'POST',headers:{'content-type':'application/json',origin:BASE},body:JSON.stringify({username:user,password:pass})});return (r.headers.getSetCookie()||[]).map(c=>c.split(';')[0]).join('; ')}
const ck=await login()
const ids=[]
for(let i=0;i<N;i++){const r=await req('/api/exams/exam-practice-01/attempts',{method:'POST',cookie:ck,body:{types:['mcq'],counts:{mcq:2}}});try{const j=JSON.parse(r.t);if(j.attemptId&&!j.resumed)ids.push(j.attemptId)}catch{}}
console.log('attempts created',ids.length)
const t1=performance.now()
const ans=await Promise.all(ids.map(id=>req(`/api/attempts/${id}/answers/lawh-01`,{method:'PUT',cookie:ck,body:{answer:'أ'}})))
const aok=ans.filter(r=>r.s<400).map(r=>r.ms)
console.log(JSON.stringify({phase:'answer_save',concurrent:ids.length,codes:ans.reduce((a,r)=>(a[r.s]=(a[r.s]||0)+1,a),{}),p50:pct(aok,.5),p95:pct(aok,.95),p99:pct(aok,.99),wallMs:Math.round(performance.now()-t1),rps:+(ids.length/((performance.now()-t1)/1000)).toFixed(1)}))
const t2=performance.now()
const sub=await Promise.all(ids.map(id=>req(`/api/attempts/${id}/submit`,{method:'POST',cookie:ck,body:{}})))
const sok=sub.filter(r=>r.s<400).map(r=>r.ms)
console.log(JSON.stringify({phase:'submit',concurrent:ids.length,codes:sub.reduce((a,r)=>(a[r.s]=(a[r.s]||0)+1,a),{}),p50:pct(sok,.5),p95:pct(sok,.95),p99:pct(sok,.99),wallMs:Math.round(performance.now()-t2),rps:+(ids.length/((performance.now()-t2)/1000)).toFixed(1),samples:sub.filter(r=>r.s>=500).slice(0,2).map(r=>r.t.slice(0,100))}))
