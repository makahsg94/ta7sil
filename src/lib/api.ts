import { markDown, markUp } from './maintenance'
import { offlineContent, isOnline } from './offline'

export type ApiError = { message: string; status: number; offline?: boolean }

let onUnauthorized: (() => void) | null = null
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn
}

/* GETs للقراءة بس هي اللي بتتخزن: محاضرات ومواد وامتحانات. لو الشبكة واقعة
   بنقرا آخر نسخة محفوظة، وبنقول للصفحة إنها نسخة أوفلاين. */
const CACHEABLE = [/^\/subjects/, /^\/chapters/, /^\/exams(\/|$)/, /^\/dashboard$/, /^\/summaries/, /^\/resources(\/|$)/, /^\/auth\/me$/, /^\/setup\/status$/]

function cacheable(path: string) {
  return CACHEABLE.some((re) => re.test(path))
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { ...(options.headers as Record<string, string>) }
  if (options.body) headers['content-type'] = 'application/json'
  const method = (options.method || 'GET').toUpperCase()
  const canCache = method === 'GET' && cacheable(path)
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      ...options,
      headers,
      credentials: 'same-origin',
    })
  } catch (error) {
    /* الشبكة واقعة: بنرجع النسخة المحفوظة لو موجودة، وإلا بنقولها صريح */
    if (canCache) {
      const hit = await offlineContent.get<T>(path)
      if (hit) return hit.data
    }
    throw { message: 'مفيش نت، والصفحة دي مش محفوظة على الجهاز.', status: 0, offline: true } as ApiError
  }
  if (res.status === 401) {
    onUnauthorized?.()
  }
  if (res.status >= 500) markDown()
  else markUp()
  const text = await res.text()
  let data: any = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }
  if (!res.ok) {
    const message = data?.error || (res.status === 401 ? 'انتهت الجلسة، سجّل الدخول من جديد' : 'تعذر إكمال الطلب')
    throw { message, status: res.status } as ApiError
  }
  if (canCache && data !== null) await offlineContent.put(path, data)
  return data as T
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: any, opts?: { keepalive?: boolean }) =>
    request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body), ...(opts || {}) }),
  put: <T>(path: string, body?: any) => request<T>(path, { method: 'PUT', body: JSON.stringify(body ?? {}) }),
  patch: <T>(path: string, body?: any) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body ?? {}) }),
  del: <T>(path: string, body?: any) => request<T>(path, { method: 'DELETE', body: body === undefined ? undefined : JSON.stringify(body) }),
}

export function qs(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  }
  const s = search.toString()
  return s ? `?${s}` : ''
}
