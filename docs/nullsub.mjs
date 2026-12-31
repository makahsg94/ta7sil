import { connect } from '@tursodatabase/serverless'
const c = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
console.log(JSON.stringify(await c.all("SELECT status, COUNT(*) AS n FROM attempts WHERE submitted_at IS NULL GROUP BY status")))
