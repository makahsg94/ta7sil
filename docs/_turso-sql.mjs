#!/usr/bin/env node
/* تنفيذ SQL على Turso — بديل `wrangler d1 execute` في كل سكربتات المشروع.
   الاستخدام:
     node docs/_turso-sql.mjs "SELECT ..."        → صفوف كـJSON
     node docs/_turso-sql.mjs --file /tmp/x.sql   → تنفيذ ملف كامل (أكتر من استعلام)
   بيقرا TURSO_URL/TURSO_TOKEN من البيئة، ولو مش موجودين بيقراهم من .turso.env. */
import { readFileSync, existsSync } from 'node:fs'
import { connect } from '@tursodatabase/serverless'

if (!process.env.TURSO_URL || !process.env.TURSO_TOKEN) {
  const envPath = new URL('../.turso.env', import.meta.url).pathname
  if (existsSync(envPath)) {
    for (const line of readFileSync(envPath, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (m) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
    }
  }
}
const args = process.argv.slice(2)
const conn = connect({ url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN })
if (args[0] === '--file') {
  await conn.exec(readFileSync(args[1], 'utf8'))
  process.stdout.write(JSON.stringify({ ok: true, file: args[1] }))
} else {
  const rows = await conn.all(args.join(' '))
  process.stdout.write(JSON.stringify(rows || []))
}
