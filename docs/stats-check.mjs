import { connect } from '@tursodatabase/serverless'
const c = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const u = '7688c696-ddb4-47c7-b0af-fff8bdcff277'
const buggy = await c.get(`SELECT COUNT(DISTINCT at.id) AS quizzes,
   COALESCE(SUM(CASE WHEN at.submitted_at IS NOT NULL THEN (julianday(at.submitted_at)-julianday(at.started_at))*24*60 ELSE 0 END),0) AS minutes,
   COALESCE(AVG(CASE WHEN aa.is_correct IS NOT NULL THEN (CASE WHEN aa.is_correct=1 THEN 100 ELSE 0 END) END),0) AS accuracy
   FROM attempts at LEFT JOIN answers aa ON aa.attempt_id = at.id
   WHERE at.user_id = ? AND at.status != 'in_progress'`, u)
const right = await c.get(`SELECT COUNT(*) AS quizzes,
   COALESCE(SUM(CASE WHEN submitted_at IS NOT NULL THEN (julianday(submitted_at)-julianday(started_at))*1440 ELSE 0 END),0) AS minutes
   FROM attempts WHERE user_id = ? AND status != 'in_progress'`, u)
const acc = await c.get(`SELECT COALESCE(AVG(CASE WHEN aa.is_correct IS NOT NULL THEN (CASE WHEN aa.is_correct=1 THEN 100 ELSE 0 END) END),0) AS accuracy
   FROM answers aa JOIN attempts at ON at.id = aa.attempt_id WHERE at.user_id = ? AND at.status != 'in_progress'`, u)
const per = await c.all(`SELECT at.id, at.status, at.started_at, at.submitted_at,
   ROUND((julianday(at.submitted_at)-julianday(at.started_at))*1440,1) AS mins,
   (SELECT COUNT(*) FROM answers a WHERE a.attempt_id = at.id) AS answers
   FROM attempts at WHERE at.user_id = ? AND at.status != 'in_progress' ORDER BY mins DESC`, u)
console.log('buggy', JSON.stringify(buggy))
console.log('correct', JSON.stringify(right), 'accuracy', JSON.stringify(acc))
console.log(JSON.stringify(per.slice(0, 6)))
