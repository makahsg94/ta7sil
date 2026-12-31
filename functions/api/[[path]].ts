import {
  Ctx,
  Env,
  HttpError,
  bool,
  clearSessionCookie,
  escapeLike,
  fail,
  int,
  json,
  oneOf,
  readJson,
  sameOrigin,
  sessionCookie,
  str,
  uid,
  nowIso,
  clientIp,
  withSecurityHeaders,
  SECURITY_HEADERS,
} from './_lib/http'
import { audit, noteHit, overLimit, sameOriginStrict, trimSessions } from './_lib/security'
import { canAccessSection } from './_lib/permissions'
import {
  createSession,
  destroySession,
  hashPassword,
  logActivity,
  passwordProblem,
  recordLoginAttempt,
  requireUser,
  sessionUser,
  tooManyFailures,
  verifyPassword,
} from './_lib/auth'
import { handleExamRoutes } from './_lib/exams'
import { handleAdminRoutes } from './_lib/admin'
import { handleSupervisorRoutes } from './_lib/supervisors'
import { handleRoomRoutes } from './_lib/rooms'
import { handleAssistantRoutes } from './_lib/assistant'
import { handleSupportRoutes } from './_lib/support'
import { notify } from './_lib/notify'
import { LEADERBOARD_ELIGIBLE_SQL } from './_lib/leaderboard'
import { firstAttemptsSql } from './_lib/scoring'
import { cacheKey, readCache, writeCache } from './_lib/cache'
import { makeDb, dbDriver } from './_lib/db'

type Handler = (ctx: Ctx & { p: Record<string, string> }) => Promise<Response>

const routes: { method: string; parts: string[]; handler: Handler }[] = []

function add(method: string, pattern: string, handler: Handler) {
  routes.push({ method, parts: pattern.split('/').filter(Boolean), handler })
}

function match(method: string, segs: string[]) {
  for (const r of routes) {
    if (r.method !== method) continue
    if (r.parts.length !== segs.length) continue
    const p: Record<string, string> = {}
    let ok = true
    for (let i = 0; i < r.parts.length; i++) {
      const part = r.parts[i]
      if (part.startsWith(':')) p[part.slice(1)] = decodeURIComponent(segs[i])
      else if (part !== segs[i]) {
        ok = false
        break
      }
    }
    if (ok) return { handler: r.handler, p }
  }
  return null
}

async function currentUser(env: Env, req: Request) {
  return sessionUser(env, req)
}

function publicUser(u: any) {
  let permissions: string[] = []
  try {
    permissions = u.permissions ? JSON.parse(u.permissions) : []
  } catch {
    permissions = []
  }
  return {
    id: u.id,
    name: u.name,
    username: u.username,
    role: u.role,
    phone: u.phone ?? null,
    studentCode: u.student_code ?? null,
    hideFromLeaderboard: !!u.hide_from_leaderboard,
    permissions,
    photo: photoUrl(u),
  }
}

function photoUrl(u: any): string | null {
  const ts = u.photo_updated_at
  if (!ts) return null
  const stamp = Date.parse(ts) || 0
  return `/api/photos/${u.id}?v=${stamp}&size=thumb`
}

const USERNAME_RE = /^[a-zA-Z0-9_.]{3,20}$/

function usernameValue(value: any): string {
  const username = str(value, 'اسم المستخدم', { min: 3, max: 20 })
  if (!USERNAME_RE.test(username)) throw new HttpError('اسم المستخدم: 3 إلى 20 حرفًا إنجليزيًا أو أرقام أو _ أو .', 422)
  return username
}

/* ------------------------------------------------------------------ setup */

add('GET', 'setup/status', async ({ env }) => {
  const row: any = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first()
  const total = row?.n || 0
  const adminRow: any = await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'super_admin'").first()
  return json({ needsSetup: total === 0, hasAdmin: (adminRow?.n || 0) > 0 })
})

add('POST', 'setup', async ({ env, req }) => {
  const row: any = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first()
  if ((row?.n || 0) > 0) return fail('تم إعداد المنصة بالفعل', 409)
  const body = await readJson(req)
  const name = str(body.name, 'الاسم', { min: 3, max: 80 })
  const username = usernameValue(body.username)
  const problem = passwordProblem(body.password)
  if (problem) throw new HttpError(problem, 422)
  const { hash, salt } = await hashPassword(body.password)
  const id = uid()
  const ts = nowIso()
  await env.DB.prepare(
    'INSERT INTO users (id, username, name, role, password_hash, password_salt, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(id, username, name, 'super_admin', hash, salt, 'active', ts, ts)
    .run()
  const token = await createSession(env, id, req)
  return json({ ok: true, user: { id, name, username, role: 'super_admin' } }, 201, { 'set-cookie': sessionCookie(token, 7 * 86400) })
})

/* ------------------------------------------------------------------- auth */

add('POST', 'auth/login', async ({ env, req }) => {
  const ip = clientIp(req)
  if (await tooManyFailures(env, ip)) return fail('محاولات دخول كثيرة. جرّب بعد 10 دقائق.', 429)
  const body = await readJson(req)
  const username = str(body.username, 'اسم المستخدم', { min: 3, max: 20 })
  const password = typeof body.password === 'string' ? body.password : ''
  if (!password) throw new HttpError('كلمة المرور مطلوبة', 422)
  const accountKey = `login:${username.toLowerCase()}`
  if (await overLimit(env, accountKey, 10, 5)) return fail('محاولات كثيرة على هذا الحساب. جرّب بعد 10 دقائق.', 429)
  const user: any = await env.DB.prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE LIMIT 1').bind(username).first()
  const ok = user ? await verifyPassword(password, user.password_hash, user.password_salt) : false
  if (!ok) {
    /* المحاولات الفاشلة بس هي اللي بتتسجل: عدّاد الحماية بيقرا الفشل،
       وصف لكل دخول ناجح كان بياكل كتابة كاملة من ميزانية الدخول. */
    await noteHit(env, accountKey)
    await recordLoginAttempt(env, username, ip, false)
    return fail('اسم المستخدم أو كلمة المرور غير صحيحة', 401)
  }
  if (!user) return fail('اسم المستخدم أو كلمة المرور غير صحيحة', 401)
  if (user.status !== 'active') return fail('هذا الحساب موقوف. تواصل مع إدارة المنصة.', 403)
  /* آخر دخول بيتحدّث كل ٥ دقايق على الأكثر بدل كل دخول — الرقم بيبقى مفيد
     وبنوفّر كتابة كاملة في المسار الحرج. */
  const lastSeen = user.last_login_at ? new Date(user.last_login_at).getTime() : 0
  if (!lastSeen || Date.now() - lastSeen > 5 * 60_000) {
    await env.DB.prepare('UPDATE users SET last_login_at = ? WHERE id = ?').bind(nowIso(), user.id).run()
  }
  /* إنشاء الجلسة هو الكتابة الوحيدة اللي الطلب بيستناها. */
  const token = await createSession(env, user.id, req)
  /* تنضيف الجلسات القديمة مش لازم يحصل مع كل دخول. */
  if (Math.random() < 0.1) await trimSessions(env, user.id)
  return json({ ok: true, user: publicUser(user) }, 200, { 'set-cookie': sessionCookie(token, 7 * 86400) })
})

add('POST', 'auth/register', async ({ env, req }) => {
  const ip = clientIp(req)
  const recent: any = await env.DB.prepare('SELECT COUNT(*) AS n FROM users WHERE created_at > ?').bind(new Date(Date.now() - 3600_000).toISOString()).first()
  if ((recent?.n || 0) > 200) return fail('التسجيل مزدحم حاليًا، جرّب بعد قليل.', 429)
  if (await overLimit(env, `register:${ip}`, 60, 5)) return fail('محاولات تسجيل كثيرة من هذا الجهاز. جرّب بعد ساعة.', 429)
  await noteHit(env, `register:${ip}`)
  const body = await readJson(req)
  const name = str(body.name, 'الاسم', { min: 3, max: 80 })
  const username = usernameValue(body.username)
  const problem = passwordProblem(body.password)
  if (problem) throw new HttpError(problem, 422)
  const exists: any = await env.DB.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE').bind(username).first()
  if (exists) return fail('اسم المستخدم ده محجوز. جرّب اسم تاني.', 409)
  const { hash, salt } = await hashPassword(body.password)
  const id = uid()
  const ts = nowIso()
  await env.DB.prepare(
    'INSERT INTO users (id, username, name, role, password_hash, password_salt, status, phone, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(id, username, name, 'student', hash, salt, 'active', str(body.phone, 'الهاتف', { optional: true, max: 30 }), ts, ts)
    .run()
  const token = await createSession(env, id, req)
  await logActivity(env, id, 'account_created', { label: 'إنشاء حساب' })
  return json({ ok: true, user: { id, name, username, role: 'student' } }, 201, { 'set-cookie': sessionCookie(token, 7 * 86400) })
})

add('POST', 'auth/logout', async ({ env, req }) => {
  await destroySession(env, req)
  return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie() })
})

add('GET', 'auth/me', async (ctx) => {
  const user = requireUser(ctx)
  return json({ user: publicUser(user) })
})

/* نداء واحد بيجاوب على تلات أسئلة: مين الطالب، عنده كام إشعار جديد، والمنصة
   محتاجة إعداد ولا لأ — بدل تلات رحلات منفصلة في كل صفحة. */
