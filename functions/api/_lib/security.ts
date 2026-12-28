import { Env, HttpError, nowIso, uid } from './http'

/** Sliding-window rate limiter backed by the login_attempts table. Returns true when the key is over its limit. */
export async function overLimit(env: Env, key: string, windowMinutes: number, limit: number): Promise<boolean> {
  const since = new Date(Date.now() - windowMinutes * 60_000).toISOString()
  const row: any = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE email = ? AND created_at > ?')
    .bind(key.slice(0, 190), since)
    .first()
  return (row?.n || 0) >= limit
}

/** Records one hit for a rate-limit key. */
export async function noteHit(env: Env, key: string): Promise<void> {
  await env.DB.prepare('INSERT INTO login_attempts (id, email, ip, ok, created_at) VALUES (?, ?, ?, 0, ?)')
    .bind(uid(), key.slice(0, 190), 'rl', nowIso())
    .run()
}

/** Appends an audit row for a staff action. Never throws into the request path. */
export async function audit(env: Env, actorId: string, kind: string, label: string): Promise<void> {
  try {
    await env.DB.prepare('INSERT INTO activity (id, user_id, kind, subject_id, resource_id, attempt_id, label, created_at) VALUES (?, ?, ?, NULL, NULL, NULL, ?, ?)')
      .bind(uid(), actorId, kind, label.slice(0, 300), nowIso())
      .run()
  } catch (err) {
    console.error('audit failed', err)
  }
}

/** Only absolute http(s) URLs are accepted for user-supplied links. */
export function safeUrl(raw: string): string {
  const value = String(raw || '').trim()
  if (!value) throw new HttpError('الرابط مطلوب', 422)
  if (value.length > 2000) throw new HttpError('الرابط أطول من المسموح', 422)
  let parsed: URL
  try {
    parsed = new URL(value)
  } catch {
    throw new HttpError('الرابط غير صحيح', 422)
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new HttpError('الرابط يجب أن يبدأ بـ http أو https', 422)
  if (parsed.username || parsed.password) throw new HttpError('الرابط غير مسموح', 422)
  return parsed.toString()
}

/** Strict same-origin check for state-changing requests (CSRF defence). */
export function sameOriginStrict(req: Request, url: URL): boolean {
  const origin = req.headers.get('origin')
  if (origin) {
    try {
      return new URL(origin).host === url.host
    } catch {
      return false
    }
  }
  const site = req.headers.get('sec-fetch-site')
  if (site) return site === 'same-origin' || site === 'none'
  return false
}

/** Keeps at most `max` live sessions per user, dropping the oldest. */
export async function trimSessions(env: Env, userId: string, max = 5): Promise<void> {
  await env.DB.prepare(
    `DELETE FROM sessions WHERE user_id = ? AND id NOT IN (
       SELECT id FROM sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT ?)`,
  )
    .bind(userId, userId, max)
    .run()
}
