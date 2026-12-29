#!/usr/bin/env node
/**
 * فحص شامل للمنصة بعد إصلاح قاعدة البيانات.
 *
 * بيعمل كل حاجة بحسابات مؤقتة (طالب + مشرف محتوى)، بيختبر المسارات المهمة،
 * وفي الآخر بيمسح الحسابات المؤقتة وكل اللي اتولد منها، وبيطبع SELECT يثبت إنها اتشالت.
 *
 * الاستخدام:
 *   node docs/night-check.mjs --base https://ta7sil.pages.dev
 *   node docs/night-check.mjs --cleanup        # يمسح أي بقايا من تشغيل سابق
 *   node docs/night-check.mjs --keep           # يسيب الحسابات المؤقتة (لتصوير الشاشات)
 */
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import crypto from 'node:crypto'
import zlib from 'node:zlib'

const ROOT = new URL('..', import.meta.url).pathname
const DB = 'abqir-platform-db'
const args = process.argv.slice(2)
const flag = (name, def) => {
  const i = args.indexOf('--' + name)
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def
}
const BASE = flag('base', 'https://ta7sil.pages.dev').replace(/\/$/, '')
const CLEANUP_ONLY = args.includes('--cleanup')
const LOCAL = args.includes('--local')
const TURSO = args.includes('--turso')
const KEEP = args.includes('--keep')
const ORIGIN = new URL(BASE).origin
const TAG = 'nc' + Math.random().toString(36).slice(2, 8)

