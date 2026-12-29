import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, qs } from '../lib/api'
import { HeroCard, HeroStats, Ring } from '../components/ProHero'
import { hasLectures } from '../lib/study'
import { PUBLISHED_SUMMARY_IDS } from './Summaries'
import { SubjectGlyph, subjectTone } from '../components/SubjectGlyph'
import { EXAM_MODES, RESOURCE_KINDS, formatPercent, minutesLabel, relativeTime } from '../lib/format'
import { isStaff, useAuth } from '../lib/session'
import { Badge, EmptyState, Icon, Loading, PageHead, Progress, SectionHead, useToast } from '../components/ui'

export async function openResource(id: string, push?: (m: string, t?: 'ok' | 'error') => void) {
  try {
    const res = await api.get<{ resource: { url: string } }>(`/resources/${id}`)
    window.open(res.resource.url, '_blank', 'noopener,noreferrer')
  } catch (e: any) {
    push?.(e.message || 'تعذر فتح الملف', 'error')
  }
}

type SubjectRow = {
  id: string
  name: string
  name_en?: string
  code?: string
  description?: string
  semester_name?: string
  year_name?: string
  chapters: number
  resources: number
  exams: number
}

/* الوصف اللي في القاعدة لسه فيه جملة «المحتوى بيتجهّز» لبعض المواد اللي بقى عندها
   محاضرات فعلاً — بنخفي الجملة دي لما المادة عندها محتوى، ونبينها بس لو فعلاً فاضية. */
const PENDING_NOTE = /المحتوى العلمي لسه بيتجهّز على المنصة[^.]*\.\s*/g
function cleanDescription(description: string | undefined, chapters: number) {
  const text = (description || '').trim()
  if (!text) return ''
  return chapters > 0 ? text.replace(PENDING_NOTE, '').trim() : text
}

export function SubjectsPage() {
  const [data, setData] = useState<{ subjects: SubjectRow[]; semesters: { id: string; name: string; year_name: string }[] } | null>(null)
  const [q, setQ] = useState('')
  const [semester, setSemester] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get<{ subjects: SubjectRow[]; semesters: { id: string; name: string; year_name: string }[] }>(`/subjects${qs({ q, semester })}`)
      .then(setData)
      .catch((e) => setError(e.message))
  }, [q, semester])

  const grouped = useMemo(() => {
    if (!data) return []
    const map = new Map<string, SubjectRow[]>()
    for (const subject of data.subjects) {
      const key = subject.year_name ? `${subject.year_name} · ${subject.semester_name}` : 'بدون ترم'
      const list = map.get(key) || []
      list.push(subject)
      map.set(key, list)
    }
    /* نفس قاعدة صفحة الامتحانات: المواد اللي عندها امتحانات أكتر الأول،
       واللي لسه قيد الإعداد (صفر) آخر القايمة. التساوي بترتيب ثابت بالاسم. */
    for (const list of map.values()) {
      list.sort((a, b) => {
        if ((b.exams || 0) !== (a.exams || 0)) return (b.exams || 0) - (a.exams || 0)
        return a.name < b.name ? -1 : a.name > b.name ? 1 : 0
      })
    }
    return [...map.entries()]
  }, [data])

  return (
    <>
      <PageHead title="المواد" sub="كل المواد المنشورة، مرتّبة حسب العام والترم." />
      <div className="row" style={{ marginBottom: 18 }}>
        <input className="input" style={{ maxWidth: 320 }} placeholder="ابحث باسم المادة أو الكود…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="select" style={{ maxWidth: 220 }} value={semester} onChange={(e) => setSemester(e.target.value)}>
          <option value="">كل الترمات</option>
          {(data?.semesters || []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.year_name} — {s.name}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="error-text">{error}</div>}
      {!data && !error && <Loading />}
      {data && !data.subjects.length && (
        <div className="panel">
          <EmptyState
            title="مفيش مواد مطابقة"
            text={q || semester ? 'جرّب كلمة بحث تانية أو شيل فلتر الترم.' : 'لسه مفيش مواد منشورة على المنصة.'}
            icon="book"
          />
        </div>
      )}

      {grouped.map(([groupName, subjects]) => (
        <div className="section" key={groupName}>
          <SectionHead title={groupName} meta={`${subjects.length} مادة`} />
          <div className="subject-grid">
            {subjects.map((subject) => {
              const tone = subjectTone(subject.name)
              return (
              <Link
                key={subject.id}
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
                {cleanDescription(subject.description, subject.chapters) && (
                  <p className="subject-desc">{cleanDescription(subject.description, subject.chapters)}</p>
                )}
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
            })}
          </div>
        </div>
      ))}
    </>
  )
}

