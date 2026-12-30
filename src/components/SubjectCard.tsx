import { Link } from 'react-router-dom'
import { SubjectGlyph, subjectTone } from './SubjectGlyph'
import { Icon } from './ui'

export type SubjectCardData = {
  id: string
  name: string
  code?: string
  description?: string
  chapters: number
  resources?: number
  exams: number
}

const PENDING_NOTE = /المحتوى العلمي لسه بيتجهّز على المنصة، وده هيتحدّث أول ما تُضاف المحاضرات\.?/g

export function cleanDescription(description: string | undefined, chapters: number) {
  const text = (description || '').trim()
  if (!text) return ''
  return chapters > 0 ? text.replace(PENDING_NOTE, '').trim() : text
}

/* الجمع العربي: 1 و2 و3-10 و11+ ليهم صيغ مختلفة، والعدّاد لازم يقرا صح. */
function arabicCount(n: number, one: string, two: string, few: string, many: string) {
  if (n === 1) return one
  if (n === 2) return two
  const mod = n % 100
  return mod >= 3 && mod <= 10 ? few : many
}

/* صف المادة الوحيد في المنصة: /subjects والداشبورد بيستخدموا نفس الصف،
   فالمادة شكلها واحد في أي مكان بتظهر فيه. */
export function SubjectRow({ subject, compact = false }: { subject: SubjectCardData; compact?: boolean }) {
  const tone = subjectTone(subject.name)
  const meta = [
    subject.chapters > 0 ? `${subject.chapters} ${arabicCount(subject.chapters, 'محاضرة', 'محاضرتين', 'محاضرات', 'محاضرة')}` : '',
    subject.exams > 0 ? `${subject.exams} ${arabicCount(subject.exams, 'امتحان', 'امتحانين', 'امتحانات', 'امتحان')}` : '',
    (subject.resources || 0) > 0
      ? `${subject.resources} ${arabicCount(subject.resources || 0, 'ملف', 'ملفين', 'ملفات', 'ملف')}`
      : '',
  ].filter(Boolean)
  return (
    <Link className={`v2-subj-row subject-row${compact ? ' compact' : ''}`} to={`/subjects/${subject.id}`}>
      <span className="ic" style={{ background: tone.soft, color: tone.ink }} aria-hidden="true">
        <SubjectGlyph name={subject.name} size={compact ? 19 : 21} />
      </span>
      <span className="body">
        <span className="nm">
          {subject.name}
          {subject.code ? <span className="cd">{subject.code}</span> : null}
        </span>
        <span className="mt">{meta.length ? meta.join(' · ') : 'المحتوى بيتجهّز'}</span>
      </span>
      <span className="go" aria-hidden="true">
        <Icon name="chevron" />
      </span>
    </Link>
  )
}

/* كارت المادة الكامل (الشكل القديم) — مستخدم في الداشبورد. */
export function SubjectCard({ subject }: { subject: SubjectCardData }) {
  const tone = subjectTone(subject.name)
  const desc = cleanDescription(subject.description, subject.chapters)
  return (
    <Link
      to={`/subjects/${subject.id}`}
      className="subject-card subject-card-id"
      style={{ background: tone.wash, borderColor: tone.soft }}
    >
      <span className="subject-ghost" aria-hidden="true" style={{ color: tone.ink }}>
        <SubjectGlyph name={subject.name} size={120} />
      </span>
      <div className="subject-card-top">
        <span className="subject-glyph" style={{ background: tone.soft, color: tone.ink }}>
          <SubjectGlyph name={subject.name} />
        </span>
        <span className="subject-name">{subject.name}</span>
        {subject.code && <span className="subject-code">{subject.code}</span>}
      </div>
      {desc && <p className="subject-desc">{desc}</p>}
      <div className="subject-stats">
        {subject.chapters > 0 && (
          <span className="sstat">
            <b className="num">{subject.chapters}</b> محاضرة
          </span>
        )}
        {subject.exams > 0 && (
          <span className="sstat">
            <b className="num">{subject.exams}</b> امتحان
          </span>
        )}
        {(subject.resources ?? 0) > 0 && (
          <span className="sstat">
            <b className="num">{subject.resources ?? 0}</b> ملف
          </span>
        )}
        {!subject.chapters && <span className="sstat muted">المحتوى بيتجهّز</span>}
      </div>
      <span className="subject-go" style={{ background: tone.ink, borderColor: tone.ink }}>
        افتح المادة
        <Icon name="chevron" />
      </span>
    </Link>
  )
}
