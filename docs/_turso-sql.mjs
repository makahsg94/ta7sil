#!/usr/bin/env node
/* تنفيذ استعلام واحد على Turso وطبع النتيجة JSON — بديل `wrangler d1 execute`
   في وضع الفحص على Turso. */
import { connect } from '@tursodatabase/serverless'
const q = process.argv.slice(2).join(' ')
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
const rows = await conn.all(q)
process.stdout.write(JSON.stringify(rows || []))
