import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, setUnauthorizedHandler } from './api'
import { offlineAttempts, offlineContent } from './offline'

export type Role = 'super_admin' | 'content_manager' | 'student'
export type User = {
  id: string
  name: string
  username: string
  role: Role
  phone?: string | null
  studentCode?: string | null
  hideFromLeaderboard?: boolean
  permissions?: string[]
  photo?: string | null
  attempts_unlimited?: number
}

type AuthValue = {
  user: User | null
  loading: boolean
  needsSetup: boolean
  unread: number
  refresh: () => Promise<void>
  login: (username: string, password: string) => Promise<User>
  register: (name: string, username: string, password: string, phone?: string) => Promise<User>
  logout: () => Promise<void>
  setUser: (u: User | null) => void
}

const AuthContext = createContext<AuthValue | null>(null)

/* آخر مستخدم معروف بيتحفظ على الجهاز. القرار «الطالب داخل ولا لأ» بيتاخد من
   الحفظ ده الأول، من غير أي نداء شبكة — عشان الأوفلاين ما يطردهوش لشاشة الدخول. */
const USER_KEY = 'tahsil:user'

function readCachedUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && parsed.id ? (parsed as User) : null
  } catch {
    return null
  }
}

function writeCachedUser(user: User | null) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
    else localStorage.removeItem(USER_KEY)
  } catch {
    /* التخزين مقفول: الجلسة بتفضل شغالة للطلب الحالي بس */
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const cached = readCachedUser()
  const [user, setUserState] = useState<User | null>(cached)
  /* لو فيه مستخدم محفوظ، أول رسم بيحصل فورًا من غير ما نستنى الشبكة */
  const [loading, setLoading] = useState(!cached)
  const [needsSetup, setNeedsSetup] = useState(false)
  const [unread, setUnread] = useState(0)

  const setUser = useCallback((next: User | null) => {
    setUserState(next)
    writeCachedUser(next)
  }, [])

  const refresh = useCallback(async () => {
    /* رحلة واحدة: الهوية والإشعارات وحالة الإعداد بتيجي مع بعض */
    try {
      const res = await api.get<{ user: User; unread: number; needsSetup: boolean }>('/bootstrap')
      setNeedsSetup(!!res.needsSetup)
      setUnread(Number(res.unread || 0))
      setUser(res.needsSetup ? null : res.user)
      setLoading(false)
      return
    } catch {
      /* مش داخلين، أو الشبكة واقعة: بنكمّل من غير ما نطرد حد */
    }
    const kept = readCachedUser()
    if (kept) {
      setUserState(kept)
      setLoading(false)
      return
    }
    /* مش داخلين فعلاً: هنا بس محتاجين نعرف إذا كانت المنصة محتاجة إعداد */
    await api.get<{ needsSetup: boolean }>('/setup/status').then((res) => setNeedsSetup(!!res.needsSetup)).catch(() => undefined)
    const offline = await offlineContent.get<{ user: User }>('/auth/me').catch(() => null)
    const fromCache = offline?.data?.user || null
    if (fromCache) setUser(fromCache)
    setLoading(false)
  }, [setUser])

  useEffect(() => {
    /* 401 حقيقي من السيرفر بس هو اللي بيسجّل الخروج. أوفلاين أو 5xx ما بيمسحوش الجلسة. */
    setUnauthorizedHandler(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine) setUser(null)
    })
    void refresh()
  }, [refresh, setUser])

  const login = useCallback(async (username: string, password: string) => {
    const res = await api.post<{ user: User }>('/auth/login', { username, password })
    setUser(res.user)
    return res.user
  }, [setUser])

  const register = useCallback(async (name: string, username: string, password: string, phone?: string) => {
    const res = await api.post<{ user: User }>('/auth/register', { name, username, password, phone })
    setUser(res.user)
    return res.user
  }, [setUser])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } finally {
      /* الأجهزة مشتركة: محاولات الطالب مايفضلوش على الجهاز بعد خروجه */
      await offlineAttempts.clearAll().catch(() => undefined)
      setUser(null)
    }
  }, [setUser])

  const value = useMemo<AuthValue>(
    () => ({ user, loading, needsSetup, unread, refresh, login, register, logout, setUser }),
    [user, loading, needsSetup, unread, refresh, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth outside provider')
  return ctx
}

export const PERMISSION_LABELS: Record<string, string> = {
  content: 'المحتوى والمحاضرات',
  questions: 'بنك الأسئلة',
  exams: 'الامتحانات',
  students: 'الطلاب والحسابات',
  results: 'النتائج',
  announcements: 'الإعلانات',
}

export function isOwner(user?: User | null): boolean {
  return !!user && user.role === 'super_admin'
}

export function can(user: User | null | undefined, key: string): boolean {
  if (!user) return false
  if (user.role === 'super_admin') return true
  if (user.role !== 'content_manager') return false
  return (user.permissions || []).includes(key)
}

export function isStaff(role?: string | null) {
  return role === 'super_admin' || role === 'content_manager'
}

export function isAdmin(role?: string | null) {
  return role === 'super_admin'
}
