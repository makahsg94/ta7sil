/** هوية بصرية لكل مادة: لون هادي + أيقونة مرسومة بإيدنا (مفيش صور ولا إيموجي). */

export type SubjectTone = { key: string; soft: string; ink: string; wash: string }

const TONES: { match: string[]; tone: SubjectTone; rank: number }[] = [
  /* الترتيب هنا هو الترتيب الثابت للمواد: بيستخدم كفاصل تعادل في كل الصفحات.
     «محاسبة» لازم تتفحص قبل «حاسب» لأن كلمة محاسبة جواها حاسب. */
  { match: ['محاسب'], tone: { key: 'acc', soft: '#cdefd8', ink: '#166b33', wash: '#eaf8ee' }, rank: 0 },
  { match: ['قانون'], tone: { key: 'law', soft: '#e7e1ff', ink: '#4b32a6', wash: '#f3efff' }, rank: 1 },
  { match: ['حاسب', 'كمبيوتر', 'برمجة'], tone: { key: 'cs', soft: '#d8ebfb', ink: '#16628f', wash: '#edf6fd' }, rank: 2 },
  { match: ['إنجليز', 'انجليز', 'english'], tone: { key: 'en', soft: '#fde3ee', ink: '#98274f', wash: '#fdf0f5' }, rank: 3 },
  { match: ['إدارة', 'ادارة'], tone: { key: 'biz', soft: '#fde9ca', ink: '#8a5410', wash: '#fdf4e6' }, rank: 4 },
  { match: ['قوائم', 'تقارير'], tone: { key: 'rep', soft: '#e8e5df', ink: '#5b574d', wash: '#f4f2ee' }, rank: 5 },
]

const FALLBACK: SubjectTone = { key: 'any', soft: '#e3ece8', ink: '#27564c', wash: '#f0f6f3' }

export function subjectTone(name: string): SubjectTone {
  const n = String(name || '')
  for (const row of TONES) if (row.match.some((m) => n.includes(m))) return row.tone
  return FALLBACK
}

/** ترتيب المادة الثابت (مش أبجدي، عشان ميتغيرش مع اللغة). */
export function subjectRank(name: string): number {
  const n = String(name || '')
  for (const row of TONES) if (row.match.some((m) => n.includes(m))) return row.rank
  return 50
}

/** مقارن واحد لكل الصفحات: عدد الامتحانات الأكتر الأول، وبعده الترتيب الثابت. */
export function compareSubjects(
  a: { name: string; exams?: number | null },
  b: { name: string; exams?: number | null },
): number {
  const ea = a.exams || 0
  const eb = b.exams || 0
  if (ea !== eb) return eb - ea
  const ra = subjectRank(a.name)
  const rb = subjectRank(b.name)
  if (ra !== rb) return ra - rb
  return a.name < b.name ? -1 : a.name > b.name ? 1 : 0
}

/** الأيقونة نفسها: مسارات مرسومة، stroke بلون المادة. */
export function SubjectGlyph({ name, size = 26 }: { name: string; size?: number }) {
  const key = subjectTone(name).key
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 32 32',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  if (key === 'law')
    return (
      <svg {...common}>
        <path d="M16 6v20" />
        <path d="M9 26h14" />
        <path d="M5 11h22" />
        <path d="M5 11l-3 6h6z" />
        <path d="M27 11l-3 6h6z" />
        <circle cx="16" cy="6" r="1.6" fill="currentColor" stroke="none" />
      </svg>
    )
  if (key === 'cs')
    return (
      <svg {...common}>
        <rect x="9" y="9" width="14" height="14" rx="3" />
        <path d="M13 5v4M19 5v4M13 23v4M19 23v4M5 13h4M5 19h4M23 13h4M23 19h4" />
        <path d="M13.5 14.5l-2 1.5 2 1.5M18.5 14.5l2 1.5-2 1.5" />
      </svg>
    )
  if (key === 'acc')
    return (
      <svg {...common}>
        <rect x="6" y="6" width="16" height="20" rx="2.5" />
        <path d="M10 11h8M10 15h8M10 19h5" />
        <circle cx="23" cy="21" r="4.5" fill="none" />
        <path d="M21.4 19.6h3.2M21.4 22.4h3.2M23 18.6v4.8" />
      </svg>
    )
  if (key === 'en')
    return (
      <svg {...common}>
        <path d="M16 9c-2.5-1.6-5.2-2.2-8-2v17c2.8-.2 5.5.4 8 2 2.5-1.6 5.2-2.2 8-2V7c-2.8-.2-5.5.4-8 2z" />
        <path d="M16 9v17" />
      </svg>
    )
  if (key === 'biz')
    return (
      <svg {...common}>
        <rect x="12" y="5" width="8" height="6" rx="1.6" />
        <rect x="4" y="21" width="8" height="6" rx="1.6" />
        <rect x="20" y="21" width="8" height="6" rx="1.6" />
        <path d="M16 11v6M8 21v-4h16v4" />
      </svg>
    )
  if (key === 'rep')
    return (
      <svg {...common}>
        <rect x="6" y="5" width="20" height="22" rx="2.5" strokeDasharray="3 3" />
        <path d="M11 21v-5M16 21v-9M21 21v-3" />
      </svg>
    )
  return (
    <svg {...common}>
      <path d="M6 8.5A2.5 2.5 0 018.5 6H24v20H8.5A2.5 2.5 0 016 23.5z" />
      <path d="M11 12h8M11 17h5" />
    </svg>
  )
}
