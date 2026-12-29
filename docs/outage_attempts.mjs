#!/usr/bin/env node
/**
 * محاولات الامتحانات اللي علقت بسبب انقطاع القاعدة (٢٨ ديسمبر ٢٠٢٦).
 *
 * المشكلة: التصحيح بيحصل وقت التسليم، فطالب كان فاتح امتحان وقت الانقطاع مقدرش يسلّم،
 * فمحاولته قعدت in_progress لحد ما مدتها تخلص — وبعد كده بتتحسب عليه صفر ومحاولة مستهلكة.
 *
 * اللي بيعمله السكربت:
 *  1) بيعرض كل محاولة لسه in_progress ومدتها خلصت (المشتبه فيهم).
 *  2) اللي ملهاش أي إجابة (صفر إجابات) — دي بتتمسح بالكامل، لأن مفيش شغل للطالب فيها،
 *     ومسحها بيرجّعله محاولته.
 *  3) اللي فيها إجابات — مبتتمسحش. بتتصحح تلقائيًا من الإجابات المحفوظة أول ما الطالب
 *     يفتح نفس الامتحان تاني (السلوك الموجود في المنصة)، فمفيش ظلم ومفيش صفر وهمي.
 *
 * الاستخدام:
 *   node docs/outage_attempts.mjs                 # تقرير بس (بدون أي تعديل)
 *   node docs/outage_attempts.mjs --apply         # يمسح المحاولات الفاضية
 *   node docs/outage_attempts.mjs --local --apply # على قاعدة التطوير المحلية
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const ROOT = new URL('..', import.meta.url).pathname
const DB = 'abqir-platform-db'
const args = process.argv.slice(2)
const APPLY = args.includes('--apply')
const LOCAL = args.includes('--local')
const OUTAGE_START = '2026-12-28T00:36:00Z' // ٢:٣٦ ص القاهرة
const OUTAGE_END = '2026-12-29T00:00:00Z' // ٢:٠٠ ص القاهرة (وقت الريست)

function sql(command) {
  // Turso هي الافتراضي — D1 مبقى بيتلمسش غير مع --local.
  if (!LOCAL) {
    const out = execFileSync('node', [ROOT + 'docs/_turso-sql.mjs', command], {
      cwd: ROOT,
      encoding: 'utf8',
      env: process.env,
      maxBuffer: 256 * 1024 * 1024,
    })
    return JSON.parse(out)
  }
  const out = execFileSync('npx', ['wrangler', 'd1', 'execute', DB, '--local', '--json', '--command', command], {
    cwd: ROOT,
    encoding: 'utf8',
    env: {
      ...process.env,
      CLOUDFLARE_API_TOKEN: readFileSync(ROOT + '.cf-token', 'utf8').trim(),
      CLOUDFLARE_ACCOUNT_ID: readFileSync(ROOT + '.cf-account', 'utf8').trim(),
    },
    maxBuffer: 256 * 1024 * 1024,
  })
  const start = out.indexOf('[')
  if (start < 0) throw new Error('wrangler returned no JSON: ' + out.slice(0, 300))
  return JSON.parse(out.slice(start))[0]?.results ?? []
}

const now = new Date().toISOString()

const rows = sql(`
  SELECT a.id, a.user_id, u.username, u.name AS student, e.title AS exam,
         a.status, a.started_at, a.expires_at, a.submitted_at,
         (SELECT COUNT(*) FROM answers x WHERE x.attempt_id = a.id) AS answers,
         (SELECT COUNT(*) FROM attempt_questions aq WHERE aq.attempt_id = a.id) AS questions
    FROM attempts a
    JOIN users u ON u.id = a.user_id
    JOIN exams e ON e.id = a.exam_id
   WHERE a.status = 'in_progress'
     AND a.expires_at IS NOT NULL
     AND a.expires_at < '${now}'
   ORDER BY a.started_at`)

const outageWindow = sql(`
  SELECT a.id, u.username, e.title AS exam, a.status, a.started_at, a.expires_at,
         (SELECT COUNT(*) FROM answers x WHERE x.attempt_id = a.id) AS answers
    FROM attempts a
    JOIN users u ON u.id = a.user_id
    JOIN exams e ON e.id = a.exam_id
   WHERE a.started_at >= '${OUTAGE_START}' AND a.started_at <= '${OUTAGE_END}'
   ORDER BY a.started_at`)

const outageEmpty = outageWindow.filter((r) => Number(r.answers) === 0)

console.log(`الوقت الحالي: ${now}`)
console.log(`محاولات اتعملت جوّه نافذة الانقطاع: ${outageWindow.length} (منها ${outageEmpty.length} بدون أي إجابة)`)
for (const r of outageEmpty) {
  console.log(`  · ${r.username} | ${r.exam} | ${r.status} | بدأت ${r.started_at} | خلصت ${r.expires_at ?? '—'}`)
}
console.log(`محاولات لسه معلّقة ومدتها خلصت: ${rows.length}\n`)

if (!rows.length) {
  console.log('مفيش أي محاولة معلّقة — مفيش حاجة تتنضف.')
  process.exit(0)
}

const emptyIds = new Set(rows.filter((r) => Number(r.answers) === 0).map((r) => r.id))
const extraEmpty = outageEmpty.filter((r) => r.status === 'in_progress' && !emptyIds.has(r.id))
const empty = rows.filter((r) => Number(r.answers) === 0).concat(extraEmpty)
const answered = rows.filter((r) => Number(r.answers) > 0)

console.log('— فاضية (هتتمسح):', empty.length)
for (const r of empty) {
  console.log(`  ${r.username} | ${r.exam} | بدأت ${r.started_at} | خلصت ${r.expires_at} | إجابات ${r.answers}`)
}
console.log('\n— فيها إجابات (هتتصحح تلقائيًا لما الطالب يفتح الامتحان تاني، مش هتتمسح):', answered.length)
for (const r of answered) {
  console.log(`  ${r.username} | ${r.exam} | بدأت ${r.started_at} | إجابات ${r.answers}/${r.questions}`)
}

if (!APPLY) {
  console.log('\n(تقرير بس — أضف --apply لمسح المحاولات الفاضية)')
  process.exit(0)
}

if (!empty.length) {
  console.log('\nمفيش محاولات فاضية تتمسح.')
  process.exit(0)
}

const ids = empty.map((r) => `'${r.id}'`).join(',')
for (const stmt of [
  `DELETE FROM answers WHERE attempt_id IN (${ids})`,
  `DELETE FROM attempt_questions WHERE attempt_id IN (${ids})`,
  `DELETE FROM attempts WHERE id IN (${ids})`,
]) {
  sql(stmt)
}

const left = sql(`SELECT COUNT(*) AS n FROM attempts WHERE id IN (${ids})`)
console.log(`\nاتمسح ${empty.length} محاولة فاضية. المتوقع صفر، والنتيجة: ${JSON.stringify(left[0])}`)

const still = sql(`
  SELECT COUNT(*) AS n
    FROM attempts a
   WHERE a.status = 'in_progress' AND a.expires_at IS NOT NULL AND a.expires_at < '${now}'`)
console.log(`المحاولات المعلّقة المنتهية بعد التنظيف: ${still[0]?.n ?? 0}`)
