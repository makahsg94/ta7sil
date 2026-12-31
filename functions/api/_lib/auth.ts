import { Env, HttpError, SESSION_COOKIE, bufToHex, clientIp, getCookie, nowIso, randomToken, sha256Hex, uid } from './http'

const ITERATIONS = 20000
const KEY_LEN = 32

export type SessionUser = {
  id: string
  username: string
  name: string
  role: 'super_admin' | 'content_manager' | 'student'
  status: string
  phone?: string | null
  student_code?: string | null
  hide_from_leaderboard?: number
  permissions?: string | null
  photo_updated_at?: string | null
}

function b64(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}

function fromB64(value: string): Uint8Array {
  const bin = atob(value)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

export async function hashPassword(password: string): Promise<{ hash: string; salt: string }> {
  const salt = new Uint8Array(16)
  crypto.getRandomValues(salt)
  const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    KEY_LEN * 8,
  )
  return { hash: bufToHex(bits), salt: b64(salt) }
}

export async function verifyPassword(password: string, hash: string, salt: string): Promise<boolean> {
  try {
    const saltBytes = fromB64(salt)
    const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: saltBytes, iterations: ITERATIONS, hash: 'SHA-256' },
      keyMaterial,
      KEY_LEN * 8,
    )
    const candidate = bufToHex(bits)
    if (candidate.length !== hash.length) return false
    let diff = 0
    for (let i = 0; i < candidate.length; i++) diff |= candidate.charCodeAt(i) ^ hash.charCodeAt(i)
    return diff === 0
  } catch {
    return false
  }
}

export function passwordProblem(password: string): string | null {
  if (typeof password !== 'string') return 'كلمة المرور مطلوبة'
  if (password.length < 8) return 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'
  if (password.length > 200) return 'كلمة المرور طويلة جدًا'
  if (!/[a-zA-Z\u0600-\u06FF]/.test(password)) return 'كلمة المرور يجب أن تحتوي على حرف واحد على الأقل'
  return null
}

const SESSION_DAYS = 7

/* جلسة موقّعة بدون صف في قاعدة البيانات:
   الكوكي = v2.<userId>.<iat>.<hmac>، والقاعدة بتُسأل سؤال واحد بس لكل طلب
   (حالة الحساب + لحظة إبطال الجلسات). تسجيل الدخول نفسه صفر كتابة.
   الإبطال الفوري: users.sessions_valid_from — أي كوكي اتعمل قبل اللحظة دي بيموت
   في الطلب اللي بعده على طول (خروج، أو منع الحساب). */
function hmacHex(secret: string, data: string): Promise<string> {
  return crypto.subtle
    .importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
    .then((key) => crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)))
    .then((sig) => Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join(''))
}

function sameHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export async function createSession(env: Env, userId: string, req: Request): Promise<string> {
  const secret = (env as any).SESSION_SECRET as string | undefined
  if (secret) {
    /* صفر كتابة: الكوكي نفسه هو الجلسة */
    const iat = Date.now()
    const payload = `v2.${userId}.${iat}`
    return `${payload}.${await hmacHex(secret, payload)}`
  }
  /* احتياطي: لو السر مش متظبط في البيئة، نرجع للجلسة المخزّنة زي الأول */
  const token = randomToken(32)
  const tokenHash = await sha256Hex(token)
  const created = new Date()
  const expires = new Date(created.getTime() + SESSION_DAYS * 86400_000)
  await env.DB.prepare(
    'INSERT INTO sessions (id, user_id, token_hash, created_at, expires_at, user_agent, ip) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(uid(), userId, tokenHash, created.toISOString(), expires.toISOString(), (req.headers.get('user-agent') || '').slice(0, 200), clientIp(req))
    .run()
  return token
}

const USER_FIELDS = `u.id, u.username, u.name, u.role, u.status, u.phone, u.student_code, u.hide_from_leaderboard, u.permissions, u.attempts_unlimited, u.sessions_valid_from,
  (SELECT ph.updated_at FROM user_photos ph WHERE ph.user_id = u.id) AS photo_updated_at`

function toSessionUser(row: any): SessionUser {
  return {
    id: row.id,
    username: row.username,
    name: row.name,
    role: row.role,
    status: row.status,
    phone: row.phone,
    student_code: row.student_code,
    hide_from_leaderboard: row.hide_from_leaderboard,
    permissions: row.permissions,
    attempts_unlimited: Number(row.attempts_unlimited || 0),
    photo_updated_at: row.photo_updated_at || null,
  }
}

export async function sessionUser(env: Env, req: Request): Promise<SessionUser | null> {
  const token = getCookie(req, SESSION_COOKIE)
  if (!token) return null
  const secret = (env as any).SESSION_SECRET as string | undefined

  if (secret && token.startsWith('v2.')) {
    const parts = token.split('.')
    if (parts.length !== 4) return null
    const [, userId, iatStr, sig] = parts
    const payload = `v2.${userId}.${iatStr}`
    if (!sameHex(sig, await hmacHex(secret, payload))) return null
    const iat = Number(iatStr)
    if (!Number.isFinite(iat) || Date.now() - iat > SESSION_DAYS * 86400_000) return null
    const row: any = await env.DB.prepare(`SELECT ${USER_FIELDS} FROM users u WHERE u.id = ? LIMIT 1`).bind(userId).first()
    if (!row) return null
    if (row.status !== 'active') return null
    /* الإبطال الفوري: أي كوكي أقدم من لحظة الإبطال مرفوض */
    if (row.sessions_valid_from && iat < new Date(row.sessions_valid_from).getTime()) return null
    return toSessionUser(row)
  }

  /* المسار القديم (جلسة مخزّنة) — بيفضل شغال للكوكيز اللي اتوزعت قبل التغيير */
  const tokenHash = await sha256Hex(token)
  const row: any = await env.DB.prepare(
    `SELECT ${USER_FIELDS}, s.expires_at, s.created_at AS session_created_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? LIMIT 1`,
  )
    .bind(tokenHash)
    .first()
  if (!row) return null
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run()
    return null
  }
  if (row.status !== 'active') return null
  /* نفس قاعدة الإبطال بتتطبق على الجلسة القديمة كمان: جلسة اتعملت قبل
     لحظة الإبطال بتموت، وإلا الطالب الموقوف بيفضل داخل بكوكيه القديم */
  if (row.sessions_valid_from && row.session_created_at && new Date(row.session_created_at).getTime() < new Date(row.sessions_valid_from).getTime()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run()
    return null
  }
  return toSessionUser(row)
}

