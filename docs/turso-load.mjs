#!/usr/bin/env node
/**
 * تحميل نسخة D1 (ملف SQL) داخل قاعدة Turso.
 *
 * الاستخدام:
 *   node docs/turso-load.mjs --url "libsql://..." --token "..." --file /tmp/ta7sil-dump.sql
 *   node docs/turso-load.mjs ... --dry-run     # يعدّ الاستعلامات من غير ما ينفّذ
 *
 * بيتعامل مع: تعليقات --، النصوص اللي فيها ; أو ''، BEGIN/COMMIT/PRAGMA (بيتخطاها لأن
 * كل دفعة بتتنفّذ في معاملة واحدة)، وبيطبع تقدّم كل ٢٠٠٠ استعلام.
 */
import { readFileSync } from 'node:fs'
import { connect } from '@tursodatabase/serverless'

const args = process.argv.slice(2)
const flag = (name, def) => {
  const i = args.indexOf('--' + name)
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def
}
const url = flag('url', process.env.TURSO_URL)
const token = flag('token', process.env.TURSO_TOKEN)
const file = flag('file')
const DRY = args.includes('--dry-run')
const CHUNK = Number(flag('chunk', '100'))

if (!file || (!DRY && (!url || !token))) {
  console.error('محتاج --file، و--url و--token (أو TURSO_URL/TURSO_TOKEN).')
  process.exit(2)
}

function splitStatements(text) {
  const out = []
  let cur = ''
  let inStr = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inStr) {
      cur += ch
      if (ch === "'") {
        if (text[i + 1] === "'") {
          cur += text[i + 1]
          i++
        } else inStr = false
      }
      continue
    }
    if (ch === "'") {
      inStr = true
      cur += ch
      continue
    }
    if (ch === '-' && text[i + 1] === '-') {
      while (i < text.length && text[i] !== '\n') i++
      continue
    }
    if (ch === ';') {
      const s = cur.trim()
      if (s) out.push(s)
      cur = ''
      continue
    }
    cur += ch
  }
  const tail = cur.trim()
  if (tail) out.push(tail)
  return out
}

const SKIP = /^(BEGIN(\s+(TRANSACTION|DEFERRED|IMMEDIATE|EXCLUSIVE))?|COMMIT|END|ROLLBACK|PRAGMA)\b/i

const raw = readFileSync(file, 'utf8')
const all = splitStatements(raw)
const statements = all.filter((s) => !SKIP.test(s))
console.log(`الملف: ${file} — ${(raw.length / 1024 / 1024).toFixed(1)} ميجا`)
console.log(`استعلامات: ${all.length} (هيتنفّذ ${statements.length}، وهيتخطى ${all.length - statements.length} تحكم/PRAGMA)`)

if (DRY) {
  const kinds = {}
  for (const s of statements) {
    const k = (s.match(/^(\w+)/) || [, '?'])[1].toUpperCase()
    kinds[k] = (kinds[k] || 0) + 1
  }
  console.log('أنواع:', JSON.stringify(kinds))
  process.exit(0)
}

const conn = connect({ url, authToken: token })
const started = Date.now()
let done = 0
for (let i = 0; i < statements.length; i += CHUNK) {
  const batch = statements.slice(i, i + CHUNK)
  try {
    await conn.batch(batch, 'immediate')
  } catch (err) {
    console.error(`فشل عند الاستعلام ${i + 1}: ${String(err.message).slice(0, 300)}`)
    console.error('النص:', batch[0].slice(0, 300))
    process.exit(1)
  }
  done += batch.length
  if (done % 2000 < CHUNK) console.log(`  ${done}/${statements.length} — ${((Date.now() - started) / 1000).toFixed(1)}s`)
}

/* تحقق سريع: عدد الصفوف في أهم الجداول */
const checks = ['users', 'subjects', 'chapters', 'questions', 'question_options', 'exams', 'exam_questions', 'attempts', 'answers', 'support_threads']
for (const t of checks) {
  try {
    const rows = await conn.all(`SELECT COUNT(*) AS n FROM ${t}`)
    console.log(`  ${t}: ${rows?.[0]?.n}`)
  } catch (err) {
    console.log(`  ${t}: تعذّر العدّ (${String(err.message).slice(0, 80)})`)
  }
}
console.log(`خلص في ${((Date.now() - started) / 1000).toFixed(1)}s`)
