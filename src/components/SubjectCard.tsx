import { Link } from 'react-router-dom'
import { SubjectGlyph, subjectTone } from './SubjectGlyph'
import { Icon } from './ui'

export type SubjectCardData = {
  id: string
  name: string
  code?: string
  description?: string
  chapters: number
  resources: number
  exams: number
}

const PENDING_NOTE = /المحتوى العلمي لسه بيتجهّز على المنصة، وده هيتحدّث أول ما تُضاف المحاضرات\.?/g

export function cleanDescription(description: string | undefined, chapters: number) {
  const text = (description || '').trim()
  if (!text) return ''
  return chapters > 0 ? text.replace(PENDING_NOTE, '').trim() : text
}

/** كارت المادة الوحيد في المنصة: /subjects والداشبورد بيستخدموا نفس المكوّن. */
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
        {subject.resources > 0 && (
          <span className="sstat">
            <b className="num">{subject.resources}</b> ملف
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