add('GET', 'bootstrap', async (ctx) => {
  const user = requireUser(ctx)
  const row: any = await ctx.env.DB.prepare(
    `SELECT
       (SELECT COUNT(*) FROM users) AS users_total,
       (SELECT COUNT(*) FROM users WHERE role = 'super_admin') AS admin_total,
       (SELECT COUNT(*) FROM notifications n
          LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = ?
         WHERE (n.user_id IS NULL OR n.user_id = ?) AND r.notification_id IS NULL) AS unread`,
  )
    .bind(user.id, user.id)
    .first()
  return json({
    user: publicUser(user),
    unread: Number(row?.unread || 0),
    needsSetup: Number(row?.users_total || 0) === 0,
    hasAdmin: Number(row?.admin_total || 0) > 0,
  })
})

add('POST', 'auth/password-request', async ({ env, req }) => {
  const reqIp = clientIp(req)
  if (await overLimit(env, `pwreq:${reqIp}`, 60, 5)) return fail('محاولات كثيرة من هذا الجهاز. جرّب بعد ساعة.', 429)
  await noteHit(env, `pwreq:${reqIp}`)
  const body = await readJson(req)
  const username = str(body.username, 'اسم المستخدم', { min: 3, max: 20 })
  const user: any = await env.DB.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE').bind(username).first()
  if (user) {
    await env.DB.prepare('INSERT INTO password_requests (id, user_id, status, created_at) VALUES (?, ?, ?, ?)')
      .bind(uid(), user.id, 'pending', nowIso())
      .run()
  }
  return json({ ok: true })
})

/* ---------------------------------------------------------------- profile */

add('PATCH', 'profile', async (ctx) => {
  const user = requireUser(ctx)
  const body = await readJson(ctx.req)
  const name = str(body.name ?? user.name, 'الاسم', { min: 3, max: 80 })
  const phoneRaw = str(body.phone ?? '', 'الهاتف', { optional: true, max: 30 })
  if (phoneRaw && !/^\+?[0-9][0-9\s-]{7,19}$/.test(phoneRaw)) {
    throw new HttpError('رقم الهاتف لازم يكون أرقام فقط (٨ أرقام على الأقل)، وممكن يبدأ بـ +', 422)
  }
  const phone = phoneRaw
  let username = user.username
  if (body.username !== undefined && String(body.username).trim().toLowerCase() !== String(user.username).toLowerCase()) {
    username = usernameValue(body.username)
    const clash: any = await ctx.env.DB.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE AND id != ?').bind(username, user.id).first()
    if (clash) return fail('اسم المستخدم ده محجوز. جرّب اسم تاني.', 409)
  }
  const hide = bool(body.hideFromLeaderboard, false) ? 1 : 0
  await ctx.env.DB.prepare('UPDATE users SET name = ?, username = ?, phone = ?, hide_from_leaderboard = ?, updated_at = ? WHERE id = ?')
    .bind(name, username, phone || null, hide, nowIso(), user.id)
    .run()
  return json({ ok: true, username, hideFromLeaderboard: !!hide })
})

/* -------------------------------------------------------- profile photo */

const PHOTO_MAX_BYTES = 400 * 1024
const PHOTO_TYPES: Record<string, string> = {
  'image/png': 'image/png',
  'image/jpeg': 'image/jpeg',
  'image/jpg': 'image/jpeg',
  'image/webp': 'image/webp',
}

add('POST', 'profile/photo', async (ctx) => {
  const user = requireUser(ctx)
  const body = await readJson(ctx.req)
  const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : ''
  const match = /^data:([a-z/+.-]+);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl)
  if (!match) throw new HttpError('ارفع صورة بصيغة PNG أو JPG أو WebP', 422)
  const mime = PHOTO_TYPES[match[1].toLowerCase()]
  if (!mime) throw new HttpError('صيغة الصورة غير مدعومة (PNG أو JPG أو WebP)', 422)
  let bytes: Uint8Array
  try {
    const bin = atob(match[2])
    bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  } catch {
    throw new HttpError('الصورة غير صالحة', 422)
  }
  if (bytes.byteLength < 512) throw new HttpError('الصورة صغيرة جدًا أو غير صالحة', 422)
  if (bytes.byteLength > PHOTO_MAX_BYTES) throw new HttpError('الصورة كبيرة جدًا — أقصى حجم 400 كيلوبايت', 413)
  /* الصورة المصغّرة اختيارية: لو المتصفح جهّزها بنخزنها، ولو لأ القوائم
     بتكمل بالصورة الأصلية زي الأول */
  let thumb: { mime: string; bytes: Uint8Array } | null = null
  const thumbUrl = typeof body.thumbDataUrl === 'string' ? body.thumbDataUrl : ''
  const thumbMatch = /^data:([a-z/+.-]+);base64,([A-Za-z0-9+/=]+)$/i.exec(thumbUrl)
  if (thumbMatch && PHOTO_TYPES[thumbMatch[1].toLowerCase()]) {
    try {
      const bin = atob(thumbMatch[2])
      const buf = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i)
      if (buf.byteLength >= 64 && buf.byteLength <= 96 * 1024) thumb = { mime: PHOTO_TYPES[thumbMatch[1].toLowerCase()], bytes: buf }
    } catch {
      thumb = null
    }
  }
  const ts = nowIso()
  await ctx.env.DB.prepare(
    `INSERT INTO user_photos (user_id, mime, bytes, byte_size, thumb_mime, thumb_bytes, thumb_size, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET mime = excluded.mime, bytes = excluded.bytes, byte_size = excluded.byte_size,
       thumb_mime = excluded.thumb_mime, thumb_bytes = excluded.thumb_bytes, thumb_size = excluded.thumb_size, updated_at = excluded.updated_at`,
  )
    .bind(user.id, mime, bytes, bytes.byteLength, thumb?.mime ?? null, thumb?.bytes ?? null, thumb?.bytes.byteLength ?? null, ts)
    .run()
  return json({ ok: true, photo: `/api/photos/${user.id}?v=${Date.parse(ts)}`, updatedAt: ts })
})

add('DELETE', 'profile/photo', async (ctx) => {
  const user = requireUser(ctx)
  await ctx.env.DB.prepare('DELETE FROM user_photos WHERE user_id = ?').bind(user.id).run()
  return json({ ok: true })
})

add('GET', 'photos/:id', async (ctx) => {
  requireUser(ctx)
  const row: any = await ctx.env.DB.prepare('SELECT mime, bytes, byte_size, thumb_mime, thumb_bytes FROM user_photos WHERE user_id = ?').bind(ctx.p.id).first()
  if (!row || !row.bytes) return fail('مفيش صورة لهذا الحساب', 404)
  const wantThumb = ctx.query.get('size') === 'thumb'
  const useThumb = wantThumb && row.thumb_bytes
  const raw = useThumb ? row.thumb_bytes : row.bytes
  const bytes = raw instanceof ArrayBuffer ? new Uint8Array(raw) : new Uint8Array(raw)
  return new Response(bytes, {
    headers: {
      ...SECURITY_HEADERS,
      'content-type': (useThumb ? row.thumb_mime : row.mime) || 'image/jpeg',
      'content-length': String(bytes.byteLength),
      'cache-control': 'private, max-age=300',
    },
  })
})

add('POST', 'profile/password', async (ctx) => {
  const user = requireUser(ctx)
  const body = await readJson(ctx.req)
  const row: any = await ctx.env.DB.prepare('SELECT password_hash, password_salt FROM users WHERE id = ?').bind(user.id).first()
  const ok = await verifyPassword(String(body.current || ''), row.password_hash, row.password_salt)
  if (!ok) return fail('كلمة المرور الحالية غير صحيحة', 400)
  const problem = passwordProblem(body.next)
  if (problem) throw new HttpError(problem, 422)
  const { hash, salt } = await hashPassword(body.next)
  await ctx.env.DB.prepare('UPDATE users SET password_hash = ?, password_salt = ?, updated_at = ? WHERE id = ?').bind(hash, salt, nowIso(), user.id).run()
  await ctx.env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id).run()
  return json({ ok: true }, 200, { 'set-cookie': clearSessionCookie() })
})

/* -------------------------------------------------------------- dashboard */

