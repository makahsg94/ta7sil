const AR = 'ar-EG-u-nu-latn'

export function formatDate(value?: string | null, opts: Intl.DateTimeFormatOptions = {}): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(AR, { day: 'numeric', month: 'long', year: 'numeric', ...opts }).format(date)
}

export function formatDateTime(value?: string | null): string {
  return formatDate(value, { hour: '2-digit', minute: '2-digit' })
}

export function formatShortDate(value?: string | null): string {
  return formatDate(value, { day: 'numeric', month: 'short' })
}

export function relativeTime(value?: string | null): string {
  if (!value) return '—'
  const then = new Date(value).getTime()
  if (Number.isNaN(then)) return '—'
  const diff = Date.now() - then
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour
  if (diff < minute) return 'الآن'
  if (diff < hour) {
    const m = Math.round(diff / minute)
    return m === 1 ? 'قبل دقيقة' : m === 2 ? 'قبل دقيقتين' : `قبل ${m} دقيقة`
  }
  if (diff < day) {
    const h = Math.round(diff / hour)
    return h === 1 ? 'قبل ساعة' : h === 2 ? 'قبل ساعتين' : `قبل ${h} ساعة`
  }
  if (diff < 7 * day) {
    const d = Math.round(diff / day)
    return d === 1 ? 'أمس' : `قبل ${d} أيام`
  }
  return formatDate(value)
}

export function formatNumber(value?: number | null, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return new Intl.NumberFormat(AR, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value)
}

export function formatPercent(value?: number | null): string {
  if (value === null || value === undefined) return '—'
  return `${formatNumber(Math.round(value * 10) / 10, 0)}٪`
}

export function minutesLabel(minutes?: number | null): string {
  if (!minutes) return '—'
  if (minutes < 60) return `${minutes} دقيقة`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (!m) return h === 1 ? 'ساعة' : h === 2 ? 'ساعتان' : `${h} ساعات`
  return `${h} س ${m} د`
}

export const QUESTION_TYPES: Record<string, string> = {
  mcq: 'اختيار من متعدد',
  true_false: 'صح / خطأ',
  multi_select: 'اختيار متعدد الإجابات',
  short_answer: 'إجابة قصيرة',
  matching: 'مطابقة',
}

export const DIFFICULTY: Record<string, string> = {
  easy: 'سهل',
  medium: 'متوسط',
  hard: 'صعب',
}

export const RESOURCE_KINDS: Record<string, string> = {
  summary: 'ملخص',
  lecture: 'محاضرة',
  revision: 'مراجعة',
  sheet: 'شيت',
  definition: 'تعريفات',
  example: 'أمثلة',
  other: 'أخرى',
}

export const EXAM_MODES: Record<string, string> = {
  exam: 'امتحان',
  practice: 'تدريب',
  revision: 'مراجعة',
}

export const ROLES: Record<string, string> = {
  super_admin: 'مسؤول عام',
  content_manager: 'مدير محتوى',
  student: 'طالب',
}

export const STATUS_LABELS: Record<string, string> = {
  draft: 'مسودة',
  published: 'منشور',
  archived: 'مؤرشف',
  active: 'نشط',
  suspended: 'موقوف',
  in_progress: 'جارٍ',
  submitted: 'تم التسليم',
  graded: 'مُصحح',
  pending: 'قيد الانتظار',
  resolved: 'تم',
  dismissed: 'تم التجاهل',
}

export function timeLeft(expiresAt?: string | null): { ms: number; text: string } {
  if (!expiresAt) return { ms: 0, text: '—' }
  const ms = Math.max(0, new Date(expiresAt).getTime() - Date.now())
  const total = Math.floor(ms / 1000)
  const m = Math.floor(total / 60)
  const s = total % 60
  return { ms, text: `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` }
}
