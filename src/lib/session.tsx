import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, setUnauthorizedHandler } from './api'
import { offlineContent } from './offline'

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
  refresh: () => Promise<void>
  login: (username: string, password: string) => Promise<User>
  register: (name: string, username: string, password: string, phone?: string) => Promise<User>
  logout: () => Promise<void>
  setUser: (u: User | null) => void
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [needsSetup, setNeedsSetup] = useState(false)

  const refresh = useCallback(async () => {
    /* النداءين مابيعتمدوش على بعض، فبيمشوا مع بعض: أول رسم بيستنى رحلة واحدة مش اتنين */
    const [status, me] = await Promise.allSettled([
      api.get<{ needsSetup: boolean }>('/setup/status'),
      api.get<{ user: User }>('/auth/me'),
    ])
    const needs = status.status === 'fulfilled' && status.value.needsSetup
    let current = me.status === 'fulfilled' ? me.value.user : null
    /* مفيش نت؟ بنكمّل بآخر مستخدم محفوظ على الجهاز بدل ما نطرده لشاشة الدخول */
    if (!current && !needs) {
      const cached = await offlineContent.get<{ user: User }>('/auth/me')
      current = cached?.data?.user || null
    }
    setNeedsSetup(needs)
    setUser(needs ? null : current)
    setLoading(false)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    void refresh()
  }, [refresh])

  const login = useCallback(async (username: string, password: string) => {
    const res = await api.post<{ user: User }>('/auth/login', { username, password })
    setUser(res.user)
    return res.user
  }, [])

  const register = useCallback(async (name: string, username: string, password: string, phone?: string) => {
    const res = await api.post<{ user: User }>('/auth/register', { name, username, password, phone })
    setUser(res.user)
    return res.user
  }, [])

  const logout = useCallback(async () => {
    await api.post('/auth/logout')
    setUser(null)
  }, [])

  const value = useMemo<AuthValue>(
    () => ({ user, loading, needsSetup, refresh, login, register, logout, setUser }),
    [user, loading, needsSetup, refresh, login, register, logout],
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