const results = []
function record(name, ok, detail = '') {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`)
}

/* ------------------------------------------------------------------ DB */

function cfEnv() {
  return {
    ...process.env,
    CLOUDFLARE_API_TOKEN: readFileSync(ROOT + '.cf-token', 'utf8').trim(),
    CLOUDFLARE_ACCOUNT_ID: readFileSync(ROOT + '.cf-account', 'utf8').trim(),
  }
}

function sql(command) {
  // Turso هي الافتراضي — D1 مبقى بيتلمسش غير مع --local على قاعدة محلية.
  if (!LOCAL) {
    const out = execFileSync('node', [ROOT + 'docs/_turso-sql.mjs', command], {
      cwd: ROOT,
      encoding: 'utf8',
      env: process.env,
      maxBuffer: 256 * 1024 * 1024,
    })
    return JSON.parse(out)
  }
  const where = LOCAL ? '--local' : '--remote'
  const out = execFileSync('npx', ['wrangler', 'd1', 'execute', DB, where, '--json', '--command', command], {
    cwd: ROOT,
    encoding: 'utf8',
    env: cfEnv(),
    maxBuffer: 256 * 1024 * 1024,
  })
  const start = out.indexOf('[')
  if (start < 0) throw new Error('wrangler returned no JSON: ' + out.slice(0, 300))
  return JSON.parse(out.slice(start))[0]?.results ?? []
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16)
  const hash = crypto.pbkdf2Sync(password, salt, 20000, 32, 'sha256').toString('hex')
  return { hash, salt: salt.toString('base64') }
}

/* ----------------------------------------------------------------- HTTP */

const cookies = new Map()
function cookieHeader() {
  return [...cookies].map(([k, v]) => `${k}=${v}`).join('; ')
}

async function api(path, opts = {}) {
  const headers = { origin: ORIGIN, referer: BASE + '/', ...(opts.headers || {}) }
  if (opts.body !== undefined) headers['content-type'] = 'application/json'
  if (cookies.size) headers.cookie = cookieHeader()
  const t0 = Date.now()
  const res = await fetch(BASE + path, {
    method: opts.method || 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    redirect: 'manual',
  })
  const ms = Date.now() - t0
  const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : []
  for (const raw of setCookies) {
    const first = raw.split(';')[0]
    const eq = first.indexOf('=')
    if (eq > 0) cookies.set(first.slice(0, eq).trim(), first.slice(eq + 1).trim())
  }
  const text = await res.text()
  let data = text
  try {
    data = JSON.parse(text)
  } catch {
    /* مش JSON (صورة مثلاً) */
  }
  return { status: res.status, headers: res.headers, data, ms, bytes: text.length }
}

/* ------------------------------------------------------------------ PNG */

const CRC_TABLE = (() => {
  const t = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c
  }
  return t
})()

function crc32(buf) {
  let c = -1
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

/** صورة PNG مربعة بألوان متعرجة (حجمها فوق 512 بايت عشان يقبلها السيرفر). */
function makePng(size = 96) {
  const raw = Buffer.alloc((size * 3 + 1) * size)
  for (let y = 0; y < size; y++) {
    const row = y * (size * 3 + 1)
    raw[row] = 0
    for (let x = 0; x < size * 3; x++) raw[row + 1 + x] = (x * 7 + y * 13 + ((x * y) % 251)) & 0xff
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 2
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/* -------------------------------------------------------------- cleanup */

function cleanup(ids) {
  const list = ids.map((id) => `'${id}'`).join(',')
  const names = ['ncstudent_' + TAG, 'ncadmin_' + TAG].map((n) => `'${n}'`).join(',')
  const stmts = [
    `DELETE FROM answers WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id IN (${list}))`,
    `DELETE FROM attempt_questions WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id IN (${list}))`,
    `DELETE FROM attempts WHERE user_id IN (${list})`,
    `DELETE FROM activity WHERE user_id IN (${list})`,
    `DELETE FROM support_messages WHERE thread_id IN (SELECT id FROM support_threads WHERE user_id IN (${list}))`,
    `DELETE FROM support_threads WHERE user_id IN (${list})`,
    `DELETE FROM user_photos WHERE user_id IN (${list})`,
    `DELETE FROM notification_reads WHERE user_id IN (${list})`,
    `DELETE FROM notifications WHERE user_id IN (${list})`,
    `DELETE FROM progress WHERE user_id IN (${list})`,
    `DELETE FROM chapter_progress WHERE user_id IN (${list})`,
    `DELETE FROM sessions WHERE user_id IN (${list})`,
    `DELETE FROM login_attempts WHERE email IN (${names})`,
    `DELETE FROM users WHERE id IN (${list})`,
  ]
  for (const s of stmts) {
    try {
      sql(s)
    } catch (err) {
      console.log(`  (تنظيف: تجاهلت خطأ في "${s.slice(0, 60)}…": ${String(err.message).slice(0, 120)})`)
    }
  }
  const left = sql(
    `SELECT (SELECT COUNT(*) FROM users WHERE id IN (${list})) AS users,
            (SELECT COUNT(*) FROM sessions WHERE user_id IN (${list})) AS sessions,
            (SELECT COUNT(*) FROM attempts WHERE user_id IN (${list})) AS attempts,
            (SELECT COUNT(*) FROM user_photos WHERE user_id IN (${list})) AS photos,
            (SELECT COUNT(*) FROM support_threads WHERE user_id IN (${list})) AS threads,
            (SELECT COUNT(*) FROM support_messages WHERE thread_id NOT IN (SELECT id FROM support_threads)) AS orphan_messages`,
  )
  console.log('SELECT بعد التنظيف:', JSON.stringify(left[0] ?? left))
  return left[0] ?? {}
}

/* ------------------------------------------------------------------ main */

async function main() {
  const studentId = 'u_' + TAG
  const adminId = 'u_' + TAG + 'a'
  const studentUser = 'ncstudent_' + TAG
  let registeredId = studentId
  const adminUser = 'ncadmin_' + TAG
  const studentPass = 'Nc-' + crypto.randomBytes(9).toString('base64url') + '9'
  const adminPass = 'Nc-' + crypto.randomBytes(9).toString('base64url') + '9'

  if (CLEANUP_ONLY) {
    cleanup([studentId, adminId])
    return
  }

  /* 0) الحالة العامة */
  const status = await api('/api/setup/status')
  record('setup/status', status.status === 200, `HTTP ${status.status} في ${status.ms}ms`)
  if (status.status !== 200) {
    console.log('القاعدة لسه مش شغالة — وقفت قبل أي كتابة.')
    process.exit(2)
  }

  /* 1) تسجيل طالب جديد عن طريق الـAPI نفسه */
  const reg = await api('/api/auth/register', {
    method: 'POST',
    body: { name: 'فحص مؤقت ' + TAG, username: studentUser, password: studentPass },
  })
  registeredId = reg.data?.user?.id || studentId
  record('تسجيل حساب جديد', reg.status === 200 || reg.status === 201, `HTTP ${reg.status} ${JSON.stringify(reg.data).slice(0, 120)}`)

  /* 2) دخول الطالب */
  cookies.clear()
  const login = await api('/api/auth/login', { method: 'POST', body: { username: studentUser, password: studentPass } })
  record('تسجيل الدخول (طالب)', login.status === 200 && !!cookies.size, `HTTP ${login.status} في ${login.ms}ms`)

  const me = await api('/api/auth/me')
  record('auth/me', me.status === 200 && me.data?.user?.username === studentUser, `role=${me.data?.user?.role}`)

  /* 3) الكاش على المسارات الثقيلة */
  for (const path of ['/api/dashboard', '/api/leaderboard', '/api/subjects']) {
    cookies.clear()
    await api('/api/auth/login', { method: 'POST', body: { username: studentUser, password: studentPass } })
    const first = await api(path)
    const second = await api(path)
    const c1 = first.headers.get('x-cache') || '-'
    const c2 = second.headers.get('x-cache') || '-'
    const driver = second.headers.get('x-db') || '-'
    record(
      `كاش ${path}`,
      first.status === 200 && second.status === 200 && c2 === 'hit',
      `${first.status}/${second.status} cache=${c1}→${c2} db=${driver} ${first.ms}ms→${second.ms}ms`,
    )
  }

  /* 4) امتحان: بدء + تسليم */
  const exams = await api('/api/exams')
  const examList = exams.data?.exams || exams.data?.results || (Array.isArray(exams.data) ? exams.data : [])
  const exam = examList.find((e) => e && e.id)
  record('قائمة الامتحانات', exams.status === 200 && !!exam, `${examList.length} امتحان`)
  if (exam) {
    const start = await api(`/api/exams/${exam.id}/attempts`, { method: 'POST', body: {} })
    const attemptId = start.data?.attemptId
    record('بدء محاولة امتحان', (start.status === 200 || start.status === 201) && !!attemptId, `HTTP ${start.status} ${attemptId || ''}`)
    if (attemptId) {
      const submit = await api(`/api/attempts/${attemptId}/submit`, { method: 'POST', body: {} })
      record('تسليم المحاولة والتصحيح', submit.status === 200, `HTTP ${submit.status} ${JSON.stringify(submit.data).slice(0, 140)}`)
      const attempt = await api(`/api/attempts/${attemptId}`)
      record('قراءة المحاولة بعد التسليم', attempt.status === 200, `HTTP ${attempt.status}`)
    }
  }

  const analytics = await api('/api/analytics/me')
  record('أدائي (analytics/me)', analytics.status === 200, `HTTP ${analytics.status} في ${analytics.ms}ms`)

  /* 5) صورة الملف الشخصي */
  const png = makePng()
  const photo = await api('/api/profile/photo', {
    method: 'POST',
    body: { dataUrl: 'data:image/png;base64,' + png.toString('base64') },
  })
  record('رفع صورة شخصية', photo.status === 200, `HTTP ${photo.status} ${png.length} بايت`)
  const own = await api(`/api/photos/${registeredId}`)
  record('قراءة الصورة', own.status === 200, `HTTP ${own.status}`)

  /* 6) رسالة مساعدة */
  const thread = await api('/api/support/threads', {
    method: 'POST',
    body: { subject: 'فحص تلقائي ' + TAG, body: 'رسالة فحص تلقائي — تتشال بعد كام ثانية.' },
  })
  const threadId = thread.data?.thread?.id
  record('إرسال رسالة مساعدة', thread.status === 200 && !!threadId, `HTTP ${thread.status} ${threadId || ''}`)

  /* 7) مشرف محتوى: إنشاء مباشر في القاعدة (مفيش مسار عام) */
  const h = hashPassword(adminPass)
  const now = new Date().toISOString()
  sql(
    `INSERT INTO users (id, username, name, role, password_hash, password_salt, status, created_at, updated_at)
     VALUES ('${adminId}', '${adminUser}', 'فحص مشرف ${TAG}', 'content_manager', '${h.hash}', '${h.salt}', 'active', '${now}', '${now}')`,
  )
  sql(
    `UPDATE users SET permissions = '["content","questions","exams","students","results","announcements"]' WHERE id = '${adminId}'`,
  )
  cookies.clear()
  const adminLogin = await api('/api/auth/login', { method: 'POST', body: { username: adminUser, password: adminPass } })
  record('تسجيل الدخول (مشرف)', adminLogin.status === 200, `HTTP ${adminLogin.status}`)

  const users = await api('/api/admin/users')
  const rows = users.data?.users || []
  const mine = rows.find((u) => u.username === studentUser)
  record('قائمة الطلاب والحسابات', users.status === 200 && !!mine, `${rows.length} حساب، HTTP ${users.status}`)
  record('صورة الطالب ظاهرة في القائمة', !!mine?.photo, mine?.photo || 'مفيش صورة')

  const overview = await api('/api/admin/overview')
  record('لوحة التحكم (overview)', overview.status === 200, `HTTP ${overview.status} في ${overview.ms}ms`)

  const questions = await api('/api/admin/questions')
  const qCount = (questions.data?.questions || questions.data?.results || []).length
  record('بنك الأسئلة (الاستعلام اللي كان بياكل القراءات)', questions.status === 200, `${qCount} سؤال، ${questions.ms}ms`)

  const threads = await api('/api/support/admin/threads')
  const list = threads.data?.threads || []
  record('صندوق المساعدة (أدمن)', threads.status === 200 && list.some((t) => t.id === threadId), `${list.length} محادثة`)

  if (threadId) {
    const reply = await api(`/api/support/admin/threads/${threadId}/reply`, {
      method: 'POST',
      body: { body: 'ردّ فحص تلقائي.' },
    })
    record('ردّ الأدمن على المساعدة', reply.status === 200, `HTTP ${reply.status}`)
  }

  /* 8) التنظيف */
  if (KEEP) {
    console.log(`\n--keep: الحسابات سايبة. امسحها بـ: node docs/night-check.mjs --cleanup`)
    console.log(`  student id=${studentId} admin id=${adminId}`)
  } else {
    const left = cleanup([registeredId, adminId])
    const clean = Object.values(left).every((v) => Number(v) === 0)
    record('تنظيف الحسابات المؤقتة', clean, JSON.stringify(left))
  }

  const failed = results.filter((r) => !r.ok)
  console.log(`\n${results.length - failed.length}/${results.length} نجحوا`)
  if (failed.length) {
    console.log('فشل: ' + failed.map((f) => f.name).join(' | '))
    process.exit(1)
  }
}

main().catch((err) => {
  console.error('انهار الفحص:', err?.stack || err)
  process.exit(1)
})
