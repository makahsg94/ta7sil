import { HttpError } from './http'
import { SessionUser, hashPassword, passwordProblem } from './auth'

export const PERMISSION_KEYS = ['content', 'questions', 'exams', 'students', 'results', 'announcements'] as const
export type PermissionKey = (typeof PERMISSION_KEYS)[number]

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  content: 'المحتوى والمحاضرات',
  questions: 'بنك الأسئلة',
  exams: 'الامتحانات',
  students: 'الطلاب والحسابات',
  results: 'النتائج',
  announcements: 'الإعلانات',
}

/** Which permission a given /api/admin/<section> route requires. `owner` means owner-only. */
export const SECTION_PERMISSION: Record<string, PermissionKey | 'owner'> = {
  subjects: 'content',
  chapters: 'content',
  resources: 'content',
  years: 'content',
  semesters: 'content',
  overview: 'content',
  questions: 'questions',
  exams: 'exams',
  answers: 'exams',
  users: 'students',
  'password-requests': 'students',
  results: 'results',
  announcements: 'announcements',
  supervisors: 'owner',
  audit: 'owner',
}

export function parsePermissions(raw: any): PermissionKey[] {
  if (!raw) return []
  let list: any = raw
  if (typeof raw === 'string') {
    const text = raw.trim()
    try {
      list = JSON.parse(text)
    } catch {
      // tolerate legacy/hand-written rows: "content,questions"
      list = text.split(',').map((k) => k.trim().replace(/^\[|\]|["']/g, ''))
    }
  }
  if (!Array.isArray(list)) return []
  return list.filter((k: any) => (PERMISSION_KEYS as readonly string[]).includes(k)) as PermissionKey[]
}

export function isOwner(user: SessionUser | null): boolean {
  return !!user && user.role === 'super_admin'
}

/** True when this staff member may touch the given admin section. Owner always can. */
export function canAccessSection(user: SessionUser | null, section: string): boolean {
  if (!user) return false
  const needed = SECTION_PERMISSION[section]
  if (!needed) return false
  if (isOwner(user)) return true
  if (user.role !== 'content_manager') return false
  if (needed === 'owner') return false
  return parsePermissions((user as any).permissions).includes(needed)
}

export function requireSection(user: SessionUser | null, section: string): void {
  if (!user) throw new HttpError('يجب تسجيل الدخول للمتابعة', 401)
  if (!canAccessSection(user, section)) throw new HttpError('لا تملك صلاحية على هذا القسم', 403)
}

/** حساب المالك محمي: محدش يعدّله أو يحذفه أو يغيّر كلمة مروره غير صاحب الحساب نفسه. */
export function isProtectedAccount(target: any): boolean {
  return !!target && target.role === 'super_admin'
}

export function assertCanTouchUser(actor: any, target: any, action = 'تعديل هذا الحساب'): void {
  if (!isProtectedAccount(target)) return
  if (actor && actor.id === target.id) return
  throw new HttpError(`حساب المالك محمي — لا يمكن ${action} من حساب آخر.`, 403)
}

export function requireOwner(user: SessionUser | null): void {
  if (!user) throw new HttpError('يجب تسجيل الدخول للمتابعة', 401)
  if (!isOwner(user)) throw new HttpError('هذا القسم للمالك فقط', 403)
}

export { hashPassword, passwordProblem }