add('GET', 'dashboard', async (ctx) => {
  const user = requireUser(ctx)
  const env = ctx.env
  const currentSemester: any = await env.DB.prepare(
    `SELECT s.id, s.name, s.term, y.name AS year_name FROM semesters s JOIN academic_years y ON y.id = s.year_id
      WHERE s.is_current = 1 LIMIT 1`,
  ).first()

  const subjectsQ: any = await env.DB.prepare(
    `SELECT sub.id, sub.name, sub.name_en, sub.code, sub.description, sub.semester_id,
            (SELECT COUNT(*) FROM chapters c WHERE c.subject_id = sub.id AND c.status = 'published') AS chapters,
            (SELECT COUNT(*) FROM resources r WHERE r.subject_id = sub.id AND r.status = 'published') AS resources,
            (SELECT COUNT(*) FROM exams e WHERE e.subject_id = sub.id AND e.status = 'published') AS exams,
            (SELECT COUNT(*) FROM attempts a JOIN exams e2 ON e2.id = a.exam_id
               WHERE e2.subject_id = sub.id AND a.user_id = ? AND a.status != 'in_progress') AS attempts
       FROM subjects sub
      WHERE sub.status = 'published'
      ORDER BY sub.position, sub.name`,
  )
    .bind(user.id)
    .all()

  const upcoming: any = await env.DB.prepare(
    `SELECT e.id, e.title, e.duration_minutes, e.mode, sub.name AS subject_name, sub.id AS subject_id,
            (SELECT COUNT(*) FROM exam_questions eq WHERE eq.exam_id = e.id) AS question_count,
            (SELECT COUNT(*) FROM attempts a WHERE a.exam_id = e.id AND a.user_id = ? AND a.status != 'in_progress') AS taken
       FROM exams e JOIN subjects sub ON sub.id = e.subject_id
      WHERE e.status = 'published' AND sub.status = 'published'
      ORDER BY e.created_at DESC LIMIT 6`,
  )
    .bind(user.id)
    .all()

  const stats: any = await env.DB.prepare(
    `SELECT COUNT(*) AS attempts, COALESCE(AVG(percent), 0) AS avg_percent,
            COALESCE(SUM(CASE WHEN passed = 1 THEN 1 ELSE 0 END), 0) AS passed
       FROM (${firstAttemptsSql()}) WHERE rn = 1`,
  )
    .bind(user.id)
    .first()

  const activity: any = await env.DB.prepare(
    `SELECT a.kind, a.label, a.created_at, a.subject_id, sub.name AS subject_name
       FROM activity a LEFT JOIN subjects sub ON sub.id = a.subject_id
      WHERE a.user_id = ? ORDER BY a.created_at DESC LIMIT 8`,
  )
    .bind(user.id)
    .all()

  const recentResources: any = await env.DB.prepare(
    `SELECT r.id, r.title, r.kind, r.created_at, sub.name AS subject_name, sub.id AS subject_id
       FROM resources r JOIN subjects sub ON sub.id = r.subject_id
      WHERE r.status = 'published' AND sub.status = 'published'
      ORDER BY r.created_at DESC LIMIT 5`,
  ).all()

  const openedResources: any = await env.DB.prepare(
    `SELECT r.id, r.title, r.kind, MAX(a.created_at) AS opened_at, sub.name AS subject_name, sub.id AS subject_id
       FROM activity a JOIN resources r ON r.id = a.resource_id JOIN subjects sub ON sub.id = r.subject_id
      WHERE a.user_id = ? AND a.kind = 'open_resource' AND r.status = 'published'
      GROUP BY r.id ORDER BY opened_at DESC LIMIT 4`,
  )
    .bind(user.id)
    .all()

  const weakChapters: any = await env.DB.prepare(
    `SELECT c.id, c.title, sub.name AS subject_name, COUNT(aa.id) AS answered,
            AVG(CASE WHEN aa.is_correct = 1 THEN 100 ELSE 0 END) AS accuracy
       FROM answers aa JOIN attempts at ON at.id = aa.attempt_id
       JOIN questions q ON q.id = aa.question_id
       JOIN chapters c ON c.id = q.chapter_id
       JOIN subjects sub ON sub.id = q.subject_id
      WHERE at.user_id = ? AND at.status != 'in_progress' AND aa.is_correct IS NOT NULL
      GROUP BY c.id HAVING answered >= 2 ORDER BY accuracy ASC LIMIT 3`,
  )
    .bind(user.id)
    .all()

  let suggested: any[] = []
  const weakIds = (weakChapters.results || []).map((row: any) => row.id)
  if (weakIds.length) {
    const placeholders = weakIds.map(() => '?').join(',')
    const rows: any = await env.DB.prepare(
      `SELECT r.id, r.title, r.kind, c.title AS chapter_title, sub.name AS subject_name, sub.id AS subject_id
         FROM resources r JOIN chapters c ON c.id = r.chapter_id JOIN subjects sub ON sub.id = r.subject_id
        WHERE r.status = 'published' AND r.chapter_id IN (${placeholders}) ORDER BY r.created_at DESC LIMIT 4`,
    )
      .bind(...weakIds)
      .all()
    suggested = rows.results || []
  }

  const announcements: any = await env.DB.prepare(
    `SELECT id, title, body, published_at FROM announcements WHERE status = 'published' AND audience IN ('all','students')
      ORDER BY published_at DESC LIMIT 3`,
  ).all()

  const progressRow: any = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM resources r JOIN subjects sub2 ON sub2.id = r.subject_id WHERE r.status='published' AND sub2.status='published') AS total,
            (SELECT COUNT(*) FROM progress p JOIN resources r2 ON r2.id = p.resource_id WHERE p.user_id = ? AND p.state='done') AS done`,
  )
    .bind(user.id)
    .first()

  const bankRow: any = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM questions q JOIN subjects s2 ON s2.id = q.subject_id
              WHERE q.status = 'published' AND s2.status = 'published') AS total,
            (SELECT COUNT(DISTINCT aa.question_id) FROM answers aa JOIN attempts at ON at.id = aa.attempt_id
              WHERE at.user_id = ?) AS seen`,
  )
    .bind(user.id)
    .first()

  const bySubject: any = await env.DB.prepare(
    `SELECT sub.id, sub.name, COUNT(a.id) AS attempts, COALESCE(AVG(a.percent), 0) AS avg_percent
       FROM (${firstAttemptsSql()}) a JOIN exams e ON e.id = a.exam_id JOIN subjects sub ON sub.id = e.subject_id
      WHERE a.rn = 1
      GROUP BY sub.id, sub.name ORDER BY attempts DESC LIMIT 6`,
  )
    .bind(user.id)
    .all()

  /* -------- خريطة الإتقان: نسب المواد، أقوى/أضعف المواضيع، اتجاه آخر ٧ أيام -------- */
  const masterySubjects: any = await env.DB.prepare(
    `SELECT sub.id, sub.name, COUNT(aa.id) AS answered,
            COALESCE(AVG(CASE WHEN aa.is_correct = 1 THEN 100 ELSE 0 END), 0) AS accuracy,
            COUNT(DISTINCT at.id) AS quizzes
       FROM answers aa
       JOIN attempts at ON at.id = aa.attempt_id AND at.user_id = ? AND at.status != 'in_progress'
       JOIN questions q ON q.id = aa.question_id
       JOIN subjects sub ON sub.id = q.subject_id
      WHERE aa.is_correct IS NOT NULL
      GROUP BY sub.id, sub.name`,
  )
    .bind(user.id)
    .all()

  /* «أكمل من حيث وقفت» — آخر المحاضرات اللي الطالب فتحها فعليًا، من chapter_progress */
  const continueRows: any = await env.DB.prepare(
    `SELECT cp.chapter_id, cp.sections_done, cp.updated_at, c.title, c.content,
            sub.id AS subject_id, sub.name AS subject_name
       FROM chapter_progress cp
       JOIN chapters c ON c.id = cp.chapter_id AND c.status = 'published'
       JOIN subjects sub ON sub.id = c.subject_id AND sub.status = 'published'
      WHERE cp.user_id = ?
      ORDER BY cp.updated_at DESC
      LIMIT 4`,
  )
    .bind(user.id)
    .all()

  const masteryTopics: any = await env.DB.prepare(
    `SELECT c.id, c.title, sub.id AS subject_id, sub.name AS subject_name,
            COUNT(aa.id) AS answered,
            COALESCE(AVG(CASE WHEN aa.is_correct = 1 THEN 100 ELSE 0 END), 0) AS accuracy
       FROM answers aa
       JOIN attempts at ON at.id = aa.attempt_id AND at.user_id = ? AND at.status != 'in_progress'
       JOIN questions q ON q.id = aa.question_id
       JOIN chapters c ON c.id = q.chapter_id
       JOIN subjects sub ON sub.id = q.subject_id
      WHERE aa.is_correct IS NOT NULL
      GROUP BY c.id, c.title, sub.id, sub.name
      HAVING answered >= 2`,
  )
    .bind(user.id)
    .all()

  const trendRows: any = await env.DB.prepare(
    `SELECT date(submitted_at) AS day, COUNT(*) AS attempts, COALESCE(AVG(percent), 0) AS avg_percent
       FROM attempts
      WHERE user_id = ? AND status != 'in_progress' AND submitted_at IS NOT NULL
        AND date(submitted_at) >= date('now', '-7 days')
      GROUP BY day ORDER BY day`,
  )
    .bind(user.id)
    .all()

  /* كل رقم في استعلام مستقل: قبل كده كان في JOIN على answers بيضاعف
     صفوف المحاولة بعدد إجاباتها، فدقايق المذاكرة كانت بتتضرب في عدد الأسئلة.
     وكمان الوقت بيتحسب سقف بمدة الامتحان نفسها، عشان محاولة اتسابت مفتوحة
     يوم كامل ما تتحسبش ١٧ ساعة مذاكرة. */
  const masteryTotals: any = await env.DB.prepare(
    `SELECT
       (SELECT COUNT(*) FROM attempts at
         WHERE at.user_id = ? AND at.status != 'in_progress' AND at.submitted_at IS NOT NULL) AS quizzes,
       (SELECT COALESCE(SUM(
                 CASE WHEN at.submitted_at IS NOT NULL
                   THEN MAX(0, MIN((julianday(at.submitted_at) - julianday(at.started_at)) * 1440,
                            MIN(COALESCE(NULLIF(e.duration_minutes, 0),
                                         (SELECT MAX(duration_minutes) FROM exams WHERE duration_minutes > 0),
                                         180), 240)))
                   ELSE 0 END), 0)
          FROM attempts at LEFT JOIN exams e ON e.id = at.exam_id
         WHERE at.user_id = ? AND at.status != 'in_progress' AND at.submitted_at IS NOT NULL) AS minutes,
       (SELECT COALESCE(AVG(CASE WHEN aa.is_correct IS NOT NULL
                   THEN (CASE WHEN aa.is_correct = 1 THEN 100 ELSE 0 END) END), 0)
          FROM answers aa JOIN attempts at ON at.id = aa.attempt_id
         WHERE at.user_id = ? AND at.status != 'in_progress' AND at.submitted_at IS NOT NULL) AS accuracy`,
  )
    .bind(user.id, user.id, user.id)
    .first()

  const activeDays: any = await env.DB.prepare(
    `SELECT DISTINCT date(created_at) AS day FROM activity WHERE user_id = ? ORDER BY day DESC LIMIT 60`,
  )
    .bind(user.id)
    .all()

  /* سلسلة الأيام المتتابعة اللي فيها نشاط، من غير ما نعدّ الأيام الفاضية */
  let streak = 0
  {
    const days = new Set((activeDays.results || []).map((r: any) => String(r.day)))
    const cursor = new Date()
    const key = (d: Date) => d.toISOString().slice(0, 10)
    if (!days.has(key(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1)
    while (days.has(key(cursor))) {
      streak++
      cursor.setUTCDate(cursor.getUTCDate() - 1)
    }
  }

  return json({
    user: publicUser(user),
    semester: currentSemester || null,
    subjects: subjectsQ.results || [],
    upcoming: upcoming.results || [],
    stats: {
      attempts: stats?.attempts || 0,
      avgPercent: Math.round((stats?.avg_percent || 0) * 10) / 10,
      passed: stats?.passed || 0,
    },
    bank: { total: bankRow?.total || 0, seen: bankRow?.seen || 0 },
    activity: activity.results || [],
    recentResources: recentResources.results || [],
    openedResources: openedResources.results || [],
    studyProgress: {
      total: progressRow?.total || 0,
      done: progressRow?.done || 0,
      percent: progressRow?.total ? Math.round(((progressRow?.done || 0) / progressRow.total) * 100) : 0,
    },
    weakChapters: weakChapters.results || [],
    suggested,
    announcements: announcements.results || [],
    performance: bySubject.results || [],
    continueLearning: (continueRows.results || []).map((row: any) => {
      const total = Math.max(((row.content || '').match(/^##\s+/gm) || []).length, 1)
      let done = 0
      try {
        done = (JSON.parse(row.sections_done || '[]') || []).length
      } catch {
        done = 0
      }
      done = Math.min(done, total)
      return {
        chapterId: row.chapter_id,
        title: row.title,
        subjectId: row.subject_id,
        subjectName: row.subject_name,
        done,
        total,
        percent: Math.round((done / total) * 100),
        updatedAt: row.updated_at,
      }
    }),
    mastery: {
      subjects: (masterySubjects.results || []).map((row: any) => ({
        id: row.id,
        name: row.name,
        percent: Math.round(Number(row.accuracy || 0)),
        answered: Number(row.answered || 0),
        quizzes: Number(row.quizzes || 0),
      })),
      topics: (masteryTopics.results || []).map((row: any) => ({
        id: row.id,
        title: row.title,
        subjectId: row.subject_id,
        subjectName: row.subject_name,
        answered: Number(row.answered || 0),
        percent: Math.round(Number(row.accuracy || 0)),
      })),
      trend: (trendRows.results || []).map((row: any) => ({
        day: row.day,
        attempts: Number(row.attempts || 0),
        percent: Math.round(Number(row.avg_percent || 0)),
      })),
      quizzes: Number(masteryTotals?.quizzes || 0),
      minutes: Math.round(Number(masteryTotals?.minutes || 0)),
      accuracy: Math.round(Number(masteryTotals?.accuracy || 0)),
      streak,
    },
  })
})

/* --------------------------------------------------------------- subjects */

add('GET', 'subjects', async (ctx) => {
  const user = requireUser(ctx)
  const q = (ctx.query.get('q') || '').trim()
  const sem = ctx.query.get('semester') || ''
  const params: any[] = []
  let sql = `SELECT sub.id, sub.name, sub.name_en, sub.code, sub.description, sub.semester_id,
                    sem.name AS semester_name, y.name AS year_name,
                    (SELECT COUNT(*) FROM chapters c WHERE c.subject_id = sub.id AND c.status='published') AS chapters,
                    (SELECT COUNT(*) FROM resources r WHERE r.subject_id = sub.id AND r.status='published') AS resources,
                    (SELECT COUNT(*) FROM exams e WHERE e.subject_id = sub.id AND e.status='published') AS exams
               FROM subjects sub
               LEFT JOIN semesters sem ON sem.id = sub.semester_id
               LEFT JOIN academic_years y ON y.id = sem.year_id
              WHERE sub.status = 'published'`
  if (sem) {
    sql += ' AND sub.semester_id = ?'
    params.push(sem)
  }
  if (q) {
    sql += " AND (sub.name LIKE ? ESCAPE '\\' OR sub.name_en LIKE ? ESCAPE '\\' OR sub.code LIKE ? ESCAPE '\\')"
    const like = `%${escapeLike(q)}%`
    params.push(like, like, like)
  }
  sql += ' ORDER BY y.position, sem.position, sub.position, sub.name'
  const rows: any = await ctx.env.DB.prepare(sql).bind(...params).all()
  const semesters: any = await ctx.env.DB.prepare(
    `SELECT sem.id, sem.name, y.name AS year_name FROM semesters sem JOIN academic_years y ON y.id = sem.year_id
      WHERE sem.status='active' ORDER BY y.position, sem.position`,
  ).all()
  return json({ subjects: rows.results || [], semesters: semesters.results || [], me: publicUser(user) })
})

add('GET', 'subjects/:id', async (ctx) => {
  const user = requireUser(ctx)
  const env = ctx.env
  const subject: any = await env.DB.prepare(
    `SELECT sub.*, sem.name AS semester_name, y.name AS year_name FROM subjects sub
       LEFT JOIN semesters sem ON sem.id = sub.semester_id
       LEFT JOIN academic_years y ON y.id = sem.year_id
      WHERE sub.id = ? AND sub.status = 'published'`,
  )
    .bind(ctx.p.id)
    .first()
  if (!subject) return fail('المادة غير موجودة', 404)
  const chapters: any = await env.DB.prepare(
    `SELECT c.id, c.title, c.summary, c.position, c.source_note,
            (SELECT COUNT(*) FROM resources r WHERE r.chapter_id = c.id AND r.status='published') AS resources,
            (SELECT COUNT(*) FROM resources r2 JOIN progress p ON p.resource_id = r2.id AND p.user_id = ? AND p.state='done'
              WHERE r2.chapter_id = c.id AND r2.status='published') AS done,
            (SELECT COUNT(*) FROM questions q WHERE q.chapter_id = c.id AND q.status='published') AS questions
       FROM chapters c WHERE c.subject_id = ? AND c.status='published' ORDER BY c.position, c.title`,
  )
    .bind(user.id, subject.id)
    .all()
  const resources: any = await env.DB.prepare(
    `SELECT r.id, r.title, r.kind, r.description, r.chapter_id, r.source_attribution, r.created_at, c.title AS chapter_title,
            CASE WHEN p.state = 'done' THEN 1 ELSE 0 END AS done
       FROM resources r LEFT JOIN chapters c ON c.id = r.chapter_id
       LEFT JOIN progress p ON p.resource_id = r.id AND p.user_id = ?
      WHERE r.subject_id = ? AND r.status='published' ORDER BY r.position, r.created_at`,
  )
    .bind(user.id, subject.id)
    .all()
  const doneCount = (resources.results || []).filter((r: any) => r.done).length
  const exams: any = await env.DB.prepare(
    `SELECT e.id, e.title, e.mode, e.duration_minutes, e.pass_score,
            (SELECT COUNT(*) FROM exam_questions eq WHERE eq.exam_id = e.id) AS question_count,
            (SELECT COUNT(*) FROM attempts a WHERE a.exam_id = e.id AND a.user_id = ? AND a.status != 'in_progress') AS attempts,
            (SELECT a.percent FROM attempts a WHERE a.exam_id = e.id AND a.user_id = ? AND a.status != 'in_progress' ORDER BY COALESCE(a.submitted_at, a.started_at) ASC, a.id ASC LIMIT 1) AS record_percent
       FROM exams e WHERE e.subject_id = ? AND e.status='published' ORDER BY e.created_at DESC`,
  )
    .bind(user.id, user.id, subject.id)
    .all()
  await logActivity(env, user.id, 'view_subject', { subjectId: subject.id, label: subject.name })
  return json({
    subject,
    chapters: chapters.results || [],
    resources: resources.results || [],
    exams: exams.results || [],
    progress: {
      totalResources: (resources.results || []).length,
      doneResources: doneCount,
      percent: (resources.results || []).length ? Math.round((doneCount / (resources.results || []).length) * 100) : 0,
    },
  })
})

add('GET', 'subjects/:id/revision', async (ctx) => {
  const user = requireUser(ctx)
  const env = ctx.env
  const subject: any = await env.DB.prepare(
    `SELECT sub.id, sub.name, sub.code, sub.revision_json, sem.name AS semester_name, y.name AS year_name
       FROM subjects sub
       LEFT JOIN semesters sem ON sem.id = sub.semester_id
       LEFT JOIN academic_years y ON y.id = sem.year_id
      WHERE sub.id = ? AND sub.status='published'`,
  )
    .bind(ctx.p.id)
    .first()
  if (!subject) return fail('المادة غير موجودة', 404)

  const chapters: any = await env.DB.prepare(
    `SELECT id, title, summary, position, glossary_json FROM chapters
      WHERE subject_id = ? AND status='published' ORDER BY position, title`,
  )
    .bind(subject.id)
    .all()

  const bankRows: any = await env.DB.prepare(
    `SELECT qu.id, qu.topic, qu.source, qu.text, qu.type,
            (SELECT o.text FROM question_options o WHERE o.question_id = qu.id AND o.is_correct = 1 LIMIT 1) AS answer
       FROM questions qu
      WHERE qu.subject_id = ? AND qu.objective = 'مراجعة' AND qu.status='published' ORDER BY qu.id`,
  )
    .bind(subject.id)
    .all()

  const exams: any = await env.DB.prepare(
    `SELECT e.id, e.title, e.description, e.mode, e.duration_minutes, e.pass_score,
            (SELECT COUNT(*) FROM exam_questions eq WHERE eq.exam_id = e.id) AS question_count,
            (SELECT COUNT(*) FROM attempts a WHERE a.exam_id = e.id AND a.user_id = ? AND a.status != 'in_progress') AS attempts,
            (SELECT a.percent FROM attempts a WHERE a.exam_id = e.id AND a.user_id = ? AND a.status != 'in_progress' ORDER BY COALESCE(a.submitted_at, a.started_at) ASC, a.id ASC LIMIT 1) AS record_percent
       FROM exams e WHERE e.subject_id = ? AND e.status='published'
      ORDER BY CASE e.mode WHEN 'exam' THEN 0 WHEN 'practice' THEN 1 ELSE 2 END, e.title`,
  )
    .bind(user.id, user.id, subject.id)
    .all()

  let revision: any = null
  try {
    revision = subject.revision_json ? JSON.parse(subject.revision_json) : null
  } catch {
    revision = null
  }
  delete subject.revision_json

  const chapterList = (chapters.results || []) as any[]
  const byId = new Map(chapterList.map((c) => [c.id, c]))
  const definitions: any[] = []
  for (const c of chapterList) {
    let terms: any[] = []
    try {
      terms = c.glossary_json ? JSON.parse(c.glossary_json) : []
    } catch {
      terms = []
    }
    for (const t of terms) definitions.push({ chapter_id: c.id, chapter_title: c.title, term: t.term, def: t.def })
  }

  const bankGroups: any[] = []
  for (const row of (bankRows.results || []) as any[]) {
    let group = bankGroups.find((g) => g.topic === row.topic)
    if (!group) {
      group = { topic: row.topic, source: row.source, items: [] }
      bankGroups.push(group)
    }
    group.items.push({ id: row.id, text: row.text, type: row.type, answer: row.answer || 'صحيحة' })
  }

  const parts = ((revision?.parts || []) as any[]).map((part) => ({
    title: part.title,
    subtitle: part.subtitle,
    chapters: (part.chapters || []).map((id: string) => byId.get(id)).filter(Boolean),
  }))

  await logActivity(env, user.id, 'view_subject', { subjectId: subject.id, label: `مراجعة ${subject.name}` })
  return json({
    subject,
    revision: revision ? { intro: revision.intro, finalNotes: revision.final_notes || [], sourceNote: revision.source_note } : null,
    parts,
    chapters: chapterList.map((c) => ({ id: c.id, title: c.title, summary: c.summary, position: c.position })),
    definitions,
    bank: bankGroups,
    exams: exams.results || [],
  })
})

add('GET', 'exams/:id/solutions', async (ctx) => {
  requireUser(ctx)
  const exam: any = await ctx.env.DB.prepare(`SELECT id, title, mode FROM exams WHERE id = ? AND status='published'`)
    .bind(ctx.p.id)
    .first()
  if (!exam) return fail('الامتحان غير موجود', 404)
  if (exam.mode === 'exam') return fail('الحل والشرح متاح للامتحانات التدريبية فقط', 403)
  const rows: any = await ctx.env.DB.prepare(
    `SELECT eq.position, qu.id, qu.text, qu.type, qu.explanation, qu.source, c.title AS chapter_title
       FROM exam_questions eq JOIN questions qu ON qu.id = eq.question_id
       LEFT JOIN chapters c ON c.id = qu.chapter_id
      WHERE eq.exam_id = ? ORDER BY eq.position`,
  )
    .bind(exam.id)
    .all()
  const options: any = await ctx.env.DB.prepare(
    `SELECT o.question_id, o.position, o.text, o.is_correct FROM question_options o
       JOIN exam_questions eq ON eq.question_id = o.question_id
      WHERE eq.exam_id = ? ORDER BY o.position`,
  )
    .bind(exam.id)
    .all()
  const byQuestion = new Map<string, any[]>()
  for (const o of (options.results || []) as any[]) {
    const list = byQuestion.get(o.question_id) || []
    list.push({ text: o.text, is_correct: !!o.is_correct })
    byQuestion.set(o.question_id, list)
  }
  return json({
    exam,
    questions: ((rows.results || []) as any[]).map((r) => ({ ...r, options: byQuestion.get(r.id) || [] })),
  })
})

/* ------------------------------------------------- مساعد المحاضرة (AI) */

/**
 * إجابة على سؤال الطالب من نص المحاضرة نفسه.
 * - السياق بيتاخد من محتوى الفصل المنشور، مش من أي حاجة تانية.
 * - لو الإجابة مش في المحاضرة، المساعد يقول كده بدل ما يخترع.
 * - الحصة المجانية اليومية بتخلص، فبنعدّ الأسئلة لكل طالب وبنرجع رسالة واضحة.
 */
add('POST', 'chapters/:id/ask', async (ctx) => {
  const user = requireUser(ctx)
  const id = ctx.params[1]
  const body: any = await ctx.req.json().catch(() => ({}))
  const question = String(body?.question || '').trim()
  if (question.length < 3) return fail('اكتب سؤالك الأول')
  if (question.length > 400) return fail('السؤال طويل — اختصره شوية')

  const chapter: any = await ctx.env.DB.prepare(
    `SELECT c.id, c.title, c.content FROM chapters c JOIN subjects s ON s.id = c.subject_id
      WHERE c.id = ? AND c.status = 'published' AND s.status = 'published'`,
  )
    .bind(id)
    .first()
  if (!chapter) return fail('المحاضرة غير موجودة', 404)

  const ai: any = (ctx.env as any).AI
  if (!ai) return fail('مساعد المحاضرة مش متاح دلوقتي', 503)

  const today = new Date().toISOString().slice(0, 10)
  const used: any = await ctx.env.DB.prepare(
    "SELECT COUNT(*) AS n FROM activity WHERE user_id = ? AND kind = 'assistant_ask' AND date(created_at) = ?",
  )
    .bind(user.id, today)
    .first()
  const asked = Number(used?.n || 0)
  const DAILY_LIMIT = 30
  if (asked >= DAILY_LIMIT) return fail(`وصلت حد ${DAILY_LIMIT} سؤال في اليوم — جرّب بكرة`, 429)

  const lecture = String(chapter.content || '').slice(0, 9000)
  const messages = [
    {
      role: 'system',
      content:
        'أنت مساعد مذاكرة لمحاضرة جامعية. جاوب بالعربي المصري البسيط، وباختصار (٣–٦ سطور). ' +
        'استخدم نص المحاضرة المرفق فقط. لو الإجابة مش موجودة في النص، قول: «الحتة دي مش موجودة في المحاضرة» واقترح أقرب جزء موجود. ' +
        'ممنوع تألّف أرقام أو تعريفات أو أمثلة من بره النص، وممنوع تحل امتحان أو تدّي إجابة سؤال امتحان.',
    },
    {
      role: 'user',
      content: `نص المحاضرة (${chapter.title}):
"""
${lecture}
"""

سؤال الطالب: ${question}`,
    },
  ]

  /* بنجرّب موديلات Workers AI بالترتيب — أول واحد شغّال على الحساب بيكمّل.
     (كتالوج الموديلات بيتغير، فالقائمة دي بتخلّي المساعد ما يقفش لو موديل اتشال.) */
  const MODELS = [
    '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    '@cf/qwen/qwen2.5-7b-instruct',
    '@cf/meta/llama-3.1-8b-instruct-fast',
    '@cf/mistralai/mistral-small-3.1-24b-instruct',
  ]
  let answer = ''
  let lastError = ''
  for (const model of MODELS) {
    try {
      const res: any = await ai.run(model, { messages, max_tokens: 420, temperature: 0.2 })
      const text = String(res?.response || res?.choices?.[0]?.message?.content || '').trim()
      if (text) {
        answer = text
        break
      }
      lastError = 'empty response'
    } catch (err: any) {
      lastError = String(err?.message || err).slice(0, 140)
    }
  }
  if (!answer) return fail('المساعد مش متاح دلوقتي — جرّب تاني بعد شوية', 503)
  if (!answer) return fail('مفيش إجابة — جرّب تعيد صياغة السؤال', 502)

  await logActivity(ctx.env, user.id, 'assistant_ask', { label: 'سؤال للمساعد' })
  return json({ answer, remaining: Math.max(DAILY_LIMIT - asked - 1, 0) })
})

add('GET', 'chapters/:id', async (ctx) => {
  const user = requireUser(ctx)
  const chapter: any = await ctx.env.DB.prepare(
    `SELECT c.id, c.subject_id, c.title, c.summary, c.content, c.source_note, c.position, c.quiz_json, c.glossary_json,
            sub.name AS subject_name
       FROM chapters c JOIN subjects sub ON sub.id = c.subject_id
      WHERE c.id = ? AND c.status='published' AND sub.status='published'`,
  )
    .bind(ctx.p.id)
    .first()
  if (!chapter) return fail('الفصل غير موجود', 404)

  const siblings: any = await ctx.env.DB.prepare(
    `SELECT id, title, position FROM chapters WHERE subject_id = ? AND status='published' ORDER BY position, title`,
  )
    .bind(chapter.subject_id)
    .all()
  const list = siblings.results || []
  const index = list.findIndex((row: any) => row.id === chapter.id)

  const resources: any = await ctx.env.DB.prepare(
    `SELECT r.id, r.title, r.kind, r.source_attribution,
            CASE WHEN p.state = 'done' THEN 1 ELSE 0 END AS done
       FROM resources r LEFT JOIN progress p ON p.resource_id = r.id AND p.user_id = ?
      WHERE r.chapter_id = ? AND r.status='published' ORDER BY r.position, r.created_at`,
  )
    .bind(user.id, chapter.id)
    .all()

  const exams: any = await ctx.env.DB.prepare(
    `SELECT e.id, e.title, e.mode, e.duration_minutes,
            (SELECT COUNT(*) FROM exam_questions eq WHERE eq.exam_id = e.id) AS question_count
       FROM exams e WHERE e.chapter_id = ? AND e.status='published' ORDER BY e.created_at DESC`,
  )
    .bind(chapter.id)
    .all()

  // quiz items are served without the answer key; grading happens on the server
  let quiz: any[] = []
  try {
    const raw = JSON.parse(chapter.quiz_json || '[]')
    if (Array.isArray(raw)) {
      quiz = raw.map((item: any) => ({
        id: String(item.id),
        section: item.section ? String(item.section) : null,
        q: String(item.q),
        options: Array.isArray(item.options) ? item.options.map((o: any) => String(o)) : [],
      }))
    }
  } catch {
    quiz = []
  }

  let glossary: any[] = []
  try {
    const raw = JSON.parse(chapter.glossary_json || '[]')
    if (Array.isArray(raw)) glossary = raw.map((g: any) => ({ term: String(g.term), def: String(g.def) }))
  } catch {
    glossary = []
  }

  const progressRow: any = await ctx.env.DB.prepare(
    'SELECT sections_done, quiz_correct, quiz_total FROM chapter_progress WHERE user_id = ? AND chapter_id = ?',
  )
    .bind(user.id, chapter.id)
    .first()

  let sectionsDone: string[] = []
  try {
    sectionsDone = JSON.parse(progressRow?.sections_done || '[]')
  } catch {
    sectionsDone = []
  }

  await logActivity(ctx.env, user.id, 'view_chapter', { subjectId: chapter.subject_id, label: chapter.title })
  return json({
    chapter: {
      id: chapter.id,
      title: chapter.title,
      summary: chapter.summary,
      content: chapter.content,
      source_note: chapter.source_note,
      position: chapter.position,
    },
    subject: { id: chapter.subject_id, name: chapter.subject_name },
    prev: index > 0 ? list[index - 1] : null,
    next: index >= 0 && index < list.length - 1 ? list[index + 1] : null,
    resources: resources.results || [],
    exams: exams.results || [],
    quiz,
    glossary,
    progress: {
      sections: sectionsDone,
      quizCorrect: progressRow?.quiz_correct || 0,
      quizTotal: progressRow?.quiz_total || 0,
    },
  })
})

add('POST', 'chapters/:id/quiz/:itemId', async (ctx) => {
  const user = requireUser(ctx)
  const body = await readJson(ctx.req)
  const optionIndex = int(body.optionIndex, 'الاختيار', { min: 0, max: 20 })
  const chapter: any = await ctx.env.DB.prepare('SELECT id, quiz_json FROM chapters WHERE id = ?').bind(ctx.p.id).first()
  if (!chapter) return fail('الفصل غير موجود', 404)
  let items: any[] = []
  try {
    items = JSON.parse(chapter.quiz_json || '[]')
  } catch {
    items = []
  }
  const item = items.find((entry: any) => String(entry.id) === ctx.p.itemId)
  if (!item) return fail('السؤال غير موجود', 404)
  const correct = Number(item.correct) === optionIndex
  const row: any = await ctx.env.DB.prepare('SELECT id, quiz_correct FROM chapter_progress WHERE user_id = ? AND chapter_id = ?')
    .bind(user.id, chapter.id)
    .first()
  const previousCorrect = row?.quiz_correct || 0
  const nextCorrect = Math.min(items.length, previousCorrect + (correct ? 1 : 0))
  if (row) {
    await ctx.env.DB.prepare('UPDATE chapter_progress SET quiz_correct = ?, quiz_total = ?, updated_at = ? WHERE id = ?')
      .bind(nextCorrect, items.length, nowIso(), row.id)
      .run()
  } else {
    await ctx.env.DB.prepare('INSERT INTO chapter_progress (id, user_id, chapter_id, sections_done, quiz_correct, quiz_total, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(uid(), user.id, chapter.id, '[]', nextCorrect, items.length, nowIso())
      .run()
  }
  return json({ correct, correctIndex: Number(item.correct), explain: item.explain ? String(item.explain) : null })
})

add('POST', 'chapters/:id/sections/:sectionKey', async (ctx) => {
  const user = requireUser(ctx)
  const body = await readJson(ctx.req)
  const done = bool(body.done, true)
  const chapter: any = await ctx.env.DB.prepare('SELECT id, subject_id, title FROM chapters WHERE id = ?').bind(ctx.p.id).first()
  if (!chapter) return fail('الفصل غير موجود', 404)
  const row: any = await ctx.env.DB.prepare('SELECT id, sections_done FROM chapter_progress WHERE user_id = ? AND chapter_id = ?')
    .bind(user.id, chapter.id)
    .first()
  let list: string[] = []
  try {
    list = JSON.parse(row?.sections_done || '[]')
  } catch {
    list = []
  }
  const key = ctx.p.sectionKey
  const has = list.includes(key)
  if (done && !has) list.push(key)
  if (!done && has) list = list.filter((entry) => entry !== key)
  if (row) {
    await ctx.env.DB.prepare('UPDATE chapter_progress SET sections_done = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(list), nowIso(), row.id).run()
  } else {
    await ctx.env.DB.prepare('INSERT INTO chapter_progress (id, user_id, chapter_id, sections_done, quiz_correct, quiz_total, updated_at) VALUES (?, ?, ?, ?, 0, 0, ?)')
      .bind(uid(), user.id, chapter.id, JSON.stringify(list), nowIso())
      .run()
  }
  await logActivity(ctx.env, user.id, done ? 'section_done' : 'section_undone', { subjectId: chapter.subject_id, label: chapter.title })
  return json({ ok: true, sections: list })
})

/* -------------------------------------------------------------- resources */

add('GET', 'resources', async (ctx) => {
  requireUser(ctx)
  const q = (ctx.query.get('q') || '').trim()
  const kind = ctx.query.get('kind') || ''
  const subjectId = ctx.query.get('subject') || ''
  const params: any[] = []
  let sql = `SELECT r.id, r.title, r.kind, r.description, r.source_attribution, r.created_at, r.url,
                    sub.name AS subject_name, sub.id AS subject_id, c.title AS chapter_title
               FROM resources r JOIN subjects sub ON sub.id = r.subject_id
               LEFT JOIN chapters c ON c.id = r.chapter_id
              WHERE r.status='published' AND sub.status='published'`
  if (kind) {
    sql += ' AND r.kind = ?'
    params.push(kind)
  }
  if (subjectId) {
    sql += ' AND r.subject_id = ?'
    params.push(subjectId)
  }
  if (q) {
    sql += " AND (r.title LIKE ? ESCAPE '\\' OR r.description LIKE ? ESCAPE '\\')"
    const like = `%${escapeLike(q)}%`
    params.push(like, like)
  }
  sql += ' ORDER BY r.position, r.created_at DESC LIMIT 200'
  const rows: any = await ctx.env.DB.prepare(sql).bind(...params).all()
  return json({ resources: rows.results || [] })
})

add('GET', 'resources/:id', async (ctx) => {
  const user = requireUser(ctx)
  const row: any = await ctx.env.DB.prepare(
    `SELECT r.*, sub.name AS subject_name, c.title AS chapter_title FROM resources r
       JOIN subjects sub ON sub.id = r.subject_id LEFT JOIN chapters c ON c.id = r.chapter_id
      WHERE r.id = ? AND r.status='published'`,
  )
    .bind(ctx.p.id)
    .first()
  if (!row) return fail('الملف غير موجود', 404)
  await ctx.env.DB.prepare('UPDATE resources SET views = views + 1 WHERE id = ?').bind(row.id).run()
  await logActivity(ctx.env, user.id, 'open_resource', { subjectId: row.subject_id, resourceId: row.id, label: row.title })
  return json({ resource: row })
})

add('POST', 'resources/:id/progress', async (ctx) => {
  const user = requireUser(ctx)
  const body = await readJson(ctx.req)
  const state = oneOf(body.state, ['opened', 'done', 'none'] as const, 'الحالة', 'done')
  const resource: any = await ctx.env.DB.prepare('SELECT id, subject_id FROM resources WHERE id = ?').bind(ctx.p.id).first()
  if (!resource) return fail('الملف غير موجود', 404)
  if (state === 'none') {
    await ctx.env.DB.prepare('DELETE FROM progress WHERE user_id = ? AND resource_id = ?').bind(user.id, resource.id).run()
  } else {
    await ctx.env.DB.prepare(
      `INSERT INTO progress (id, user_id, resource_id, state, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(user_id, resource_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at`,
    )
      .bind(uid(), user.id, resource.id, state, nowIso())
      .run()
  }
  if (state === 'done') await logActivity(ctx.env, user.id, 'finish_resource', { subjectId: resource.subject_id, resourceId: resource.id, label: null })
  return json({ ok: true, state })
})

/* ------------------------------------------------------------ leaderboard */

add('GET', 'leaderboard', async (ctx) => {
  const user = requireUser(ctx)
  const subjectId = ctx.query.get('subject') || ''
  const subjectFilter = subjectId ? 'AND e.subject_id = ?' : ''
  const resourceFilter = subjectId ? 'AND r.subject_id = ?' : ''
  const attemptParams = subjectId ? [subjectId] : []
  const resourceParams = subjectId ? [subjectId] : []

  const rows: any = await ctx.env.DB.prepare(
    `SELECT u.id, u.name, u.username,
            COALESCE(a.attempts, 0) AS attempts,
            COALESCE(a.points, 0) AS attempt_points,
            COALESCE(a.avg_percent, 0) AS avg_percent,
            COALESCE(d.done_count, 0) AS done_resources,
            COALESCE(sec.section_count, 0) AS sections_done,
            COALESCE(u.bonus_points, 0) AS bonus_points,
            ph.updated_at AS photo_updated_at
       FROM users u
       LEFT JOIN user_photos ph ON ph.user_id = u.id
       LEFT JOIN (
         /* المحاولة الأولى بس لكل امتحان هي اللي بتتحسب في النقاط.
            أي إعادة على نفس الامتحان بتفضل في سجل الطالب ولوحة النتائج، بس مش بتزوّد الترتيب. */
         SELECT user_id, COUNT(*) AS attempts, SUM(percent) AS points, AVG(percent) AS avg_percent FROM (
           SELECT at.user_id, at.percent,
                  ROW_NUMBER() OVER (
                    PARTITION BY at.user_id, at.exam_id
                    ORDER BY COALESCE(at.submitted_at, at.started_at) ASC, at.id ASC
                  ) AS rn
             FROM attempts at JOIN exams e ON e.id = at.exam_id JOIN users ru ON ru.id = at.user_id
            WHERE at.status != 'in_progress' ${subjectFilter}
              AND (ru.leaderboard_reset_at IS NULL OR COALESCE(at.submitted_at, at.started_at) >= ru.leaderboard_reset_at)
         ) WHERE rn = 1 GROUP BY user_id
       ) a ON a.user_id = u.id
       LEFT JOIN (
         SELECT p.user_id, COUNT(*) AS done_count
           FROM progress p JOIN resources r ON r.id = p.resource_id JOIN users ru ON ru.id = p.user_id
          WHERE p.state = 'done' ${resourceFilter}
            AND (ru.leaderboard_reset_at IS NULL OR p.updated_at >= ru.leaderboard_reset_at)
          GROUP BY p.user_id
       ) d ON d.user_id = u.id
       LEFT JOIN (
         SELECT cp.user_id, SUM(json_array_length(cp.sections_done)) AS section_count
           FROM chapter_progress cp JOIN users ru ON ru.id = cp.user_id
          WHERE (ru.leaderboard_reset_at IS NULL OR cp.updated_at >= ru.leaderboard_reset_at)
          GROUP BY cp.user_id
       ) sec ON sec.user_id = u.id
      WHERE ${LEADERBOARD_ELIGIBLE_SQL}
      ORDER BY (COALESCE(a.points, 0) + COALESCE(d.done_count, 0) * 5 + COALESCE(sec.section_count, 0) + COALESCE(u.bonus_points, 0)) DESC, COALESCE(a.avg_percent, 0) DESC
      LIMIT 50`,
  )
    .bind(...attemptParams, ...resourceParams)
    .all()

  const limit = Math.max(1, Math.min(50, Number(ctx.query.get('limit') || 0) || 50))
  const entries = (rows.results || []).map((row: any, index: number) => ({
    rank: index + 1,
    id: row.id,
    name: row.name,
    username: row.username,
    attempts: row.attempts,
    avgPercent: Math.round((row.avg_percent || 0) * 10) / 10,
    doneResources: row.done_resources,
    points: Math.round((row.attempt_points || 0) + (row.done_resources || 0) * 5 + (row.sections_done || 0) + (row.bonus_points || 0)),
    bonus: row.bonus_points || 0,
    sectionsDone: row.sections_done || 0,
    isMe: row.id === user.id,
    photo: photoUrl(row),
  }))
  const me = entries.find((entry: any) => entry.isMe) || null
  return json({
    entries: entries.slice(0, limit),
    me,
    rule: 'النقاط = مجموع نسب المحاولة الأولى في كل امتحان (الإعادات مش بتزوّد الترتيب) + 5 نقاط لكل ملف تنهيه + نقطة لكل قسم تخلصه في فصل.',
    total: entries.length,
  })
})

/* ------------------------------------------------------------------ exams */
handleExamRoutes(add)

/* -------------------------------------------------------- notifications */

add('GET', 'notifications', async (ctx) => {
  const user = requireUser(ctx)
  const limit = Math.max(1, Math.min(50, Number(ctx.query.get('limit') || 0) || 30))
  /* قبل = آخر إشعار عند العميل، عشان القايمة تتحمّل على دفعات مش مرة واحدة */
  const before = String(ctx.query.get('before') || '').trim()
  const rows: any = await ctx.env.DB.prepare(
    `SELECT n.id, n.kind, n.title, n.body, n.link, n.created_at,
            CASE WHEN r.notification_id IS NULL THEN 0 ELSE 1 END AS is_read
       FROM notifications n
       LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = ?
      WHERE (n.user_id IS NULL OR n.user_id = ?)
        AND (? = '' OR n.created_at < ?)
      ORDER BY n.created_at DESC
      LIMIT ?`,
  )
    .bind(user.id, user.id, before, before, limit)
    .all()
  const items = (rows.results || []).map((row: any) => ({
    id: row.id,
    kind: row.kind,
    title: row.title,
    body: row.body,
    link: row.link,
    createdAt: row.created_at,
    read: !!row.is_read,
  }))
  const unread: any = await ctx.env.DB.prepare(
    `SELECT COUNT(*) AS n FROM notifications n
       LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = ?
      WHERE (n.user_id IS NULL OR n.user_id = ?) AND r.notification_id IS NULL`,
  )
    .bind(user.id, user.id)
    .first()
  const nextCursor = items.length === limit ? items[items.length - 1].createdAt : null
  return json({ items, unread: unread?.n || 0, nextCursor })
})

add('GET', 'notifications/count', async (ctx) => {
  const user = requireUser(ctx)
  const unread: any = await ctx.env.DB.prepare(
    `SELECT COUNT(*) AS n FROM notifications n
       LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = ?
      WHERE (n.user_id IS NULL OR n.user_id = ?) AND r.notification_id IS NULL`,
  )
    .bind(user.id, user.id)
    .first()
  return json({ unread: unread?.n || 0 })
})

add('POST', 'notifications/read', async (ctx) => {
  const user = requireUser(ctx)
  const body = await readJson(ctx.req)
  const ids: string[] = Array.isArray(body.ids) ? body.ids.slice(0, 100).map((v: any) => String(v)) : []
  if (!ids.length) return json({ ok: true, marked: 0 })
  const ts = nowIso()
  const statements = ids.map((id) =>
    ctx.env.DB.prepare('INSERT INTO notification_reads (notification_id, user_id, read_at) VALUES (?, ?, ?) ON CONFLICT(notification_id, user_id) DO NOTHING').bind(id, user.id, ts),
  )
  await ctx.env.DB.batch(statements)
  return json({ ok: true, marked: ids.length })
})

add('POST', 'notifications/read-all', async (ctx) => {
  const user = requireUser(ctx)
  const rows: any = await ctx.env.DB.prepare(
    `SELECT n.id FROM notifications n
       LEFT JOIN notification_reads r ON r.notification_id = n.id AND r.user_id = ?
      WHERE (n.user_id IS NULL OR n.user_id = ?) AND r.notification_id IS NULL LIMIT 200`,
  )
    .bind(user.id, user.id)
    .all()
  const list = (rows.results || []).map((row: any) => row.id)
  if (list.length) {
    const ts = nowIso()
    await ctx.env.DB.batch(
      list.map((id: string) =>
        ctx.env.DB.prepare('INSERT INTO notification_reads (notification_id, user_id, read_at) VALUES (?, ?, ?) ON CONFLICT(notification_id, user_id) DO NOTHING').bind(id, user.id, ts),
      ),
    )
  }
  return json({ ok: true, marked: list.length })
})

/* -------------------------------------------------------------- analytics */

add('GET', 'analytics/me', async (ctx) => {
  const user = requireUser(ctx)
  const env = ctx.env
  const overall: any = await env.DB.prepare(
    `SELECT COUNT(*) AS attempts, COALESCE(AVG(percent),0) AS avg_percent, COALESCE(MAX(percent),0) AS best,
            COALESCE(SUM(CASE WHEN passed = 1 THEN 1 ELSE 0 END),0) AS passed
       FROM (${firstAttemptsSql()}) WHERE rn = 1`,
  )
    .bind(user.id)
    .first()
  const timeline: any = await env.DB.prepare(
    `SELECT submitted_at, percent, exam_id FROM attempts
      WHERE user_id = ? AND status != 'in_progress' AND submitted_at IS NOT NULL
      ORDER BY submitted_at ASC LIMIT 50`,
  )
    .bind(user.id)
    .all()
  const progressRow: any = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM resources r JOIN subjects sub2 ON sub2.id = r.subject_id WHERE r.status='published' AND sub2.status='published') AS total,
            (SELECT COUNT(*) FROM progress p JOIN resources r2 ON r2.id = p.resource_id WHERE p.user_id = ? AND p.state='done') AS done`,
  )
    .bind(user.id)
    .first()

  const bankRow: any = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM questions q JOIN subjects s2 ON s2.id = q.subject_id
              WHERE q.status = 'published' AND s2.status = 'published') AS total,
            (SELECT COUNT(DISTINCT aa.question_id) FROM answers aa JOIN attempts at ON at.id = aa.attempt_id
              WHERE at.user_id = ?) AS seen`,
  )
    .bind(user.id)
    .first()

  const bySubject: any = await env.DB.prepare(
    `SELECT sub.id, sub.name, COUNT(a.id) AS attempts, COALESCE(AVG(a.percent),0) AS avg_percent, COALESCE(MAX(a.percent),0) AS best
       FROM (${firstAttemptsSql()}) a JOIN exams e ON e.id = a.exam_id JOIN subjects sub ON sub.id = e.subject_id
      WHERE a.rn = 1 GROUP BY sub.id, sub.name`,
  )
    .bind(user.id)
    .all()
  const byChapter: any = await env.DB.prepare(
    `SELECT c.id, c.title, sub.name AS subject_name, COUNT(aa.id) AS answered,
            COALESCE(AVG(CASE WHEN aa.is_correct = 1 THEN 100 ELSE 0 END),0) AS accuracy
       FROM answers aa
       JOIN questions q ON q.id = aa.question_id
       JOIN attempts at ON at.id = aa.attempt_id
       LEFT JOIN chapters c ON c.id = q.chapter_id
       LEFT JOIN subjects sub ON sub.id = q.subject_id
      WHERE at.user_id = ? AND at.status != 'in_progress' AND q.chapter_id IS NOT NULL AND aa.is_correct IS NOT NULL
      GROUP BY c.id, c.title, sub.name ORDER BY accuracy ASC LIMIT 20`,
  )
    .bind(user.id)
    .all()
  const byType: any = await env.DB.prepare(
    `SELECT q.type, COUNT(aa.id) AS answered, COALESCE(AVG(CASE WHEN aa.is_correct = 1 THEN 100 ELSE 0 END),0) AS accuracy
       FROM answers aa JOIN questions q ON q.id = aa.question_id JOIN attempts at ON at.id = aa.attempt_id
      WHERE at.user_id = ? AND at.status != 'in_progress' AND aa.is_correct IS NOT NULL GROUP BY q.type`,
  )
    .bind(user.id)
    .all()
  const weak = (byChapter.results || []).filter((r: any) => r.answered >= 2).slice(0, 5)
  return json({
    overall: {
      attempts: overall?.attempts || 0,
      avgPercent: Math.round((overall?.avg_percent || 0) * 10) / 10,
      best: Math.round(overall?.best || 0),
      passed: overall?.passed || 0,
    },
    timeline: timeline.results || [],
    bySubject: bySubject.results || [],
    byChapter: byChapter.results || [],
    byType: byType.results || [],
    weak,
  })
})

/* ----------------------------------------------------------------- search */

add('GET', 'search', async (ctx) => {
  requireUser(ctx)
  const q = (ctx.query.get('q') || '').trim()
  if (q.length < 2) return json({ query: q, subjects: [], resources: [], chapters: [], exams: [], questions: [] })
  const like = `%${escapeLike(q)}%`
  const [subjects, resources, chapters, exams, questions]: any[] = await Promise.all([
    ctx.env.DB.prepare(
      `SELECT id, name, name_en, description FROM subjects WHERE status='published' AND (name LIKE ? ESCAPE '\\' OR name_en LIKE ? ESCAPE '\\') LIMIT 8`,
    ).bind(like, like).all(),
    ctx.env.DB.prepare(
      `SELECT r.id, r.title, r.kind, sub.name AS subject_name, sub.id AS subject_id FROM resources r JOIN subjects sub ON sub.id=r.subject_id
        WHERE r.status='published' AND (r.title LIKE ? ESCAPE '\\' OR r.description LIKE ? ESCAPE '\\') LIMIT 10`,
    ).bind(like, like).all(),
    ctx.env.DB.prepare(
      `SELECT c.id, c.title, sub.name AS subject_name, sub.id AS subject_id FROM chapters c JOIN subjects sub ON sub.id=c.subject_id
        WHERE c.status='published' AND (c.title LIKE ? ESCAPE '\\' OR c.summary LIKE ? ESCAPE '\\') LIMIT 10`,
    ).bind(like, like).all(),
    ctx.env.DB.prepare(
      `SELECT e.id, e.title, sub.name AS subject_name, sub.id AS subject_id FROM exams e JOIN subjects sub ON sub.id=e.subject_id
        WHERE e.status='published' AND e.title LIKE ? ESCAPE '\\' LIMIT 8`,
    ).bind(like).all(),
    ctx.env.DB.prepare(
      `SELECT q.id, q.text, q.type, sub.name AS subject_name, sub.id AS subject_id FROM questions q JOIN subjects sub ON sub.id=q.subject_id
        WHERE q.status='published' AND q.text LIKE ? ESCAPE '\\' LIMIT 10`,
    ).bind(like).all(),
  ])
  return json({
    query: q,
    subjects: subjects.results || [],
    resources: resources.results || [],
    chapters: chapters.results || [],
    exams: exams.results || [],
    questions: questions.results || [],
  })
})

/* ---------------------------------------------------------- announcements */

add('GET', 'announcements', async (ctx) => {
  requireUser(ctx)
  const rows: any = await ctx.env.DB.prepare(
    `SELECT id, title, body, published_at FROM announcements WHERE status='published' AND audience IN ('all','students')
      ORDER BY published_at DESC LIMIT 50`,
  ).all()
  return json({ announcements: rows.results || [] })
})

/* ------------------------------------------------------------------ admin */
handleAdminRoutes(add)
handleSupervisorRoutes(add)
handleRoomRoutes(add)
handleAssistantRoutes(add)
handleSupportRoutes(add)

/* -------------------------------------------------------------- dispatch */

export const onRequest: any = async (context: any) => {
  const { request } = context
  // المحرك بيتحدد من الأسرار: TURSO_URL موجود → Turso، مش موجود → D1.
  const env: any = { ...context.env, DB: makeDb(context.env) }
  const url = new URL(request.url)
  const segs = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean)
  const method = request.method.toUpperCase()

  if (!segs.length) return json({ ok: true, service: 'abqir-platform-api', version: '1' })

  
/** Arabic description of a generic admin mutation, so the audit log never shows a raw request path. */
const ADMIN_SECTIONS: Record<string, string> = {
  subjects: 'المواد والمحتوى',
  questions: 'بنك الأسئلة',
  exams: 'الامتحانات',
  users: 'الطلاب والحسابات',
  students: 'الطلاب والحسابات',
  results: 'النتائج والتصحيح',
  announcements: 'الإعلانات',
  supervisors: 'المشرفين والصلاحيات',
  settings: 'الإعدادات',
  years: 'الأعوام الدراسية',
  semesters: 'الفصول الدراسية',
  audit: 'سجل العمليات',
}
const ADMIN_VERBS: Record<string, string> = { POST: 'إضافة', PUT: 'تعديل', PATCH: 'تعديل', DELETE: 'حذف' }
function adminActionLabel(method: string, segs: string[]): string {
  const section = ADMIN_SECTIONS[segs[1] || ''] || 'لوحة التحكم'
  const verb = ADMIN_VERBS[method] || 'تغيير'
  return `${verb} — ${section}`
}

const matched = match(method, segs)
  if (!matched) return fail('المسار غير موجود', 404)

  if (method !== 'GET' && !sameOriginStrict(request, url)) return fail('طلب غير مسموح', 403)

  const ctx: any = {
    req: request,
    env,
    url,
    params: segs,
    query: url.searchParams,
    user: await currentUser(env, request),
    p: matched.p,
    waitUntil: (p: Promise<any>) => {
      try {
        context.waitUntil(p)
      } catch {
        /* ignore */
      }
    },
  }

  // كاش قصير للقراءات الثقيلة (الرئيسية/المتصدرين/المواد) — بيقلل قراءات D1 بشكل كبير
  const cacheInfo = method === 'GET' ? cacheKey(segs.join('/'), url.search, ctx.user?.id || null) : null
  if (cacheInfo) {
    const hit = await readCache(cacheInfo.key)
    if (hit) {
      return new Response(hit, {
        status: 200,
        headers: {
          ...SECURITY_HEADERS,
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'no-store',
          'x-cache': 'hit',
        },
      })
    }
  }

  if (segs[0] === 'admin') {
    const section = segs[1] || 'overview'
    if (!canAccessSection(ctx.user, section)) return fail('لا تملك صلاحية على هذا القسم', ctx.user ? 403 : 401)
  }

  try {
    const res = await matched.handler(ctx)
    if (cacheInfo && res.status === 200) {
      const body = await res.clone().text()
      writeCache(ctx, cacheInfo.key, body, cacheInfo.ttl)
    }
    if (method !== 'GET' && segs[0] === 'admin' && ctx.user && res.status < 400) {
      await audit(env, ctx.user.id, 'admin_action', adminActionLabel(method, segs))
    }
    const out = withSecurityHeaders(res)
    try {
      if (cacheInfo) out.headers.set('x-cache', 'miss')
    } catch {
      /* الهيدر للتشخيص بس */
    }
    return out
  } catch (err: any) {
    if (err instanceof HttpError) return fail(err.message, err.status)
    console.error('api error', err?.stack || err)
    return fail('حدث خطأ غير متوقع. حاول مرة أخرى.', 500)
  }
}
