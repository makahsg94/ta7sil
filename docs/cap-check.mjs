/* الفورمولا نفسها على تلات حالات: مدة عادية، مدة مش متسجلة، ومدة مبالغ فيها */
import { connect } from '@tursodatabase/serverless'
const c = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const rows = await c.all(`
  WITH t(label, duration_minutes, mins) AS (VALUES
    ('normal 45min exam, 300min elapsed', 45, 300.0),
    ('no duration configured, 1200min elapsed', 0, 1200.0),
    ('NULL duration, 1200min elapsed', NULL, 1200.0),
    ('absurd 900min exam, 1200min elapsed', 900, 1200.0),
    ('negative elapsed (clock skew)', 45, -30.0))
  SELECT label, duration_minutes, mins,
    MAX(0, MIN(mins, MIN(COALESCE(NULLIF(duration_minutes,0), (SELECT MAX(duration_minutes) FROM exams WHERE duration_minutes > 0), 180), 240))) AS counted
  FROM t`)
console.log(JSON.stringify(rows))
console.log('platform longest configured exam:', JSON.stringify(await c.get('SELECT MAX(duration_minutes) AS m FROM exams WHERE duration_minutes > 0')))
