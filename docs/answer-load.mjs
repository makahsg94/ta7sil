const BASE='https://ta7sil-v2.pages.dev'
const pct=(a,p)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return Math.round(s[Math.min(s.length-1,Math.floor(s.length*p))])}
const names=Array.from({length:12},(_,i)=>'qa_pc_l'+String(i+1).padStart(2,'0'))
const pw={}; for(const n of names){const out=(await import('node:child_process')).execSync(`node docs/qa-student.mjs get --name ${n}`).toString()}