type SubjectDetail = {
  subject: SubjectRow & { id: string }
  chapters: { id: string; title: string; summary?: string; source_note?: string; resources: number; done?: number; questions: number }[]
  resources: { id: string; title: string; kind: string; description?: string; chapter_title?: string; source_attribution?: string; created_at: string; done: number }[]
  progress: { totalResources: number; doneResources: number; percent: number }
  exams: { id: string; title: string; mode: string; duration_minutes: number; pass_score: number; question_count: number; attempts: number; record_percent?: number }[]
}

function Counter({ value, total }: { value: number; total: number }) {
  return (
    <span className="num" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
      {value} / {total}
    </span>
  )
}

export function SubjectDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const push = useToast()
  const [data, setData] = useState<SubjectDetail | null>(null)
  const [error, setError] = useState('')
  const [resources, setResources] = useState<SubjectDetail['resources']>([])

  const toggleDone = async (resourceId: string, done: boolean) => {
    try {
      await api.post(`/resources/${resourceId}/progress`, { state: done ? 'none' : 'done' })
      setResources((prev) => prev.map((item) => (item.id === resourceId ? { ...item, done: done ? 0 : 1 } : item)))
    } catch (e: any) {
      push(e.message, 'error')
    }
  }

  useEffect(() => {
    if (!id) return
    api
      .get<SubjectDetail>(`/subjects/${id}`)
      .then((res) => {
        setData(res)
        setResources(res.resources || [])
      })
      .catch((e) => setError(e.message))
  }, [id])

  if (error) return <div className="error-text">{error}</div>
  if (!data) return <Loading />

  const { subject } = data
  const totalQuestions = data.chapters.reduce((sum, c) => sum + (c.questions || 0), 0)
  const firstChapter = data.chapters[0]
  const practiceExams = data.exams.filter((e) => e.mode !== 'exam').length

  return (
    <>
      <PageHead
        title={subject.name}
        sub={[subject.code, subject.semester_name && `${subject.year_name} · ${subject.semester_name}`, subject.name_en].filter(Boolean).join(' · ') || 'مادة دراسية'}
        actions={
          <>
            {hasLectures(data.chapters) ? (
              <Link className="btn btn-primary" to={`/subjects/${subject.id}/study`}>
                <Icon name="book" />
                ذاكر وامتحن
              </Link>
            ) : null}
            {PUBLISHED_SUMMARY_IDS.includes(subject.id) ? (
              <Link className="btn" to={`/summaries/${subject.id}`}>
                <Icon name="file" />
                ملخص المادة
              </Link>
            ) : null}
            <Link className="btn" to={`/subjects/${subject.id}/revision`}>
              <Icon name="layers" />
              مراجعة المادة
            </Link>
            {isStaff(user?.role) ? (
              <Link className="btn btn-ghost" to={`/admin/subjects/${subject.id}`}>
                <Icon name="edit" />
                إدارة المادة
              </Link>
            ) : null}
          </>
        }
      />

      <HeroCard
        eyebrow="مادة دراسية"
        title={subject.name}
        sub={cleanDescription(subject.description, data.chapters.length) || undefined}
        chips={[
          `${data.chapters.length} محاضرة`,
          `${data.resources.length} ملف`,
          `${data.exams.length} امتحان`,
          totalQuestions > 0 ? `${totalQuestions} سؤال` : '',
        ].filter(Boolean)}
        right={<Ring percent={data.progress.percent} caption="إنجاز الملفات" />}
        actions={
          <>
            {hasLectures(data.chapters) ? (
              <Link className="btn" to={`/subjects/${subject.id}/study`}>
                <Icon name="play" />
                ابدأ المذاكرة
              </Link>
            ) : null}
            {data.exams.length > 0 && (
              <Link className="btn btn-ghost" to="/exams">
                <Icon name="exam" />
                امتحانات المادة
              </Link>
            )}
          </>
        }
        footer={
          <HeroStats
            items={[
              { label: 'محاضرات', value: String(data.chapters.length) },
              { label: 'ملفات', value: String(data.resources.length) },
              { label: 'امتحانات', value: String(data.exams.length) },
              { label: 'تمرين', value: String(practiceExams) },
            ]}
          />
        }
      />

      <section className="section">
        <SectionHead title="المحاضرات والمحتوى" meta={`${data.chapters.length} محاضرة`} />
        {data.chapters.length ? (
          <div className="rows">
            {data.chapters.map((chapter, index) => (
              <Link key={chapter.id} to={`/subjects/${subject.id}/chapters/${chapter.id}`} className="row-item lecture-row">
                <span className="row-index num" style={{ paddingTop: 3 }}>{String(index + 1).padStart(2, '0')}</span>
                <span className="row-main">
                  <span className="row-title">{chapter.title}</span>
                  {chapter.summary && <span className="row-meta" style={{ lineHeight: 1.75 }}>{chapter.summary}</span>}
                  <span className="row-meta">
                    {chapter.source_note && (
                      <span>{chapter.source_note.startsWith('المصدر') ? chapter.source_note : `المصدر: ${chapter.source_note}`}</span>
                    )}
                    <span>{chapter.questions} سؤال</span>
                    {chapter.resources > 0 && <span>{chapter.resources} ملف</span>}
                    {typeof chapter.done === 'number' && chapter.resources > 0 && (
                      <span>خلصت {chapter.done} من {chapter.resources}</span>
                    )}
                  </span>
                </span>
                <span className="row-side">
                  <Icon name="chevron" />
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="panel">
            <EmptyState title="لا توجد محاضرات" text="المحاضرات تُضاف من لوحة الإدارة، وبتظهر هنا مرتبة." icon="layers" />
          </div>
        )}
      </section>

      {resources.length > 0 && (
      <section className="section">
        <SectionHead title="ملفات ومصادر المادة" meta={`${resources.length} ملف`} />
        {resources.length ? (
          <div className="rows">
            {resources.map((resource) => (
              <div key={resource.id} className="row-item">
                <span className="row-main">
                  <span className="row-title">
                    <button
                      type="button"
                      onClick={() => openResource(resource.id, push)}
                      style={{ background: 'none', border: 0, padding: 0, font: 'inherit', color: 'inherit', cursor: 'pointer', textAlign: 'inherit' }}
                    >
                      {resource.title}
                    </button>
                    <Badge>{RESOURCE_KINDS[resource.kind] || 'ملف'}</Badge>
                  </span>
                  <span className="row-meta">
                    {resource.chapter_title && <span>{resource.chapter_title}</span>}
                    {resource.source_attribution && <span>المصدر: {resource.source_attribution}</span>}
                    <span>{relativeTime(resource.created_at)}</span>
                  </span>
                </span>
                <span className="row-side">
                  <button
                    type="button"
                    className={`btn btn-sm ${resource.done ? 'btn-ghost' : ''}`}
                    onClick={() => toggleDone(resource.id, !!resource.done)}
                  >
                    {resource.done ? 'تمت المذاكرة ✓' : 'علّم كمذاكرة'}
                  </button>
                  <button type="button" className="btn btn-quiet btn-sm" onClick={() => openResource(resource.id, push)} aria-label="فتح الملف">
                    <Icon name="download" />
                  </button>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="panel">
            <EmptyState title="لا توجد ملفات" text="الملخصات والمراجعات تُرفع من لوحة الإدارة مع ذكر المصدر." icon="file" />
          </div>
        )}
      </section>
      )}

      {data.chapters.length > 0 && (
      <section className="section">
        <SectionHead title="مراجعة المادة" meta="آخر قسم" />
        <div className="panel revision-teaser">
          <div>
            <div className="row-title">كل المادة في صفحة مراجعة واحدة</div>
            <ul className="teaser-list">
              <li>خريطة المادة: الأجزاء والفصول وملخص كل محاضرة في سطر.</li>
              <li>أهم التعريفات والمفاهيم، مجموعة من كل فصل.</li>
              <li>بنك الأسئلة الرسمي كامل، مع وضع «اختبر نفسك».</li>
              <li>ملاحظات المراجعة النهائية.</li>
              <li>
                امتحانات تدريبية بالحل والشرح{practiceExams ? ` (${practiceExams} امتحانات جاهزة)` : ''}.
              </li>
            </ul>
          </div>
          <Link className="btn btn-block" to={`/subjects/${subject.id}/revision`}>
            <Icon name="layers" />
            افتح المراجعة
          </Link>
        </div>
      </section>
      )}
    </>
  )
}
