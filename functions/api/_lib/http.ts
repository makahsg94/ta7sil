export type Env = {
  DB: D1Database
  ASSETS?: Fetcher
}

export type Ctx = {
  req: Request
  env: Env
  url: URL
  params: string[]
  user: any | null
  query: URLSearchParams
  waitUntil?: (p: Promise<any>) => void
}

export const SESSION_COOKIE = 'abqir_sess'

export const SECURITY_HEADERS: Record<string, string> = {
  'strict-transport-security': 'max-age=31536000; includeSubDomains',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
}

export function withSecurityHeaders(res: Response): Response {
  const headers = new Headers(res.headers)
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) headers.set(k, v)
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
}

export function json(data: any, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...SECURITY_HEADERS,
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers,
    },
  })
}

export function fail(message: string, status = 400, extra: Record<string, any> = {}) {
  return json({ error: message, ...extra }, status)
}

export async function readJson(req: Request): Promise<any> {
  const type = req.headers.get('content-type') || ''
  if (!type.includes('application/json')) throw new HttpError('يجب إرسال البيانات بصيغة JSON', 415)
  try {
    return await req.json()
  } catch {
    throw new HttpError('صيغة البيانات غير صحيحة', 400)
  }
}

export class HttpError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

export function str(value: any, field: string, opts: { min?: number; max?: number; optional?: boolean } = {}): string {
  const { min = 1, max = 5000, optional = false } = opts
  if (value === undefined || value === null || value === '') {
    if (optional) return ''
    throw new HttpError(`الحقل «${field}» مطلوب`, 422)
  }
  if (typeof value !== 'string') throw new HttpError(`الحقل «${field}» يجب أن يكون نصًا`, 422)
  const v = value.trim()
  if (v.length < min) throw new HttpError(`الحقل «${field}» قصير جدًا`, 422)
  if (v.length > max) throw new HttpError(`الحقل «${field}» أطول من المسموح`, 422)
  return v
}

export function int(value: any, field: string, opts: { min?: number; max?: number; def?: number } = {}): number {
  const { min = 0, max = 100000, def } = opts
  if (value === undefined || value === null || value === '') {
    if (def !== undefined) return def
    throw new HttpError(`الحقل «${field}» مطلوب`, 422)
  }
  const n = Number(value)
  if (!Number.isFinite(n)) throw new HttpError(`الحقل «${field}» يجب أن يكون رقمًا`, 422)
  const rounded = Math.round(n)
  if (rounded < min || rounded > max) throw new HttpError(`الحقل «${field}» خارج النطاق المسموح`, 422)
  return rounded
}

export function oneOf<T extends string>(value: any, allowed: readonly T[], field: string, def?: T): T {
  if ((value === undefined || value === null || value === '') && def !== undefined) return def
  if (!allowed.includes(value)) throw new HttpError(`قيمة «${field}» غير مسموحة`, 422)
  return value as T
}

export function bool(value: any, def = false): boolean {
  if (value === undefined || value === null || value === '') return def
  if (typeof value === 'boolean') return value
  if (value === 'true' || value === 1 || value === '1') return true
  if (value === 'false' || value === 0 || value === '0') return false
  return def
}

export function getCookie(req: Request, name: string): string | null {
  const raw = req.headers.get('cookie')
  if (!raw) return null
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=')
    if (k === name) return decodeURIComponent(rest.join('='))
  }
  return null
}

export function sessionCookie(token: string, maxAgeSeconds: number): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`
}

export function clientIp(req: Request): string {
  return req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'unknown'
}

export function sameOrigin(req: Request, url: URL): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return true
  try {
    return new URL(origin).host === url.host
  } catch {
    return false
  }
}

export function nowIso(): string {
  return new Date().toISOString()
}

export function uid(): string {
  return crypto.randomUUID()
}

export function sha256Hex(input: string): Promise<string> {
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(input)).then(bufToHex)
}

export function bufToHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export function randomToken(bytes = 32): string {
  const arr = new Uint8Array(bytes)
  crypto.getRandomValues(arr)
  let s = ''
  for (const b of arr) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function escapeLike(input: string): string {
  return input.replace(/[%_\\]/g, (m) => '\\' + m)
}