export async function destroySession(env: Env, req: Request): Promise<void> {
  const token = getCookie(req, SESSION_COOKIE)
  if (!token) return
  const secret = (env as any).SESSION_SECRET as string | undefined
  if (secret && token.startsWith('v2.')) {
    const userId = token.split('.')[1]
    if (userId) {
      /* خروج فوري لكل الأجهزة: أي كوكي اتعمل قبل اللحظة دي بيموت */
      await env.DB.prepare('UPDATE users SET sessions_valid_from = ? WHERE id = ?').bind(new Date().toISOString(), userId).run()
    }
    return
  }
  const tokenHash = await sha256Hex(token)
  await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run()
}

export function requireUser(ctx: { user: SessionUser | null }): SessionUser {
  if (!ctx.user) throw new HttpError('يجب تسجيل الدخول للمتابعة', 401)
  return ctx.user
}

export const CONTENT_ROLES = ['super_admin', 'content_manager'] as const
export const ADMIN_ROLES = ['super_admin'] as const

export function canManageContent(role: string): boolean {
  return (CONTENT_ROLES as readonly string[]).includes(role)
}

export function requireContent(ctx: { user: SessionUser | null }): SessionUser {
  const user = requireUser(ctx)
  if (!canManageContent(user.role)) throw new HttpError('لا تملك صلاحية لهذا الإجراء', 403)
  return user
}

export function requireAdmin(ctx: { user: SessionUser | null }): SessionUser {
  const user = requireUser(ctx)
  if (!(ADMIN_ROLES as readonly string[]).includes(user.role)) throw new HttpError('هذا الإجراء متاح للمسؤول العام فقط', 403)
  return user
}

export async function recordLoginAttempt(env: Env, identifier: string, ip: string, ok: boolean): Promise<void> {
  await env.DB.prepare('INSERT INTO login_attempts (id, email, ip, ok, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(uid(), identifier.slice(0, 190), ip, ok ? 1 : 0, nowIso())
    .run()
}

export async function tooManyFailures(env: Env, ip: string, windowMinutes = 10, limit = 8): Promise<boolean> {
  const since = new Date(Date.now() - windowMinutes * 60_000).toISOString()
  const row: any = await env.DB.prepare(
    'SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND ok = 0 AND created_at > ?',
  )
    .bind(ip, since)
    .first()
  return (row?.n || 0) >= limit
}

export async function logActivity(
  env: Env,
  userId: string,
  kind: string,
  opts: { subjectId?: string | null; resourceId?: string | null; attemptId?: string | null; label?: string | null } = {},
): Promise<void> {
  await env.DB.prepare(
    'INSERT INTO activity (id, user_id, kind, subject_id, resource_id, attempt_id, label, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(uid(), userId, kind, opts.subjectId ?? null, opts.resourceId ?? null, opts.attemptId ?? null, opts.label ?? null, nowIso())
    .run()
}
