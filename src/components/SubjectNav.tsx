import { Link } from 'react-router-dom'

/* التنقل الداخلي للمادة — نفس المكوّن في كل صفحة بتعرض مادة،
   عشان «الامتحانات» يبقى في نفس المكان وبنفس الشكل فين ما يظهر. */
export type SubjectNavItem = {
  key: 'chapters' | 'resources' | 'revision' | 'exams'
  label: string
  to: string
  count?: number
  active?: boolean
}

export function SubjectNav({ items }: { items: SubjectNavItem[] }) {
  return (
    <nav className="subject-nav" aria-label="أقسام المادة">
      {items.map((item) =>
        item.active ? (
          <span key={item.key} className="subject-nav-item is-active" aria-current="page">
            {item.label}
            {typeof item.count === 'number' && <b className="num">{item.count}</b>}
          </span>
        ) : (
          <Link key={item.key} className="subject-nav-item" to={item.to}>
            {item.label}
            {typeof item.count === 'number' && <b className="num">{item.count}</b>}
          </Link>
        ),
      )}
    </nav>
  )
}

/* نفس الأقسام لأي مادة، عشان أي صفحة تبنيهم من مكان واحد. */
export function subjectNavItems(opts: {
  subjectId: string
  chapters: number
  resources: number
  exams: number
  active?: SubjectNavItem['key']
}): SubjectNavItem[] {
  return [
    {
      key: 'chapters',
      label: 'محاضرات',
      to: `/subjects/${opts.subjectId}`,
      count: opts.chapters,
      active: opts.active === 'chapters',
    },
    {
      key: 'resources',
      label: 'ملفات',
      to: `/subjects/${opts.subjectId}#resources`,
      count: opts.resources,
      active: opts.active === 'resources',
    },
    {
      key: 'revision',
      label: 'مراجعة',
      to: `/subjects/${opts.subjectId}/revision`,
      active: opts.active === 'revision',
    },
    {
      key: 'exams',
      label: 'الامتحانات',
      to: `/exams?subject=${opts.subjectId}`,
      count: opts.exams,
      active: opts.active === 'exams',
    },
  ]
}
